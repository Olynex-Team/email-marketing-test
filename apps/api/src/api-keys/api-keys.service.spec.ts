import { Test, TestingModule } from '@nestjs/testing';
import { ApiKeysService } from './api-keys.service';
import { prisma, ApiKeyStatus } from '@repo/database';
import { ConflictException, NotFoundException } from '@nestjs/common';

describe('ApiKeysService', () => {
  let service: ApiKeysService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ApiKeysService],
    }).compile();

    service = module.get<ApiKeysService>(ApiKeysService);
    jest.clearAllMocks();
  });

  describe('Cryptographic Operations', () => {
    it('should generate high-entropy secret key starting with emp_live_', () => {
      const { secretKey, keyPrefix, keyHash } = service.generateSecretKey();

      expect(secretKey).toBeDefined();
      expect(secretKey.startsWith('emp_live_')).toBe(true);
      expect(secretKey.length).toBeGreaterThan(30);
      expect(keyPrefix.startsWith('emp_live_')).toBe(true);
      expect(keyHash).toBeDefined();
      expect(keyHash.length).toBe(64); // SHA-256 hex string length
    });

    it('should produce deterministic SHA-256 hash', () => {
      const key = 'emp_live_testkey12345';
      const hash1 = service.hashKey(key);
      const hash2 = service.hashKey(key);

      expect(hash1).toBe(hash2);
      expect(hash1.length).toBe(64);
    });

    it('should never compare keys in plaintext', () => {
      const key = 'emp_live_random123';
      const hash = service.hashKey(key);

      expect(hash).not.toContain(key);
    });
  });

  describe('verifyKey', () => {
    it('should return null for malformed or non-emp keys', async () => {
      expect(await service.verifyKey('')).toBeNull();
      expect(await service.verifyKey('invalid_token')).toBeNull();
    });

    it('should verify active API key successfully', async () => {
      const mockKey = {
        id: 'key_1',
        accountId: 'acc_1',
        name: 'Test Key',
        keyPrefix: 'emp_live_abc123...',
        keyHash: service.hashKey('emp_live_valid123'),
        scopes: ['contacts:read', 'contacts:write'],
        status: ApiKeyStatus.ACTIVE,
        expiresAt: null,
        lastUsedAt: null,
      };

      jest.spyOn(prisma.apiKey, 'findUnique').mockResolvedValue(mockKey as any);
      jest.spyOn(prisma.apiKey, 'update').mockResolvedValue(mockKey as any);

      const result = await service.verifyKey('emp_live_valid123');
      expect(result).toBeDefined();
      expect(result?.id).toBe('key_1');
      expect(result?.accountId).toBe('acc_1');
    });

    it('should return null for revoked API key', async () => {
      const mockKey = {
        id: 'key_revoked',
        accountId: 'acc_1',
        status: ApiKeyStatus.REVOKED,
        expiresAt: null,
      };

      jest.spyOn(prisma.apiKey, 'findUnique').mockResolvedValue(mockKey as any);

      const result = await service.verifyKey('emp_live_revoked123');
      expect(result).toBeNull();
    });

    it('should return null and mark expired if expiresAt is in the past', async () => {
      const pastDate = new Date(Date.now() - 100000);
      const mockKey = {
        id: 'key_expired',
        accountId: 'acc_1',
        status: ApiKeyStatus.ACTIVE,
        expiresAt: pastDate,
      };

      jest.spyOn(prisma.apiKey, 'findUnique').mockResolvedValue(mockKey as any);
      const updateSpy = jest
        .spyOn(prisma.apiKey, 'update')
        .mockResolvedValue(mockKey as any);

      const result = await service.verifyKey('emp_live_expired123');
      expect(result).toBeNull();
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'key_expired' },
          data: { status: ApiKeyStatus.EXPIRED },
        }),
      );
    });
  });

  describe('createKey', () => {
    it('should create an active API key and return secretKey once', async () => {
      jest.spyOn(prisma.apiKey, 'findFirst').mockResolvedValue(null);
      jest.spyOn(prisma.apiKey, 'create').mockImplementation((async (
        args: any,
      ) => ({
        id: 'new_key_id',
        accountId: args.data.accountId,
        name: args.data.name,
        keyPrefix: args.data.keyPrefix,
        keyHash: args.data.keyHash,
        scopes: args.data.scopes,
        status: ApiKeyStatus.ACTIVE,
        expiresAt: args.data.expiresAt,
        lastUsedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        revokedAt: null,
        createdById: 'user_1',
      })) as any);
      jest.spyOn(prisma.apiAuditLog, 'create').mockResolvedValue({} as any);

      const result = await service.createKey('acc_1', 'user_1', {
        name: 'Zapier Key',
        scopes: ['contacts:read', 'contacts:write'],
      });

      expect(result.id).toBe('new_key_id');
      expect(result.name).toBe('Zapier Key');
      expect(result.secretKey).toBeDefined();
      expect(result.secretKey.startsWith('emp_live_')).toBe(true);
      expect(result.scopes).toEqual(['contacts:read', 'contacts:write']);
    });

    it('should reject duplicate active key name in the same account', async () => {
      jest
        .spyOn(prisma.apiKey, 'findFirst')
        .mockResolvedValue({ id: 'existing' } as any);

      await expect(
        service.createKey('acc_1', 'user_1', {
          name: 'Existing Key',
          scopes: ['contacts:read'],
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('revokeKey and rotateKey', () => {
    it('should revoke key and record audit log', async () => {
      const mockKey = {
        id: 'key_1',
        accountId: 'acc_1',
        name: 'Key 1',
        keyPrefix: 'emp_live_abc...',
        status: ApiKeyStatus.ACTIVE,
      };

      jest.spyOn(prisma.apiKey, 'findFirst').mockResolvedValue(mockKey as any);
      jest.spyOn(prisma.apiKey, 'update').mockResolvedValue({
        ...mockKey,
        status: ApiKeyStatus.REVOKED,
        revokedAt: new Date(),
      } as any);
      jest.spyOn(prisma.apiAuditLog, 'create').mockResolvedValue({} as any);

      const result = await service.revokeKey('acc_1', 'key_1', 'user_1');
      expect(result.status).toBe(ApiKeyStatus.REVOKED);
    });

    it('should rotate key by revoking old and creating new with same scopes', async () => {
      const oldKey = {
        id: 'old_key',
        accountId: 'acc_1',
        name: 'Production Key',
        keyPrefix: 'emp_live_old...',
        scopes: ['campaigns:read', 'campaigns:write'],
        status: ApiKeyStatus.ACTIVE,
        expiresAt: null,
      };

      jest.spyOn(prisma.apiKey, 'findFirst').mockResolvedValue(oldKey as any);
      jest
        .spyOn(prisma.apiKey, 'update')
        .mockResolvedValue({ ...oldKey, status: ApiKeyStatus.REVOKED } as any);
      jest.spyOn(prisma.apiKey, 'create').mockImplementation((async (
        args: any,
      ) => ({
        id: 'new_key',
        ...args.data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })) as any);
      jest.spyOn(prisma.apiAuditLog, 'create').mockResolvedValue({} as any);

      const result = await service.rotateKey('acc_1', 'old_key', 'user_1', {
        expiresInDays: 30,
      });
      expect(result.id).toBe('new_key');
      expect(result.scopes).toEqual(['campaigns:read', 'campaigns:write']);
      expect(result.secretKey).toBeDefined();
    });
  });
});
