import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
  Optional,
} from '@nestjs/common';
import { prisma, Prisma } from '@repo/database';
import type {
  CreateListDto,
  UpdateListDto,
  QueryListsDto,
  QueryListContactsDto,
} from './dto/lists.dto';
import { TriggerResolver } from '../automation/engine/trigger-resolver';

@Injectable()
export class ListsService {
  private readonly logger = new Logger(ListsService.name);

  constructor(@Optional() private readonly triggerResolver?: TriggerResolver) {}
  async create(accountId: string, dto: CreateListDto) {
    const existing = await prisma.list.findFirst({
      where: {
        accountId,
        name: dto.name,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        'A list with this name already exists in your account.',
      );
    }

    return prisma.list.create({
      data: {
        accountId,
        name: dto.name,
        description: dto.description,
        status: dto.status || 'ACTIVE',
      },
      include: {
        _count: {
          select: { contacts: true },
        },
      },
    });
  }

  async findAll(accountId: string, query: QueryListsDto) {
    const { page, limit, search, status } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ListWhereInput = {
      accountId,
      deletedAt: null,
    };

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, data] = await Promise.all([
      prisma.list.count({ where }),
      prisma.list.findMany({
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
    const list = await prisma.list.findFirst({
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

    if (!list) {
      throw new NotFoundException('List not found');
    }

    return list;
  }

  async update(accountId: string, id: string, dto: UpdateListDto) {
    await this.findOne(accountId, id);

    if (dto.name) {
      const duplicate = await prisma.list.findFirst({
        where: {
          accountId,
          name: dto.name,
          deletedAt: null,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new ConflictException(
          'A list with this name already exists in your account.',
        );
      }
    }

    return prisma.list.update({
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
    const list = await this.findOne(accountId, id);

    return prisma.list.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        name: `${list.name}_deleted_${Date.now()}`,
      },
    });
  }

  async findListContacts(
    accountId: string,
    listId: string,
    query: QueryListContactsDto,
  ) {
    await this.findOne(accountId, listId);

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

    const where: Prisma.ContactListWhereInput = {
      listId,
      contact: contactWhere,
    };

    const [total, items] = await Promise.all([
      prisma.contactList.count({ where }),
      prisma.contactList.findMany({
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
    listId: string,
    query: QueryListContactsDto,
  ) {
    await this.findOne(accountId, listId);

    const { page, limit, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ContactWhereInput = {
      accountId,
      deletedAt: null,
      lists: {
        none: {
          listId,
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

  async addContacts(accountId: string, listId: string, contactIds: string[]) {
    await this.findOne(accountId, listId);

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

    await prisma.contactList.createMany({
      data: validContacts.map((contact) => ({
        contactId: contact.id,
        listId,
      })),
      skipDuplicates: true,
    });

    if (this.triggerResolver) {
      for (const contact of validContacts) {
        try {
          await this.triggerResolver.handleContactEvent({
            accountId,
            contactId: contact.id,
            type: 'LIST_JOINED',
            listId,
          });
        } catch (err) {
          this.logger.warn(
            `Non-blocking LIST_JOINED trigger error: ${(err as Error).message}`,
          );
        }
      }
    }

    return {
      success: true,
      count: validContacts.length,
    };
  }

  async removeContact(accountId: string, listId: string, contactId: string) {
    await this.findOne(accountId, listId);

    const removed = await prisma.contactList.deleteMany({
      where: {
        listId,
        contactId,
      },
    });

    if (removed.count > 0 && this.triggerResolver) {
      try {
        await this.triggerResolver.handleContactEvent({
          accountId,
          contactId,
          type: 'LIST_LEFT',
          listId,
        });
      } catch (err) {
        this.logger.warn(
          `Non-blocking LIST_LEFT trigger error: ${(err as Error).message}`,
        );
      }
    }

    return { success: true };
  }
}
