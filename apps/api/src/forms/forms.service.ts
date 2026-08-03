import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { prisma, Prisma } from '@repo/database';
import type {
  CreateFormDto,
  UpdateFormDto,
  QueryFormsDto,
} from './dto/forms.dto';

@Injectable()
export class FormsService {
  async create(accountId: string, dto: CreateFormDto) {
    const existing = await prisma.form.findFirst({
      where: {
        accountId,
        name: dto.name,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        'A form with this name already exists in your account.',
      );
    }

    if (dto.listId) {
      const list = await prisma.list.findFirst({
        where: { id: dto.listId, accountId, deletedAt: null },
      });
      if (!list) {
        throw new NotFoundException('Selected list not found in your account.');
      }
    }

    let validTags: string[] = [];
    if (dto.tags && dto.tags.length > 0) {
      const dbTags = await prisma.tag.findMany({
        where: { id: { in: dto.tags }, accountId, deletedAt: null },
        select: { id: true },
      });
      validTags = dbTags.map((t) => t.id);
    }

    const form = await prisma.form.create({
      data: {
        accountId,
        name: dto.name,
        description: dto.description || null,
        fields: dto.fields as unknown as Prisma.InputJsonValue,
        listId: dto.listId || null,
        tags: validTags,
      },
      include: {
        list: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return form;
  }

  async findAll(accountId: string, query: QueryFormsDto) {
    const { page = 1, limit = 10, search, status } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.FormWhereInput = {
      accountId,
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, forms] = await Promise.all([
      prisma.form.count({ where }),
      prisma.form.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          list: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
    ]);

    // Fetch tag details for all forms in the page
    const allTagIds = Array.from(new Set(forms.flatMap((f) => f.tags || [])));

    const tags = allTagIds.length
      ? await prisma.tag.findMany({
          where: {
            id: { in: allTagIds },
            accountId,
            deletedAt: null,
          },
          select: {
            id: true,
            name: true,
            color: true,
          },
        })
      : [];

    const tagMap = new Map(tags.map((t) => [t.id, t]));

    const enrichedForms = forms.map((form) => ({
      ...form,
      tagObjects: (form.tags || [])
        .map((tagId) => tagMap.get(tagId))
        .filter(Boolean),
    }));

    return {
      data: enrichedForms,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(accountId: string, id: string) {
    const form = await prisma.form.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
      include: {
        list: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!form) {
      throw new NotFoundException('Form not found.');
    }

    const tags = form.tags?.length
      ? await prisma.tag.findMany({
          where: {
            id: { in: form.tags },
            accountId,
            deletedAt: null,
          },
          select: {
            id: true,
            name: true,
            color: true,
          },
        })
      : [];

    return {
      ...form,
      tagObjects: tags,
    };
  }

  async update(accountId: string, id: string, dto: UpdateFormDto) {
    const form = await prisma.form.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!form) {
      throw new NotFoundException('Form not found.');
    }

    if (dto.name && dto.name !== form.name) {
      const existing = await prisma.form.findFirst({
        where: {
          accountId,
          name: dto.name,
          deletedAt: null,
          NOT: { id },
        },
      });

      if (existing) {
        throw new ConflictException(
          'A form with this name already exists in your account.',
        );
      }
    }

    if (dto.listId) {
      const list = await prisma.list.findFirst({
        where: { id: dto.listId, accountId, deletedAt: null },
      });
      if (!list) {
        throw new NotFoundException('Selected list not found in your account.');
      }
    }

    let sanitizedTags: string[] | undefined = undefined;
    if (dto.tags !== undefined) {
      if (dto.tags.length > 0) {
        const dbTags = await prisma.tag.findMany({
          where: { id: { in: dto.tags }, accountId, deletedAt: null },
          select: { id: true },
        });
        sanitizedTags = dbTags.map((t) => t.id);
      } else {
        sanitizedTags = [];
      }
    }

    const updated = await prisma.form.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.fields
          ? { fields: dto.fields as unknown as Prisma.InputJsonValue }
          : {}),
        ...(dto.listId !== undefined ? { listId: dto.listId || null } : {}),
        ...(sanitizedTags !== undefined ? { tags: sanitizedTags } : {}),
        ...(dto.status ? { status: dto.status } : {}),
      },
      include: {
        list: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const tags = updated.tags?.length
      ? await prisma.tag.findMany({
          where: {
            id: { in: updated.tags },
            accountId,
            deletedAt: null,
          },
          select: {
            id: true,
            name: true,
            color: true,
          },
        })
      : [];

    return {
      ...updated,
      tagObjects: tags,
    };
  }

  async remove(accountId: string, id: string) {
    const form = await prisma.form.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!form) {
      throw new NotFoundException('Form not found.');
    }

    // Soft delete form with unique name release
    const softDeletedName = `${form.name}_deleted_${Date.now()}`;
    await prisma.form.update({
      where: { id },
      data: {
        name: softDeletedName,
        deletedAt: new Date(),
      },
    });

    return { message: 'Form deleted successfully.' };
  }

  async getOptions(accountId: string) {
    const [lists, tags] = await Promise.all([
      prisma.list.findMany({
        where: {
          accountId,
          deletedAt: null,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          name: true,
        },
        orderBy: { name: 'asc' },
      }),
      prisma.tag.findMany({
        where: {
          accountId,
          deletedAt: null,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          name: true,
          color: true,
        },
        orderBy: { name: 'asc' },
      }),
    ]);

    return {
      lists,
      tags,
    };
  }
}
