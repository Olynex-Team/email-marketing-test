import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { prisma, Prisma, type EmailProvider } from '@repo/database';
import {
  encryptCredentials,
  decryptCredentials,
  maskCredentials,
  EmailProviderFactory,
  type TestConnectionResult,
  type EmailProviderType,
} from '@repo/email';
import {
  awsSesCredentialsSchema,
  smtpCredentialsSchema,
  type CreateEmailProviderDto,
  type UpdateEmailProviderDto,
  type QueryEmailProvidersDto,
  type TestEmailProviderDto,
} from './dto/email-providers.dto';

@Injectable()
export class EmailProvidersService {
  private readonly logger = new Logger(EmailProvidersService.name);

  /**
   * Helper to mask credentials on provider records before returning to clients.
   */
  private formatProviderResponse(provider: EmailProvider) {
    let masked = {};
    try {
      const decrypted = decryptCredentials<Record<string, unknown>>(
        provider.credentials,
      );
      masked = maskCredentials(provider.type as EmailProviderType, decrypted);
    } catch {
      masked = {};
    }

    return {
      id: provider.id,
      accountId: provider.accountId,
      name: provider.name,
      type: provider.type,
      status: provider.status,
      isDefault: provider.isDefault,
      credentials: masked,
      verifiedAt: provider.verifiedAt,
      lastTestedAt: provider.lastTestedAt,
      lastError: provider.lastError,
      createdAt: provider.createdAt,
      updatedAt: provider.updatedAt,
    };
  }

  async create(accountId: string, dto: CreateEmailProviderDto) {
    const existing = await prisma.emailProvider.findFirst({
      where: {
        accountId,
        name: dto.name,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        'An email provider with this name already exists in your account.',
      );
    }

    // Validate type-specific credentials
    if (dto.type === 'AWS_SES') {
      awsSesCredentialsSchema.parse(dto.credentials);
    } else if (dto.type === 'SMTP') {
      smtpCredentialsSchema.parse(dto.credentials);
    }

    const encryptedCredentials = encryptCredentials(dto.credentials);

    const activeCount = await prisma.emailProvider.count({
      where: {
        accountId,
        deletedAt: null,
      },
    });

    const makeDefault = dto.isDefault || activeCount === 0;

    if (makeDefault) {
      return prisma.$transaction(async (tx) => {
        await tx.emailProvider.updateMany({
          where: { accountId, deletedAt: null },
          data: { isDefault: false },
        });

        const created = await tx.emailProvider.create({
          data: {
            accountId,
            name: dto.name,
            type: dto.type,
            status: 'ACTIVE',
            isDefault: true,
            credentials: encryptedCredentials,
          },
        });

        return this.formatProviderResponse(created);
      });
    }

    const created = await prisma.emailProvider.create({
      data: {
        accountId,
        name: dto.name,
        type: dto.type,
        status: 'ACTIVE',
        isDefault: false,
        credentials: encryptedCredentials,
      },
    });

    return this.formatProviderResponse(created);
  }

  async findAll(accountId: string, query: QueryEmailProvidersDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.EmailProviderWhereInput = {
      accountId,
      deletedAt: null,
    };

    if (query.status) {
      where.status = query.status;
    }

    if (query.type) {
      where.type = query.type;
    }

    if (query.search) {
      where.name = { contains: query.search, mode: 'insensitive' };
    }

    const [items, total] = await Promise.all([
      prisma.emailProvider.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.emailProvider.count({ where }),
    ]);

    return {
      items: items.map((item) => this.formatProviderResponse(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(accountId: string, id: string) {
    const provider = await prisma.emailProvider.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!provider) {
      throw new NotFoundException('Email provider not found.');
    }

    return this.formatProviderResponse(provider);
  }

  async update(accountId: string, id: string, dto: UpdateEmailProviderDto) {
    const provider = await prisma.emailProvider.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!provider) {
      throw new NotFoundException('Email provider not found.');
    }

    if (dto.name && dto.name !== provider.name) {
      const existing = await prisma.emailProvider.findFirst({
        where: {
          accountId,
          name: dto.name,
          deletedAt: null,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException(
          'An email provider with this name already exists in your account.',
        );
      }
    }

    const updateData: Prisma.EmailProviderUpdateInput = {};

    if (dto.name) {
      updateData.name = dto.name;
    }

    if (dto.status) {
      updateData.status = dto.status;
    }

    if (dto.credentials && Object.keys(dto.credentials).length > 0) {
      // Validate credentials
      if (provider.type === 'AWS_SES') {
        awsSesCredentialsSchema.parse(dto.credentials);
      } else if (provider.type === 'SMTP') {
        smtpCredentialsSchema.parse(dto.credentials);
      }

      updateData.credentials = encryptCredentials(dto.credentials);
      updateData.verifiedAt = null; // Re-verification required
    }

    if (dto.isDefault === true) {
      return prisma.$transaction(async (tx) => {
        await tx.emailProvider.updateMany({
          where: { accountId, deletedAt: null },
          data: { isDefault: false },
        });

        const updated = await tx.emailProvider.update({
          where: { id },
          data: {
            ...updateData,
            isDefault: true,
          },
        });

        return this.formatProviderResponse(updated);
      });
    }

    const updated = await prisma.emailProvider.update({
      where: { id },
      data: updateData,
    });

    return this.formatProviderResponse(updated);
  }

  async delete(accountId: string, id: string) {
    const provider = await prisma.emailProvider.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!provider) {
      throw new NotFoundException('Email provider not found.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.emailProvider.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          isDefault: false,
        },
      });

      // If deleted was default, promote next active provider
      if (provider.isDefault) {
        const nextProvider = await tx.emailProvider.findFirst({
          where: {
            accountId,
            status: 'ACTIVE',
            deletedAt: null,
            id: { not: id },
          },
          orderBy: { createdAt: 'asc' },
        });

        if (nextProvider) {
          await tx.emailProvider.update({
            where: { id: nextProvider.id },
            data: { isDefault: true },
          });
        }

        // Clean up or update AccountSettings default provider reference
        await tx.accountSettings.updateMany({
          where: { accountId, defaultEmailProviderId: id },
          data: {
            defaultEmailProviderId: nextProvider ? nextProvider.id : null,
          },
        });
      } else {
        // If not default email provider, ensure any matching AccountSettings reference is cleared
        await tx.accountSettings.updateMany({
          where: { accountId, defaultEmailProviderId: id },
          data: { defaultEmailProviderId: null },
        });
      }
    });

    return { success: true, message: 'Email provider deleted successfully.' };
  }

  async testConnection(
    accountId: string,
    id: string,
    dto?: TestEmailProviderDto,
  ): Promise<TestConnectionResult> {
    const provider = await prisma.emailProvider.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!provider) {
      throw new NotFoundException('Email provider not found.');
    }

    let credentials: Record<string, unknown>;
    try {
      credentials = decryptCredentials<Record<string, unknown>>(
        provider.credentials,
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Decryption failed';
      throw new BadRequestException(`Failed to decrypt credentials: ${msg}`);
    }

    let testResult: TestConnectionResult;
    try {
      const driver = EmailProviderFactory.create(
        provider.type as EmailProviderType,
        credentials,
      );
      testResult = await driver.testConnection();

      // If test email recipient provided and handshake succeeded, attempt test email send
      if (testResult.success && dto?.recipientEmail) {
        const sendResult = await driver.sendEmail({
          to: dto.recipientEmail,
          subject: '[Test] Email Provider Verification',
          html: `<div style="font-family: sans-serif; padding: 20px;"><h2>Email Provider Verification</h2><p>This is a verification email from <strong>${provider.name}</strong>.</p><p>Timestamp: ${new Date().toISOString()}</p></div>`,
        });

        if (!sendResult.success) {
          testResult = {
            success: false,
            message: 'Connection succeeded, but test email send failed',
            error: sendResult.error,
          };
        }
      }
    } catch (error) {
      testResult = {
        success: false,
        message: 'Connection test execution failed',
        error: error instanceof Error ? error.message : 'Unknown test error',
      };
    }

    const now = new Date();
    await prisma.emailProvider.update({
      where: { id },
      data: {
        lastTestedAt: now,
        verifiedAt: testResult.success ? now : provider.verifiedAt,
        status: testResult.success
          ? provider.status === 'ERROR'
            ? 'ACTIVE'
            : provider.status
          : 'ERROR',
        lastError: testResult.success
          ? null
          : testResult.error || testResult.message,
      },
    });

    return testResult;
  }

  async setDefault(accountId: string, id: string) {
    const provider = await prisma.emailProvider.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!provider) {
      throw new NotFoundException('Email provider not found.');
    }

    if (provider.status === 'DISABLED') {
      throw new BadRequestException(
        'Cannot set a disabled provider as the default.',
      );
    }

    return prisma.$transaction(async (tx) => {
      await tx.emailProvider.updateMany({
        where: { accountId, deletedAt: null },
        data: { isDefault: false },
      });

      const updated = await tx.emailProvider.update({
        where: { id },
        data: { isDefault: true },
      });

      return this.formatProviderResponse(updated);
    });
  }

  async enable(accountId: string, id: string) {
    const provider = await prisma.emailProvider.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!provider) {
      throw new NotFoundException('Email provider not found.');
    }

    const updated = await prisma.emailProvider.update({
      where: { id },
      data: { status: 'ACTIVE' },
    });

    return this.formatProviderResponse(updated);
  }

  async disable(accountId: string, id: string) {
    const provider = await prisma.emailProvider.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!provider) {
      throw new NotFoundException('Email provider not found.');
    }

    const updated = await prisma.emailProvider.update({
      where: { id },
      data: { status: 'DISABLED' },
    });

    return this.formatProviderResponse(updated);
  }

  async getProviderInstance(
    accountId: string,
    id: string,
  ): Promise<import('@repo/email').EmailProvider> {
    const provider = await prisma.emailProvider.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!provider) {
      throw new NotFoundException('Email provider not found.');
    }

    try {
      const credentials = decryptCredentials<Record<string, unknown>>(
        provider.credentials,
      );
      return EmailProviderFactory.create(
        provider.type as EmailProviderType,
        credentials,
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Decryption failed';
      throw new BadRequestException(`Failed to decrypt credentials: ${msg}`);
    }
  }
}
