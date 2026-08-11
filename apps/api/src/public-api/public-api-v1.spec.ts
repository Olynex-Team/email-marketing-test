import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';
import { ApiKeysService } from '../api-keys/api-keys.service';
import { ApiResponseInterceptor } from '../common/interceptors/api-response.interceptor';
import { GlobalExceptionFilter } from '../common/filters/http-exception.filter';
import { prisma, ApiKeyStatus } from '@repo/database';

describe('Public API v1 Integration', () => {
  let app: INestApplication;
  let apiKeysService: ApiKeysService;

  const tenantA = 'acc_tenant_a';
  const tenantB = 'acc_tenant_b';

  let rawKeyTenantA: string;
  let rawKeyTenantB: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');

    // Register global interceptor and filter to match production main.ts config.
    // This ensures tests catch response format issues like double-wrapping.
    app.useGlobalInterceptors(new ApiResponseInterceptor());
    app.useGlobalFilters(new GlobalExceptionFilter());

    await app.init();

    apiKeysService = moduleFixture.get<ApiKeysService>(ApiKeysService);

    // Generate keys for testing
    const keyDataA = apiKeysService.generateSecretKey();
    rawKeyTenantA = keyDataA.secretKey;

    const keyDataB = apiKeysService.generateSecretKey();
    rawKeyTenantB = keyDataB.secretKey;

    // Mock prisma.apiKey.findUnique to return tenant-bound keys
    jest.spyOn(prisma.apiKey, 'findUnique').mockImplementation((async (
      args: any,
    ) => {
      if (args.where.keyHash === keyDataA.keyHash) {
        return {
          id: 'key_a',
          accountId: tenantA,
          name: 'Tenant A Key',
          keyPrefix: keyDataA.keyPrefix,
          keyHash: keyDataA.keyHash,
          scopes: [
            'contacts:read',
            'contacts:write',
            'lists:read',
            'lists:write',
            'campaigns:read',
            'campaigns:write',
          ],
          status: ApiKeyStatus.ACTIVE,
          expiresAt: null,
          lastUsedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          revokedAt: null,
          createdById: null,
        };
      }
      if (args.where.keyHash === keyDataB.keyHash) {
        return {
          id: 'key_b',
          accountId: tenantB,
          name: 'Tenant B Key',
          keyPrefix: keyDataB.keyPrefix,
          keyHash: keyDataB.keyHash,
          scopes: ['contacts:read', 'campaigns:read'], // Restricted scopes
          status: ApiKeyStatus.ACTIVE,
          expiresAt: null,
          lastUsedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          revokedAt: null,
          createdById: null,
        };
      }
      return null;
    }) as any);

    jest.spyOn(prisma.apiKey, 'update').mockResolvedValue({} as any);
    jest.spyOn(prisma.apiUsageLog, 'create').mockResolvedValue({} as any);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Authentication & Scopes', () => {
    it('should reject unauthenticated request with 401 and standard error envelope', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/contacts')
        .expect(401);

      expect(res.body.error).toBeDefined();
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should reject invalid Bearer token with 401', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/contacts')
        .set('Authorization', 'Bearer emp_live_nonexistentkey123')
        .expect(401);

      expect(res.body.error).toBeDefined();
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should reject request when required scope is missing with generic 403', async () => {
      // Key B only has contacts:read, not contacts:write
      const res = await request(app.getHttpServer())
        .post('/api/v1/contacts')
        .set('Authorization', `Bearer ${rawKeyTenantB}`)
        .send({ email: 'new@example.com' })
        .expect(403);

      expect(res.body.error).toBeDefined();
      expect(res.body.error.code).toBe('FORBIDDEN');
      expect(res.body.error.message).toBe(
        'Insufficient scope for this operation',
      );
      // Verify granted scopes are not leaked
      expect(JSON.stringify(res.body)).not.toContain('contacts:read');
    });
  });

  describe('Multi-Tenant Isolation', () => {
    it('should automatically bind query to accountId from API Key context', async () => {
      const findManySpy = jest
        .spyOn(prisma.contact, 'findMany')
        .mockResolvedValue([]);
      jest.spyOn(prisma.contact, 'count').mockResolvedValue(0);

      const res = await request(app.getHttpServer())
        .get('/api/v1/contacts')
        .set('Authorization', `Bearer ${rawKeyTenantA}`)
        .expect(200);

      expect(res.body.data).toBeDefined();
      expect(res.body.meta).toBeDefined();
      expect(findManySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            accountId: tenantA,
          }),
        }),
      );
    });

    it('should ignore client-supplied accountId parameter and enforce authenticated tenant', async () => {
      const findManySpy = jest
        .spyOn(prisma.contact, 'findMany')
        .mockResolvedValue([]);
      jest.spyOn(prisma.contact, 'count').mockResolvedValue(0);

      await request(app.getHttpServer())
        .get(`/api/v1/contacts?accountId=${tenantB}`)
        .set('Authorization', `Bearer ${rawKeyTenantA}`)
        .expect(200);

      // Verify that query was STILL scoped to tenantA, NOT tenantB
      expect(findManySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            accountId: tenantA,
          }),
        }),
      );
    });
  });

  describe('Response Format (production-like with global interceptor)', () => {
    it('should return Public API response as { data, meta } without dashboard wrapping', async () => {
      jest.spyOn(prisma.contact, 'findMany').mockResolvedValue([]);
      jest.spyOn(prisma.contact, 'count').mockResolvedValue(0);

      const res = await request(app.getHttpServer())
        .get('/api/v1/contacts')
        .set('Authorization', `Bearer ${rawKeyTenantA}`)
        .expect(200);

      // Public API format: { data, meta }
      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('meta');

      // Must NOT have dashboard wrapping
      expect(res.body).not.toHaveProperty('success');
    });

    it('should return dashboard endpoint response with { success, data } wrapping', async () => {
      // Hit the health-check / root endpoint which uses the global interceptor
      const res = await request(app.getHttpServer()).get('/api').expect(200);

      // Dashboard format: { success: true, data }
      expect(res.body).toHaveProperty('success', true);
      expect(res.body).toHaveProperty('data');

      // Must NOT have Public API format
      expect(res.body).not.toHaveProperty('meta');
    });
  });
});
