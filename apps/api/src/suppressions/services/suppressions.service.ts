import {
  Injectable,
  Logger,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { prisma, SuppressionReason, SuppressionSource } from '@repo/database';

@Injectable()
export class SuppressionsService {
  private readonly logger = new Logger(SuppressionsService.name);

  /**
   * Add a new suppression record.
   * Enforces that only one active suppression exists per email.
   */
  async createSuppression(data: {
    accountId: string;
    email: string;
    reason: SuppressionReason;
    source: SuppressionSource;
    notes?: string;
    contactId?: string;
  }) {
    // Check if an active suppression already exists
    const existing = await prisma.suppressionRecord.findFirst({
      where: {
        accountId: data.accountId,
        email: data.email,
        active: true,
      },
    });

    if (existing) {
      this.logger.debug(
        `Active suppression already exists for ${data.email} in account ${data.accountId}`,
      );
      throw new ConflictException(
        `An active suppression already exists for ${data.email}`,
      );
    }

    return prisma.suppressionRecord.create({
      data: {
        accountId: data.accountId,
        email: data.email,
        reason: data.reason,
        source: data.source,
        notes: data.notes,
        contactId: data.contactId,
        active: true,
      },
    });
  }

  /**
   * Internal upsert method used by webhooks or workers to ensure idempotency
   * without throwing HTTP exceptions.
   */
  async upsertSuppression(data: {
    accountId: string;
    email: string;
    reason: SuppressionReason;
    source: SuppressionSource;
    notes?: string;
    contactId?: string;
  }) {
    const normalizedEmail = data.email.toLowerCase().trim();

    // Check if an active suppression already exists for this email
    const existing = await prisma.suppressionRecord.findFirst({
      where: {
        accountId: data.accountId,
        email: normalizedEmail,
        active: true,
      },
    });

    if (existing) {
      return existing;
    }

    return prisma.suppressionRecord.create({
      data: {
        accountId: data.accountId,
        email: normalizedEmail,
        reason: data.reason,
        source: data.source,
        notes: data.notes,
        contactId: data.contactId,
        active: true,
      },
    });
  }

  /**
   * Deactivates (restores) a suppression record.
   */
  async restoreSuppression(accountId: string, id: string, restoredBy: string) {
    const record = await prisma.suppressionRecord.findUnique({
      where: { id },
    });

    if (!record || record.accountId !== accountId) {
      throw new NotFoundException(`Suppression record not found`);
    }

    if (!record.active) {
      return record; // Already restored
    }

    return prisma.suppressionRecord.update({
      where: { id },
      data: {
        active: false,
        restoredAt: new Date(),
        restoredBy,
      },
    });
  }

  /**
   * Fetch a paginated list of suppressions.
   */
  async getSuppressions(
    accountId: string,
    query: {
      skip?: number;
      take?: number;
      reason?: SuppressionReason;
      search?: string;
    },
  ) {
    const { skip = 0, take = 50, reason, search } = query;
    const where: any = { accountId };

    // Default to active suppressions for dashboard view, unless explicitly fetching history?
    // Wait, let's just return all of them or allow filtering by active.
    // For now, let's just allow fetching all, prioritizing active.

    if (reason) {
      where.reason = reason;
    }

    if (search) {
      where.email = { contains: search, mode: 'insensitive' };
    }

    const [items, total] = await Promise.all([
      prisma.suppressionRecord.findMany({
        where,
        skip: Number(skip),
        take: Number(take),
        orderBy: [{ active: 'desc' }, { suppressedAt: 'desc' }],
      }),
      prisma.suppressionRecord.count({ where }),
    ]);

    return { items, total };
  }

  async getSuppressionById(accountId: string, id: string) {
    const record = await prisma.suppressionRecord.findUnique({
      where: { id },
    });
    if (!record || record.accountId !== accountId) {
      throw new NotFoundException(`Suppression record not found`);
    }
    return record;
  }
}
