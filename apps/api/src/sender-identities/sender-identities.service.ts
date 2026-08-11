import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { prisma } from '@repo/database';
import {
  EmailProviderFactory,
  decryptCredentials,
  type EmailProviderType,
} from '@repo/email';
import type {
  CreateSenderIdentityDto,
  UpdateSenderIdentityDto,
  QuerySenderIdentitiesDto,
  TestSenderIdentityDto,
} from '@repo/validation';
import { DomainsService } from '../domains/domains.service';

@Injectable()
export class SenderIdentitiesService {
  private readonly logger = new Logger(SenderIdentitiesService.name);

  constructor(private readonly domainsService: DomainsService) {}

  /**
   * Helper to omit sensitive verification tokens from the returned object.
   */
  private sanitizeSender<T extends Record<string, any>>(
    sender: T,
  ): Omit<T, 'verificationToken'> {
    if (!sender) return sender;
    const { verificationToken: _verificationToken, ...safe } = sender;
    return safe;
  }

  async create(accountId: string, dto: CreateSenderIdentityDto) {
    // 1. Check unique email per account
    const existing = await prisma.senderIdentity.findFirst({
      where: {
        accountId,
        email: dto.email,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        `A sender identity with email "${dto.email}" already exists in this account.`,
      );
    }

    // 2. Validate email provider
    const provider = await prisma.emailProvider.findFirst({
      where: {
        id: dto.providerId,
        accountId,
        status: 'ACTIVE',
        deletedAt: null,
      },
    });

    if (!provider) {
      throw new BadRequestException(
        'Selected email provider not found or is not active.',
      );
    }

    // 3. Determine default state (if requested or if it is the first sender identity)
    let isDefault = Boolean(dto.isDefault);
    if (!isDefault) {
      const activeCount = await prisma.senderIdentity.count({
        where: { accountId, deletedAt: null },
      });
      if (activeCount === 0) {
        isDefault = true;
      }
    }

    // 3.5. Check domain eligibility
    const domain = dto.email
      .substring(dto.email.lastIndexOf('@') + 1)
      .toLowerCase();
    const eligibility = await this.domainsService.checkSendingEligibility(
      accountId,
      domain,
    );

    if (!eligibility.hasRecord) {
      throw new BadRequestException(
        'The sending domain has not been verified. Please verify it in Settings -> Domains.',
      );
    }
    if (!eligibility.isEligible) {
      throw new BadRequestException(
        `The sending domain is not authorized for sending: ${eligibility.reason}`,
      );
    }

    // 4. Initiate verification with the email provider abstraction
    let verificationStatus: 'PENDING' | 'VERIFIED' | 'FAILED' = 'PENDING';
    let verifiedAt: Date | null = null;
    let lastError: string | null = null;

    try {
      const decryptedCredentials = decryptCredentials<Record<string, unknown>>(
        provider.credentials,
      );
      const emailProviderInstance = EmailProviderFactory.create(
        provider.type as EmailProviderType,
        decryptedCredentials,
      );

      const verifyResult = await emailProviderInstance.verifySenderIdentity(
        dto.email,
      );

      verificationStatus =
        verifyResult.status === 'DISABLED' ? 'PENDING' : verifyResult.status;
      if (verificationStatus === 'VERIFIED') {
        verifiedAt = new Date();
      }
      if (verifyResult.error) {
        lastError = verifyResult.error;
      }
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? error.message
          : 'Verification initiation failed';
      this.logger.warn(
        `Could not initiate verification for ${dto.email}: ${errorMsg}`,
      );
      lastError = errorMsg;
    }

    // 5. Transactionally save record & update default if needed
    const created = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.senderIdentity.updateMany({
          where: { accountId, isDefault: true, deletedAt: null },
          data: { isDefault: false },
        });
      }

      return tx.senderIdentity.create({
        data: {
          accountId,
          providerId: dto.providerId,
          name: dto.name,
          email: dto.email,
          replyTo: dto.replyTo || null,
          isDefault,
          status: verificationStatus,
          verifiedAt,
          lastVerificationAttempt: new Date(),
          lastError,
        },
        include: {
          provider: {
            select: {
              id: true,
              name: true,
              type: true,
              status: true,
            },
          },
        },
      });
    });

    return this.sanitizeSender(created);
  }

  async findAll(accountId: string, query: QuerySenderIdentitiesDto) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;
    const skip = (page - 1) * limit;

    const where: any = {
      accountId,
      deletedAt: null,
    };

    if (query.status) {
      where.status = query.status;
    }

    if (query.providerId) {
      where.providerId = query.providerId;
    }

    if (query.search) {
      where.OR = [
        { name: { contains: query.search } },
        { email: { contains: query.search } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.senderIdentity.count({ where }),
      prisma.senderIdentity.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
        include: {
          provider: {
            select: {
              id: true,
              name: true,
              type: true,
              status: true,
            },
          },
        },
      }),
    ]);

    return {
      items: items.map((item) => this.sanitizeSender(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async findOne(accountId: string, id: string) {
    const sender = await prisma.senderIdentity.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            type: true,
            status: true,
          },
        },
      },
    });

    if (!sender) {
      throw new NotFoundException(`Sender identity ${id} not found.`);
    }

    return this.sanitizeSender(sender);
  }

  async update(accountId: string, id: string, dto: UpdateSenderIdentityDto) {
    const existing = await prisma.senderIdentity.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!existing) {
      throw new NotFoundException(`Sender identity ${id} not found.`);
    }

    if (dto.providerId && dto.providerId !== existing.providerId) {
      const provider = await prisma.emailProvider.findFirst({
        where: {
          id: dto.providerId,
          accountId,
          status: 'ACTIVE',
          deletedAt: null,
        },
      });

      if (!provider) {
        throw new BadRequestException(
          'Selected email provider not found or is not active.',
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (dto.isDefault && !existing.isDefault) {
        await tx.senderIdentity.updateMany({
          where: { accountId, isDefault: true, deletedAt: null },
          data: { isDefault: false },
        });
      }

      return tx.senderIdentity.update({
        where: { id },
        data: {
          name: dto.name,
          replyTo: dto.replyTo,
          providerId: dto.providerId,
          isDefault: dto.isDefault,
          status: dto.status,
        },
        include: {
          provider: {
            select: {
              id: true,
              name: true,
              type: true,
              status: true,
            },
          },
        },
      });
    });

    return this.sanitizeSender(updated);
  }

  async delete(accountId: string, id: string) {
    const existing = await prisma.senderIdentity.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!existing) {
      throw new NotFoundException(`Sender identity ${id} not found.`);
    }

    await prisma.$transaction(async (tx) => {
      await tx.senderIdentity.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          isDefault: false,
        },
      });

      // If deleted sender was default, promote next verified sender
      if (existing.isDefault) {
        const nextSender = await tx.senderIdentity.findFirst({
          where: {
            accountId,
            deletedAt: null,
            status: 'VERIFIED',
          },
          orderBy: { createdAt: 'asc' },
        });

        if (nextSender) {
          await tx.senderIdentity.update({
            where: { id: nextSender.id },
            data: { isDefault: true },
          });
        }

        // Clean up or update AccountSettings default sender reference
        await tx.accountSettings.updateMany({
          where: { accountId, defaultSenderIdentityId: id },
          data: { defaultSenderIdentityId: nextSender ? nextSender.id : null },
        });
      } else {
        // If not default sender identity, ensure any matching AccountSettings reference is cleared
        await tx.accountSettings.updateMany({
          where: { accountId, defaultSenderIdentityId: id },
          data: { defaultSenderIdentityId: null },
        });
      }
    });

    return { success: true, message: 'Sender identity deleted successfully.' };
  }

  async verify(accountId: string, id: string) {
    const sender = await prisma.senderIdentity.findFirst({
      where: { id, accountId, deletedAt: null },
      include: { provider: true },
    });

    if (!sender) {
      throw new NotFoundException(`Sender identity ${id} not found.`);
    }

    if (
      sender.provider.status !== 'ACTIVE' ||
      sender.provider.deletedAt !== null
    ) {
      throw new BadRequestException(
        'Associated email provider is disabled or inactive. Please activate the provider first.',
      );
    }

    const domain = sender.email
      .substring(sender.email.lastIndexOf('@') + 1)
      .toLowerCase();
    const eligibility = await this.domainsService.checkSendingEligibility(
      accountId,
      domain,
    );

    if (!eligibility.hasRecord) {
      throw new BadRequestException(
        'The sending domain has not been verified. Please verify it in Settings -> Domains.',
      );
    }
    if (!eligibility.isEligible) {
      throw new BadRequestException(
        `The sending domain is not authorized for sending: ${eligibility.reason}`,
      );
    }

    const decryptedCredentials = decryptCredentials<Record<string, unknown>>(
      sender.provider.credentials,
    );
    const emailProviderInstance = EmailProviderFactory.create(
      sender.provider.type as EmailProviderType,
      decryptedCredentials,
    );

    const verifyResult = await emailProviderInstance.verifySenderIdentity(
      sender.email,
    );

    const now = new Date();
    const updatedStatus =
      verifyResult.status === 'DISABLED' ? 'PENDING' : verifyResult.status;
    const isVerified = updatedStatus === 'VERIFIED';

    const updated = await prisma.senderIdentity.update({
      where: { id },
      data: {
        status: updatedStatus,
        verifiedAt: isVerified ? now : sender.verifiedAt,
        lastVerificationAttempt: now,
        lastError: verifyResult.error || null,
      },
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            type: true,
            status: true,
          },
        },
      },
    });

    return {
      sender: this.sanitizeSender(updated),
      result: verifyResult,
    };
  }

  async setDefault(accountId: string, id: string) {
    const sender = await prisma.senderIdentity.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!sender) {
      throw new NotFoundException(`Sender identity ${id} not found.`);
    }

    if (sender.status !== 'VERIFIED') {
      throw new BadRequestException(
        'Only VERIFIED sender identities can be set as the default sender.',
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.senderIdentity.updateMany({
        where: { accountId, isDefault: true, deletedAt: null },
        data: { isDefault: false },
      });

      return tx.senderIdentity.update({
        where: { id },
        data: { isDefault: true },
        include: {
          provider: {
            select: {
              id: true,
              name: true,
              type: true,
              status: true,
            },
          },
        },
      });
    });

    return this.sanitizeSender(updated);
  }

  async test(accountId: string, id: string, dto: TestSenderIdentityDto) {
    const sender = await prisma.senderIdentity.findFirst({
      where: { id, accountId, deletedAt: null },
      include: { provider: true },
    });

    if (!sender) {
      throw new NotFoundException(`Sender identity ${id} not found.`);
    }

    if (sender.status !== 'VERIFIED') {
      throw new BadRequestException(
        'Cannot send test email from an unverified sender identity. Please verify it first.',
      );
    }

    if (
      sender.provider.status !== 'ACTIVE' ||
      sender.provider.deletedAt !== null
    ) {
      throw new BadRequestException(
        'Associated email provider is disabled or inactive.',
      );
    }

    const decryptedCredentials = decryptCredentials<Record<string, unknown>>(
      sender.provider.credentials,
    );
    const emailProviderInstance = EmailProviderFactory.create(
      sender.provider.type as EmailProviderType,
      decryptedCredentials,
    );

    const fromAddress = `"${sender.name}" <${sender.email}>`;
    const subject =
      dto.subject || `[TEST] Verification test from ${sender.name}`;

    const sendResult = await emailProviderInstance.sendEmail({
      from: fromAddress,
      replyTo: sender.replyTo || undefined,
      to: dto.testEmail,
      subject,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e4e4e7; rounded: 8px;">
          <h2 style="color: #18181b; margin-top: 0;">Sender Identity Test</h2>
          <p style="color: #3f3f46; font-size: 15px; line-height: 1.5;">
            This is a test email sent from the verified sender identity:
          </p>
          <div style="background-color: #f4f4f5; padding: 12px 16px; border-radius: 6px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>From:</strong> ${sender.name} &lt;${sender.email}&gt;</p>
            ${sender.replyTo ? `<p style="margin: 4px 0;"><strong>Reply-To:</strong> ${sender.replyTo}</p>` : ''}
            <p style="margin: 4px 0;"><strong>Provider:</strong> ${sender.provider.name} (${sender.provider.type})</p>
          </div>
          <p style="color: #71717a; font-size: 13px;">Sent via Olynex Email Delivery Engine</p>
        </div>
      `,
    });

    if (!sendResult.success) {
      throw new BadRequestException(
        sendResult.error ||
          'Failed to dispatch test email through the provider.',
      );
    }

    return {
      success: true,
      messageId: sendResult.messageId,
      message: `Test email successfully sent to ${dto.testEmail}`,
    };
  }

  async findByEmail(accountId: string, email: string) {
    return prisma.senderIdentity.findFirst({
      where: {
        accountId,
        email,
        deletedAt: null,
      },
      include: { provider: true },
    });
  }
}
