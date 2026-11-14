import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
  Optional,
} from '@nestjs/common';
import { prisma, Prisma } from '@repo/database';
import type {
  CreateTagDto,
  UpdateTagDto,
  QueryTagsDto,
  QueryTagContactsDto,
} from './dto/tags.dto';
import { TriggerResolver } from '../automation/engine/trigger-resolver';

@Injectable()
export class TagsService {
  private readonly logger = new Logger(TagsService.name);

  constructor(@Optional() private readonly triggerResolver?: TriggerResolver) {}
  async create(accountId: string, dto: CreateTagDto) {
    const existing = await prisma.tag.findFirst({
      where: {
        accountId,
        name: dto.name,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        'A tag with this name already exists in your account.',
      );
    }

    return prisma.tag.create({
      data: {
        accountId,
        name: dto.name,
        color: dto.color || '#3B82F6',
        status: dto.status || 'ACTIVE',
      },
      include: {
        _count: {
          select: { contacts: true },
        },
      },
    });
  }

  async findAll(accountId: string, query: QueryTagsDto) {
    const { page, limit, search, status } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.TagWhereInput = {
      accountId,
      deletedAt: null,
    };

    if (status) {
      where.status = status;
    }

    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    const [total, data] = await Promise.all([
      prisma.tag.count({ where }),
      prisma.tag.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { contacts: true },
          },
        },
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(accountId: string, id: string) {
    const tag = await prisma.tag.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
      include: {
        _count: {
          select: { contacts: true },
        },
      },
    });

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    return tag;
  }

  async update(accountId: string, id: string, dto: UpdateTagDto) {
    await this.findOne(accountId, id);

    if (dto.name) {
      const duplicate = await prisma.tag.findFirst({
        where: {
          accountId,
          name: dto.name,
          deletedAt: null,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new ConflictException(
          'A tag with this name already exists in your account.',
        );
      }
    }

    return prisma.tag.update({
      where: { id },
      data: dto,
      include: {
        _count: {
          select: { contacts: true },
        },
      },
    });
  }

  async remove(accountId: string, id: string) {
    const tag = await this.findOne(accountId, id);

    return prisma.tag.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        name: `${tag.name}_deleted_${Date.now()}`,
      },
    });
  }

  async findTagContacts(
    accountId: string,
    tagId: string,
    query: QueryTagContactsDto,
  ) {
    await this.findOne(accountId, tagId);

    const { page, limit, search } = query;
    const skip = (page - 1) * limit;

    const contactWhere: Prisma.ContactWhereInput = {
      accountId,
      deletedAt: null,
    };

    if (search) {
      contactWhere.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
      ];
    }

    const where: Prisma.ContactTagWhereInput = {
      tagId,
      contact: contactWhere,
    };

    const [total, items] = await Promise.all([
      prisma.contactTag.count({ where }),
      prisma.contactTag.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          contact: true,
        },
      }),
    ]);

    const data = items.map((item) => ({
      ...item.contact,
      addedAt: item.createdAt,
    }));

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findAvailableContacts(
    accountId: string,
    tagId: string,
    query: QueryTagContactsDto,
  ) {
    await this.findOne(accountId, tagId);

    const { page, limit, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ContactWhereInput = {
      accountId,
      deletedAt: null,
      tags: {
        none: {
          tagId,
        },
      },
    };

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, data] = await Promise.all([
      prisma.contact.count({ where }),
      prisma.contact.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async addContacts(accountId: string, tagId: string, contactIds: string[]) {
    const tag = await this.findOne(accountId, tagId);

    if (tag.status === 'ARCHIVED') {
      throw new BadRequestException(
        'Cannot assign contacts to an archived tag. Please activate the tag first.',
      );
    }

    const validContacts = await prisma.contact.findMany({
      where: {
        id: { in: contactIds },
        accountId,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (validContacts.length === 0) {
      return { success: true, count: 0 };
    }

    await prisma.contactTag.createMany({
      data: validContacts.map((contact) => ({
        contactId: contact.id,
        tagId,
      })),
      skipDuplicates: true,
    });

    if (this.triggerResolver) {
      for (const contact of validContacts) {
        try {
          await this.triggerResolver.handleContactEvent({
            accountId,
            contactId: contact.id,
            type: 'TAG_ADDED',
            tagId,
          });
        } catch (err) {
          this.logger.warn(
            `Non-blocking TAG_ADDED trigger error: ${(err as Error).message}`,
          );
        }
      }
    }

    return {
      success: true,
      count: validContacts.length,
    };
  }

  async removeContact(accountId: string, tagId: string, contactId: string) {
    await this.findOne(accountId, tagId);

    const removed = await prisma.contactTag.deleteMany({
      where: {
        tagId,
        contactId,
      },
    });

    if (removed.count > 0 && this.triggerResolver) {
      try {
        await this.triggerResolver.handleContactEvent({
          accountId,
          contactId,
          type: 'TAG_REMOVED',
          tagId,
        });
      } catch (err) {
        this.logger.warn(
          `Non-blocking TAG_REMOVED trigger error: ${(err as Error).message}`,
        );
      }
    }

    return { success: true };
  }
}
