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
  type BuilderContent,
} from '@repo/validation';
import { htmlToPlainText } from '@repo/email';
import type {
  CreateTemplateDto,
  UpdateTemplateDto,
  QueryTemplatesDto,
  UpdateTemplateBuilderDto,
} from './dto/templates.dto';

@Injectable()
export class TemplatesService {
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

    const dtoAny = dto as CreateTemplateDto & { textContent?: string };
    return prisma.template.create({
      data: {
        accountId,
        name: dto.name,
        subject: dto.subject,
        previewText: dto.previewText || null,
        content: dto.content,
        textContent:
          dtoAny.textContent ?? (dto.content ? htmlToPlainText(dto.content) : null),
        type: dto.type ?? 'HTML',
      },
    });
  }

  async findAll(accountId: string, query: QueryTemplatesDto) {
    const { page = 1, limit = 10, search, status, type } = query;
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

    const dtoAny = dto as UpdateTemplateDto & { textContent?: string };
    const generatedText =
      dtoAny.textContent !== undefined
        ? dtoAny.textContent
        : dto.content !== undefined
          ? htmlToPlainText(dto.content)
          : undefined;

    return prisma.template.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.subject !== undefined ? { subject: dto.subject } : {}),
        ...(dto.previewText !== undefined
          ? { previewText: dto.previewText }
          : {}),
        ...(dto.content !== undefined ? { content: dto.content } : {}),
        ...(generatedText !== undefined ? { textContent: generatedText } : {}),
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
        textContent: (template as any).textContent ?? null,
        builderContent: template.builderContent ?? Prisma.DbNull,
        type: template.type,
        status: 'DRAFT',
      },
    });
  }
}
