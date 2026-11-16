import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { prisma, Prisma } from '@repo/database';
import {
  generateEmailHtml,
  generatePlainTextFromBuilder,
  getDefaultStarterBuilderContent,
  getTemplatePresets,
  getTemplatePresetById,
  type BuilderContent,
  type TemplatePresetCategory,
} from '@repo/validation';
import {
  TemplateEngineService,
  EmailProviderFactory,
  decryptCredentials,
  formatSenderAddress,
  injectPreheaderHtml,
  htmlToPlainText,
  type EmailProviderType,
} from '@repo/email';
import type {
  CreateTemplateDto,
  UpdateTemplateDto,
  QueryTemplatesDto,
  UpdateTemplateBuilderDto,
  CreateTemplateFromPresetDto,
  SendTemplateTestEmailDto,
} from './dto/templates.dto';

@Injectable()
export class TemplatesService {
  private readonly templateEngine = new TemplateEngineService();

  getPresets(options?: {
    category?: TemplatePresetCategory | 'all';
    search?: string;
  }) {
    return getTemplatePresets(options);
  }

  private async resolveUniqueTemplateName(
    accountId: string,
    baseName: string,
  ): Promise<string> {
    const trimmed = baseName.trim().slice(0, 140) || 'Untitled Template';
    const MAX_ATTEMPTS = 25;

    for (let attempt = 0; attempt <= MAX_ATTEMPTS; attempt++) {
      const candidate =
        attempt === 0 ? trimmed : `${trimmed} (${attempt + 1})`;
      const existing = await prisma.template.findFirst({
        where: { accountId, name: candidate, deletedAt: null },
        select: { id: true },
      });
      if (!existing) {
        return candidate;
      }
    }

    return `${trimmed.slice(0, 125)} ${Date.now().toString().slice(-6)}`;
  }

  async createFromPreset(accountId: string, dto: CreateTemplateFromPresetDto) {
    const preset = getTemplatePresetById(dto.presetId);
    if (!preset) {
      throw new NotFoundException(`Template preset "${dto.presetId}" not found.`);
    }

    const desiredName = dto.name?.trim() || preset.name;
    const uniqueName = dto.name?.trim()
      ? await (async () => {
          const existing = await prisma.template.findFirst({
            where: { accountId, name: desiredName, deletedAt: null },
            select: { id: true },
          });
          if (existing) {
            throw new ConflictException(
              'A template with this name already exists in your account.',
            );
          }
          return desiredName;
        })()
      : await this.resolveUniqueTemplateName(accountId, desiredName);

    return prisma.template.create({
      data: {
        accountId,
        name: uniqueName,
        subject: preset.subject,
        previewText: preset.previewText,
        content: preset.htmlContent,
        textContent: preset.textContent || null,
        builderContent: preset.builderContent as unknown as Prisma.InputJsonValue,
        type: 'BUILDER',
        status: dto.status ?? 'DRAFT',
      },
    });
  }

  async create(accountId: string, dto: CreateTemplateDto) {
    const existing = await prisma.template.findFirst({
      where: {
        accountId,
        name: dto.name,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        'A template with this name already exists in your account.',
      );
    }

    const starterBuilder =
      dto.type === 'BUILDER'
        ? dto.builderContent || getDefaultStarterBuilderContent()
        : (dto.builderContent ?? null);

    const compiledHtml =
      starterBuilder && dto.type === 'BUILDER'
        ? generateEmailHtml(starterBuilder, {
            previewText: dto.previewText ?? undefined,
          })
        : dto.content;

    const compiledText =
      dto.textContent ??
      (starterBuilder && dto.type === 'BUILDER'
        ? generatePlainTextFromBuilder(starterBuilder)
        : compiledHtml
          ? htmlToPlainText(compiledHtml)
          : null);

    return prisma.template.create({
      data: {
        accountId,
        name: dto.name,
        subject: dto.subject,
        previewText: dto.previewText || null,
        content: compiledHtml,
        textContent: compiledText,
        builderContent: starterBuilder
          ? (starterBuilder as unknown as Prisma.InputJsonValue)
          : Prisma.DbNull,
        type: dto.type ?? 'HTML',
      },
    });
  }

  async findAll(accountId: string, query: QueryTemplatesDto) {
    const {
      page = 1,
      limit = 10,
      search,
      status,
      type,
      includeContent = false,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.TemplateWhereInput = {
      accountId,
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(type ? { type } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { subject: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, templates] = await Promise.all([
      prisma.template.count({ where }),
      prisma.template.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          name: true,
          subject: true,
          previewText: true,
          type: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          ...(includeContent ? { content: true } : {}),
        },
      }),
    ]);

    return {
      data: templates,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(accountId: string, id: string) {
    const template = await prisma.template.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!template) {
      throw new NotFoundException('Template not found.');
    }

    return template;
  }

  async getPreview(accountId: string, id: string) {
    const template = await this.findOne(accountId, id);
    return {
      id: template.id,
      name: template.name,
      subject: template.subject,
      previewText: template.previewText,
      content: template.content,
      type: template.type,
      status: template.status,
    };
  }

  async getBuilder(accountId: string, id: string) {
    const template = await this.findOne(accountId, id);
    const builderContent =
      (template.builderContent as unknown as BuilderContent) ||
      getDefaultStarterBuilderContent();
    return {
      id: template.id,
      name: template.name,
      subject: template.subject,
      previewText: template.previewText,
      content: template.content,
      builderContent,
      type: template.type,
      status: template.status,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
    };
  }

  async updateBuilder(
    accountId: string,
    id: string,
    dto: UpdateTemplateBuilderDto,
  ) {
    const template = await prisma.template.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!template) {
      throw new NotFoundException('Template not found.');
    }

    if (template.status === 'ARCHIVED') {
      throw new BadRequestException(
        'Archived templates cannot be edited. Restore the template to active status first.',
      );
    }

    // Generate responsive HTML & plain-text from builder JSON
    const generatedHtml = generateEmailHtml(dto.builderContent, {
      previewText: template.previewText ?? undefined,
    });
    const generatedText = generatePlainTextFromBuilder(dto.builderContent);

    const updated = await prisma.template.update({
      where: { id },
      data: {
        builderContent: dto.builderContent as unknown as Prisma.InputJsonValue,
        content: generatedHtml,
        textContent: generatedText || null,
        type: 'BUILDER',
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      subject: updated.subject,
      previewText: updated.previewText,
      content: updated.content,
      builderContent: updated.builderContent as unknown as BuilderContent,
      type: updated.type,
      status: updated.status,
      updatedAt: updated.updatedAt,
    };
  }

  async update(accountId: string, id: string, dto: UpdateTemplateDto) {
    const template = await prisma.template.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!template) {
      throw new NotFoundException('Template not found.');
    }

    // Prevent editing archived templates unless unarchiving/restoring
    if (
      template.status === 'ARCHIVED' &&
      (!dto.status || dto.status === 'ARCHIVED')
    ) {
      throw new BadRequestException(
        'Archived templates cannot be edited. Restore the template to active status first.',
      );
    }

    if (dto.name && dto.name !== template.name) {
      const existing = await prisma.template.findFirst({
        where: {
          accountId,
          name: dto.name,
          deletedAt: null,
          NOT: { id },
        },
      });

      if (existing) {
        throw new ConflictException(
          'A template with this name already exists in your account.',
        );
      }
    }

    const effectivePreviewText =
      dto.previewText !== undefined ? dto.previewText : template.previewText;

    let resolvedContent = dto.content;
    let resolvedText = dto.textContent;

    if (dto.builderContent !== undefined && dto.builderContent !== null) {
      resolvedContent =
        dto.content ??
        generateEmailHtml(dto.builderContent, {
          previewText: effectivePreviewText ?? undefined,
        });
      resolvedText =
        dto.textContent !== undefined
          ? dto.textContent
          : generatePlainTextFromBuilder(dto.builderContent);
    } else if (dto.content !== undefined && dto.textContent === undefined) {
      resolvedText = htmlToPlainText(dto.content);
    } else if (
      dto.previewText !== undefined &&
      dto.content === undefined &&
      template.type === 'BUILDER' &&
      template.builderContent
    ) {
      resolvedContent = generateEmailHtml(
        template.builderContent as unknown as BuilderContent,
        { previewText: effectivePreviewText ?? undefined },
      );
    }

    return prisma.template.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.subject !== undefined ? { subject: dto.subject } : {}),
        ...(dto.previewText !== undefined
          ? { previewText: dto.previewText }
          : {}),
        ...(resolvedContent !== undefined ? { content: resolvedContent } : {}),
        ...(resolvedText !== undefined ? { textContent: resolvedText } : {}),
        ...(dto.builderContent !== undefined
          ? {
              builderContent:
                (dto.builderContent as unknown as Prisma.InputJsonValue) ??
                Prisma.DbNull,
            }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
    });
  }

  async remove(accountId: string, id: string) {
    const template = await prisma.template.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!template) {
      throw new NotFoundException('Template not found.');
    }

    await prisma.template.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { success: true };
  }

  async duplicate(accountId: string, id: string) {
    const template = await prisma.template.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!template) {
      throw new NotFoundException('Template not found.');
    }

    // Generate a unique copy name (capped at 20 attempts)
    const MAX_COPY_ATTEMPTS = 20;
    let copyName = `${template.name} Copy`;
    let resolved = false;

    for (let attempt = 0; attempt <= MAX_COPY_ATTEMPTS; attempt++) {
      const nameToTry =
        attempt === 0 ? copyName : `${template.name} Copy ${attempt}`;
      const existing = await prisma.template.findFirst({
        where: { accountId, name: nameToTry, deletedAt: null },
      });
      if (!existing) {
        copyName = nameToTry;
        resolved = true;
        break;
      }
    }

    if (!resolved) {
      throw new ConflictException(
        'Unable to generate a unique copy name. Please rename the original template and try again.',
      );
    }

    return prisma.template.create({
      data: {
        accountId,
        name: copyName,
        subject: template.subject,
        previewText: template.previewText,
        content: template.content,
        textContent: template.textContent ?? null,
        builderContent: template.builderContent ?? Prisma.DbNull,
        type: template.type,
        status: 'DRAFT',
      },
    });
  }

  async sendTestEmail(
    accountId: string,
    id: string,
    dto: SendTemplateTestEmailDto,
  ) {
    const template = await this.findOne(accountId, id);

    const sender =
      (await prisma.senderIdentity.findFirst({
        where: {
          accountId,
          isDefault: true,
          status: 'VERIFIED',
          deletedAt: null,
        },
        include: { provider: true },
      })) ||
      (await prisma.senderIdentity.findFirst({
        where: {
          accountId,
          status: 'VERIFIED',
          deletedAt: null,
        },
        orderBy: { createdAt: 'asc' },
        include: { provider: true },
      }));

    if (!sender) {
      throw new BadRequestException(
        'No verified Sender Identity found. Please add and verify a sender in Settings -> Sender Identities.',
      );
    }

    if (
      !sender.provider ||
      sender.provider.status !== 'ACTIVE' ||
      sender.provider.deletedAt !== null
    ) {
      throw new BadRequestException(
        'Associated email provider is disabled or inactive.',
      );
    }

    const settings =
      typeof (prisma as any).accountSettings?.findUnique === 'function'
        ? await prisma.accountSettings.findUnique({ where: { accountId } })
        : null;

    const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const sampleUnsubUrl = `${appBaseUrl}/unsubscribe?preview=1`;
    const sampleData = {
      firstName: 'Alex',
      lastName: 'Taylor',
      email: dto.email,
      company: settings?.organizationName || 'Acme Studio',
      customFields: {},
      unsubscribe_url: sampleUnsubUrl,
      unsubscribeUrl: sampleUnsubUrl,
    };

    const rawSubject = dto.subject || template.subject;
    const rawHtml = dto.htmlContent || template.content;
    const rawPreview =
      dto.previewText !== undefined ? dto.previewText : template.previewText;

    let renderedSubject = rawSubject;
    let renderedHtml = rawHtml;
    try {
      renderedSubject = this.templateEngine.render(
        this.templateEngine.compile(rawSubject),
        sampleData,
      );
      renderedHtml = this.templateEngine.render(
        this.templateEngine.compile(rawHtml),
        sampleData,
      );
    } catch (err) {
      throw new BadRequestException(
        `Invalid personalization template syntax: ${err instanceof Error ? err.message : 'Syntax error'}`,
      );
    }

    if (rawPreview) {
      renderedHtml = injectPreheaderHtml(renderedHtml, rawPreview);
    }

    const plainText = htmlToPlainText(renderedHtml);
    const decryptedCredentials = decryptCredentials<Record<string, unknown>>(
      sender.provider.credentials,
    );
    const emailProviderInstance = EmailProviderFactory.create(
      sender.provider.type as EmailProviderType,
      decryptedCredentials,
    );

    const result = await emailProviderInstance.sendEmail({
      from: formatSenderAddress(sender.name, sender.email),
      replyTo: sender.replyTo || undefined,
      to: dto.email,
      subject: `[TEST] ${renderedSubject}`,
      html: renderedHtml,
      text: plainText || undefined,
      previewText: rawPreview || undefined,
    });

    if (!result.success) {
      throw new BadRequestException(
        result.error || 'Failed to deliver template test email.',
      );
    }

    return {
      success: true,
      messageId: result.messageId,
      recipient: dto.email,
      sender: sender.email,
    };
  }
}
