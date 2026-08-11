import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { prisma, Prisma, ApiKey, ApiKeyStatus } from '@repo/database';
import * as crypto from 'crypto';
import { API_KEY_SCOPES, ApiKeyScope } from '@repo/validation';
import type {
  CreateApiKeyDto,
  RotateApiKeyDto,
  QueryApiKeysDto,
  ApiKeyCreatedResponse,
} from './dto/api-keys.dto';

@Injectable()
export class ApiKeysService {
  private readonly logger = new Logger(ApiKeysService.name);

  /**
   * Centralized cryptographic key generator.
   * Generates a high-entropy secret key with 'emp_live_' prefix.
   */
  generateSecretKey(): {
    secretKey: string;
    keyPrefix: string;
    keyHash: string;
  } {
    const entropy = crypto.randomBytes(32).toString('base64url');
    const secretKey = `emp_live_${entropy}`;
    const keyPrefix = `emp_live_${entropy.slice(0, 8)}...`;
    const keyHash = this.hashKey(secretKey);

    return { secretKey, keyPrefix, keyHash };
  }

  /**
   * Centralized SHA-256 key hashing utility.
   * Keys are NEVER stored or compared in plaintext.
   */
  hashKey(key: string): string {
    return crypto.createHash('sha256').update(key.trim()).digest('hex');
  }

  /**
   * Centralized API Key Verification.
   * Hashes the raw incoming token and validates against database record.
   */
  async verifyKey(rawKey: string): Promise<ApiKey | null> {
    if (!rawKey || typeof rawKey !== 'string') {
      return null;
    }

    const trimmedKey = rawKey.trim();
    if (
      !trimmedKey.startsWith('emp_live_') &&
      !trimmedKey.startsWith('emp_test_')
    ) {
      return null;
    }

    const keyHash = this.hashKey(trimmedKey);

    const apiKey = await prisma.apiKey.findUnique({
      where: { keyHash },
    });

    if (!apiKey) {
      return null;
    }

    // Check revocation
    if (apiKey.status === ApiKeyStatus.REVOKED) {
      return null;
    }

    // Check expiration
    if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
      if (apiKey.status !== ApiKeyStatus.EXPIRED) {
        // Asynchronously mark as EXPIRED
        prisma.apiKey
          .update({
            where: { id: apiKey.id },
            data: { status: ApiKeyStatus.EXPIRED },
          })
          .catch((err) =>
            this.logger.error(`Failed to mark key as expired: ${err.message}`),
          );
      }
      return null;
    }

    if (apiKey.status !== ApiKeyStatus.ACTIVE) {
      return null;
    }

    // Asynchronously update lastUsedAt
    prisma.apiKey
      .update({
        where: { id: apiKey.id },
        data: { lastUsedAt: new Date() },
      })
      .catch((err) =>
        this.logger.error(`Failed to update lastUsedAt: ${err.message}`),
      );

    return apiKey;
  }

  /**
   * Creates a new API Key for an account.
   * The plaintext secret key is returned ONLY ONCE in the response.
   */
  async createKey(
    accountId: string,
    createdById: string | null,
    dto: CreateApiKeyDto,
  ): Promise<ApiKeyCreatedResponse> {
    // Check for duplicate name in account
    const existing = await prisma.apiKey.findFirst({
      where: {
        accountId,
        name: dto.name,
        status: { in: [ApiKeyStatus.ACTIVE] },
      },
    });

    if (existing) {
      throw new ConflictException(
        `An active API key with the name "${dto.name}" already exists in this account.`,
      );
    }

    const { secretKey, keyPrefix, keyHash } = this.generateSecretKey();

    const apiKey = await prisma.apiKey.create({
      data: {
        accountId,
        name: dto.name,
        keyPrefix,
        keyHash,
        scopes: dto.scopes,
        status: ApiKeyStatus.ACTIVE,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        createdById,
      },
    });

    // Record audit log
    await this.recordAuditLog({
      accountId,
      apiKeyId: apiKey.id,
      action: 'API_KEY_CREATED',
      actorId: createdById,
      metadata: {
        name: apiKey.name,
        keyPrefix: apiKey.keyPrefix,
        scopes: apiKey.scopes,
      },
    });

    return {
      id: apiKey.id,
      name: apiKey.name,
      keyPrefix: apiKey.keyPrefix,
      secretKey, // Returned ONLY ONCE
      scopes: apiKey.scopes,
      expiresAt: apiKey.expiresAt,
      createdAt: apiKey.createdAt,
    };
  }

  /**
   * Lists all API Keys for an account (metadata only, no secrets).
   */
  async listKeys(accountId: string, query: QueryApiKeysDto) {
    const { page = 1, limit = 20, status, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ApiKeyWhereInput = {
      accountId,
      ...(status ? { status: status as ApiKeyStatus } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { keyPrefix: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, keys] = await Promise.all([
      prisma.apiKey.count({ where }),
      prisma.apiKey.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          keyPrefix: true,
          scopes: true,
          status: true,
          lastUsedAt: true,
          expiresAt: true,
          createdAt: true,
          updatedAt: true,
          revokedAt: true,
          createdById: true,
        },
      }),
    ]);

    return {
      data: keys,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Retrieves a single API key by ID (scoped to account).
   */
  async getKeyById(accountId: string, id: string) {
    const key = await prisma.apiKey.findFirst({
      where: { id, accountId },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        scopes: true,
        status: true,
        lastUsedAt: true,
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
        revokedAt: true,
        createdById: true,
      },
    });

    if (!key) {
      throw new NotFoundException('API key not found');
    }

    return key;
  }

  /**
   * Revokes an existing API Key.
   */
  async revokeKey(accountId: string, id: string, actorId: string | null) {
    const key = await prisma.apiKey.findFirst({
      where: { id, accountId },
    });

    if (!key) {
      throw new NotFoundException('API key not found');
    }

    if (key.status === ApiKeyStatus.REVOKED) {
      return key;
    }

    const updated = await prisma.apiKey.update({
      where: { id },
      data: {
        status: ApiKeyStatus.REVOKED,
        revokedAt: new Date(),
      },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        scopes: true,
        status: true,
        lastUsedAt: true,
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
        revokedAt: true,
        createdById: true,
      },
    });

    await this.recordAuditLog({
      accountId,
      apiKeyId: id,
      action: 'API_KEY_REVOKED',
      actorId,
      metadata: {
        name: key.name,
        keyPrefix: key.keyPrefix,
      },
    });

    return updated;
  }

  /**
   * Rotates an API Key: Revokes old key and creates a fresh key with same permissions.
   */
  async rotateKey(
    accountId: string,
    id: string,
    actorId: string | null,
    dto: RotateApiKeyDto,
  ): Promise<ApiKeyCreatedResponse> {
    const oldKey = await prisma.apiKey.findFirst({
      where: { id, accountId },
    });

    if (!oldKey) {
      throw new NotFoundException('API key not found');
    }

    // Revoke old key
    await prisma.apiKey.update({
      where: { id },
      data: {
        status: ApiKeyStatus.REVOKED,
        revokedAt: new Date(),
      },
    });

    // Calculate new expiration if requested
    let newExpiresAt: Date | null = null;
    if (dto.expiresInDays) {
      newExpiresAt = new Date(
        Date.now() + dto.expiresInDays * 24 * 60 * 60 * 1000,
      );
    } else {
      newExpiresAt = oldKey.expiresAt;
    }

    // Generate new credentials
    const { secretKey, keyPrefix, keyHash } = this.generateSecretKey();

    const newKey = await prisma.apiKey.create({
      data: {
        accountId,
        name: `${oldKey.name} (Rotated)`,
        keyPrefix,
        keyHash,
        scopes: oldKey.scopes,
        status: ApiKeyStatus.ACTIVE,
        expiresAt: newExpiresAt,
        createdById: actorId,
      },
    });

    await this.recordAuditLog({
      accountId,
      apiKeyId: newKey.id,
      action: 'API_KEY_ROTATED',
      actorId,
      metadata: {
        previousKeyId: oldKey.id,
        newKeyId: newKey.id,
        keyPrefix: newKey.keyPrefix,
      },
    });

    return {
      id: newKey.id,
      name: newKey.name,
      keyPrefix: newKey.keyPrefix,
      secretKey,
      scopes: newKey.scopes,
      expiresAt: newKey.expiresAt,
      createdAt: newKey.createdAt,
    };
  }

  /**
   * Returns list of supported scopes.
   */
  getAvailableScopes(): readonly ApiKeyScope[] {
    return API_KEY_SCOPES;
  }

  /**
   * Audit logging for API key events.
   * Strips all raw secrets before persisting.
   */
  async recordAuditLog(data: {
    accountId: string;
    apiKeyId?: string | null;
    action: string;
    actorId?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    metadata?: Record<string, any> | null;
  }) {
    try {
      await prisma.apiAuditLog.create({
        data: {
          accountId: data.accountId,
          apiKeyId: data.apiKeyId || null,
          action: data.action,
          actorId: data.actorId || null,
          ipAddress: data.ipAddress || null,
          userAgent: data.userAgent || null,
          metadata: data.metadata
            ? (data.metadata as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        },
      });
    } catch (err: any) {
      this.logger.error(`Failed to record API audit log: ${err.message}`);
    }
  }

  /**
   * Non-blocking API usage logger.
   */
  async recordUsageLog(data: {
    accountId: string;
    apiKeyId: string;
    endpoint: string;
    method: string;
    statusCode: number;
    responseTime: number;
    ipAddress?: string | null;
  }) {
    try {
      await prisma.apiUsageLog.create({
        data: {
          accountId: data.accountId,
          apiKeyId: data.apiKeyId,
          endpoint: data.endpoint,
          method: data.method,
          statusCode: data.statusCode,
          responseTime: data.responseTime,
          ipAddress: data.ipAddress || null,
        },
      });
    } catch (err: any) {
      this.logger.error(`Failed to record API usage log: ${err.message}`);
    }
  }

  /**
   * Retention cleanup for ApiUsageLog table.
   * Deletes usage log entries older than specified retention period (default: 30 days).
   */
  async cleanupUsageLogs(daysToRetain = 30): Promise<{ deletedCount: number }> {
    const cutoffDate = new Date(
      Date.now() - daysToRetain * 24 * 60 * 60 * 1000,
    );
    const result = await prisma.apiUsageLog.deleteMany({
      where: {
        createdAt: { lt: cutoffDate },
      },
    });

    return { deletedCount: result.count };
  }

  /**
   * Cleanup expired idempotency records.
   */
  async cleanupIdempotencyRecords(): Promise<{ deletedCount: number }> {
    const result = await prisma.apiIdempotencyRecord.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });

    return { deletedCount: result.count };
  }
}
