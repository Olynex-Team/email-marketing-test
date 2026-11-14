import {
  Injectable,
  NotFoundException,
  ConflictException,
  ServiceUnavailableException,
  Logger,
  Optional,
} from '@nestjs/common';
import { prisma, Prisma } from '@repo/database';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  CONTACTS_IMPORT_QUEUE_NAME,
  CONTACTS_EXPORT_QUEUE_NAME,
} from '@repo/queue';
import type { ContactsImportJobData, ContactsExportJobData } from '@repo/queue';
import type {
  CreateContactDto,
  UpdateContactDto,
  QueryContactsDto,
} from './dto/contacts.dto';
import { TriggerResolver } from '../automation/engine/trigger-resolver';

@Injectable()
export class ContactsService {
  private readonly logger = new Logger(ContactsService.name);

  constructor(
    @InjectQueue(CONTACTS_IMPORT_QUEUE_NAME)
    private readonly contactsImportQueue: Queue,
    @InjectQueue(CONTACTS_EXPORT_QUEUE_NAME)
    private readonly contactsExportQueue: Queue,
    @Optional() private readonly triggerResolver?: TriggerResolver,
  ) {}

  private async freeSoftDeletedEmail(accountId: string, email: string) {
    const softDeleted = await prisma.contact.findFirst({
      where: {
        accountId,
        email,
        deletedAt: { not: null },
      },
      select: { id: true, email: true },
    });
    if (softDeleted) {
      await prisma.contact.update({
        where: { id: softDeleted.id },
        data: {
          email: `${softDeleted.email}__deleted_${Date.now()}_${softDeleted.id.slice(0, 6)}`,
        },
      });
    }
  }

  private async emitContactEventSafely(
    payload: Parameters<TriggerResolver['handleContactEvent']>[0],
  ) {
    if (!this.triggerResolver) return;
    try {
      await this.triggerResolver.handleContactEvent(payload);
    } catch (err) {
      this.logger.warn(
        `Non-blocking trigger dispatch error (${payload.type}): ${(err as Error).message}`,
      );
    }
  }

  async create(accountId: string, createContactDto: CreateContactDto) {
    const { listIds, tagIds, customFields, email, ...rest } =
      createContactDto as CreateContactDto & {
        listIds?: string[];
        tagIds?: string[];
        customFields?: Record<string, any>;
      };
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await prisma.contact.findFirst({
      where: {
        accountId,
        email: normalizedEmail,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        'A contact with this email already exists in this account.',
      );
    }

    await this.freeSoftDeletedEmail(accountId, normalizedEmail);

    const created = await prisma.contact.create({
      data: {
        ...rest,
        email: normalizedEmail,
        ...(customFields !== undefined
          ? { customFields: customFields as Prisma.InputJsonValue }
          : {}),
        accountId,
      },
    });

    const validListIds: string[] = [];
    if (Array.isArray(listIds) && listIds.length > 0) {
      const lists = await prisma.list.findMany({
        where: { id: { in: listIds }, accountId, deletedAt: null },
        select: { id: true },
      });
      validListIds.push(...lists.map((l) => l.id));
      if (validListIds.length > 0) {
        await prisma.contactList.createMany({
          data: validListIds.map((listId) => ({
            contactId: created.id,
            listId,
          })),
          skipDuplicates: true,
        });
      }
    }

    const validTagIds: string[] = [];
    if (Array.isArray(tagIds) && tagIds.length > 0) {
      const tags = await prisma.tag.findMany({
        where: { id: { in: tagIds }, accountId, deletedAt: null },
        select: { id: true },
      });
      validTagIds.push(...tags.map((t) => t.id));
      if (validTagIds.length > 0) {
        await prisma.contactTag.createMany({
          data: validTagIds.map((tagId) => ({
            contactId: created.id,
            tagId,
          })),
          skipDuplicates: true,
        });
      }
    }

    await this.emitContactEventSafely({
      accountId,
      contactId: created.id,
      type: 'CONTACT_ADDED',
    });

    for (const listId of validListIds) {
      await this.emitContactEventSafely({
        accountId,
        contactId: created.id,
        type: 'LIST_JOINED',
        listId,
      });
    }

    for (const tagId of validTagIds) {
      await this.emitContactEventSafely({
        accountId,
        contactId: created.id,
        type: 'TAG_ADDED',
        tagId,
      });
    }

    return this.findOne(accountId, created.id);
  }

  async findAll(accountId: string, query: QueryContactsDto) {
    const { page = 1, limit = 10, search, status, listId, tagId } =
      query as QueryContactsDto & {
        status?: string;
        listId?: string;
        tagId?: string;
      };
    const skip = (page - 1) * limit;

    const where: Prisma.ContactWhereInput = {
      accountId,
      deletedAt: null,
      ...(status ? { status: status as any } : {}),
      ...(listId ? { lists: { some: { listId } } } : {}),
      ...(tagId ? { tags: { some: { tagId } } } : {}),
    };

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          lists: {
            include: {
              list: { select: { id: true, name: true } },
            },
          },
          tags: {
            include: {
              tag: { select: { id: true, name: true, color: true } },
            },
          },
        },
      }),
      prisma.contact.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(accountId: string, id: string) {
    const contact = await prisma.contact.findFirst({
      where: { id, accountId, deletedAt: null },
      include: {
        lists: {
          include: {
            list: { select: { id: true, name: true } },
          },
        },
        tags: {
          include: {
            tag: { select: { id: true, name: true, color: true } },
          },
        },
      },
    });

    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    return contact;
  }

  async update(
    accountId: string,
    id: string,
    updateContactDto: UpdateContactDto,
  ) {
    const contact = await this.findOne(accountId, id); // validates existence
    const { listIds, tagIds, customFields, email, ...rest } =
      updateContactDto as UpdateContactDto & {
        listIds?: string[];
        tagIds?: string[];
        customFields?: Record<string, any>;
      };

    const normalizedEmail =
      email !== undefined ? email.toLowerCase().trim() : undefined;

    if (normalizedEmail && normalizedEmail !== contact.email.toLowerCase()) {
      const existing = await prisma.contact.findFirst({
        where: {
          accountId,
          email: normalizedEmail,
          deletedAt: null,
        },
      });

      if (existing) {
        throw new ConflictException(
          'A contact with this email already exists in this account.',
        );
      }

      await this.freeSoftDeletedEmail(accountId, normalizedEmail);
    }

    await prisma.contact.update({
      where: { id },
      data: {
        ...rest,
        ...(normalizedEmail !== undefined ? { email: normalizedEmail } : {}),
        ...(customFields !== undefined
          ? { customFields: customFields as Prisma.InputJsonValue }
          : {}),
      },
    });

    if (Array.isArray(listIds)) {
      const existingListIds = new Set(contact.lists.map((l) => l.listId));
      const validLists = await prisma.list.findMany({
        where: { id: { in: listIds }, accountId, deletedAt: null },
        select: { id: true },
      });
      const targetListIds = new Set(validLists.map((l) => l.id));

      const toAdd = [...targetListIds].filter((lid) => !existingListIds.has(lid));
      const toRemove = [...existingListIds].filter((lid) => !targetListIds.has(lid));

      if (toRemove.length > 0) {
        await prisma.contactList.deleteMany({
          where: { contactId: id, listId: { in: toRemove } },
        });
      }
      if (toAdd.length > 0) {
        await prisma.contactList.createMany({
          data: toAdd.map((listId) => ({ contactId: id, listId })),
          skipDuplicates: true,
        });
      }

      for (const listId of toAdd) {
        await this.emitContactEventSafely({
          accountId,
          contactId: id,
          type: 'LIST_JOINED',
          listId,
        });
      }
      for (const listId of toRemove) {
        await this.emitContactEventSafely({
          accountId,
          contactId: id,
          type: 'LIST_LEFT',
          listId,
        });
      }
    }

    if (Array.isArray(tagIds)) {
      const existingTagIds = new Set(contact.tags.map((t) => t.tagId));
      const validTags = await prisma.tag.findMany({
        where: { id: { in: tagIds }, accountId, deletedAt: null },
        select: { id: true },
      });
      const targetTagIds = new Set(validTags.map((t) => t.id));

      const toAdd = [...targetTagIds].filter((tid) => !existingTagIds.has(tid));
      const toRemove = [...existingTagIds].filter((tid) => !targetTagIds.has(tid));

      if (toRemove.length > 0) {
        await prisma.contactTag.deleteMany({
          where: { contactId: id, tagId: { in: toRemove } },
        });
      }
      if (toAdd.length > 0) {
        await prisma.contactTag.createMany({
          data: toAdd.map((tagId) => ({ contactId: id, tagId })),
          skipDuplicates: true,
        });
      }

      for (const tagId of toAdd) {
        await this.emitContactEventSafely({
          accountId,
          contactId: id,
          type: 'TAG_ADDED',
          tagId,
        });
      }
      for (const tagId of toRemove) {
        await this.emitContactEventSafely({
          accountId,
          contactId: id,
          type: 'TAG_REMOVED',
          tagId,
        });
      }
    }

    return this.findOne(accountId, id);
  }

  async remove(accountId: string, id: string) {
    const contact = await this.findOne(accountId, id);

    await prisma.contactList.deleteMany({
      where: { contactId: contact.id },
    });
    await prisma.contactTag.deleteMany({
      where: { contactId: contact.id },
    });

    return prisma.contact.update({
      where: { id: contact.id },
      data: {
        deletedAt: new Date(),
        email: `${contact.email}__deleted_${Date.now()}_${contact.id.slice(0, 6)}`,
      },
    });
  }

  async bulkDelete(accountId: string, ids: string[]) {
    if (ids.length === 0) {
      return { success: true, count: 0 };
    }

    const targets = await prisma.contact.findMany({
      where: { id: { in: ids }, accountId, deletedAt: null },
      select: { id: true, email: true },
    });

    if (targets.length === 0) {
      return { success: true, count: 0 };
    }

    const targetIds = targets.map((t) => t.id);

    await prisma.contactList.deleteMany({
      where: {
        contactId: { in: targetIds },
        contact: { accountId },
      },
    });
    await prisma.contactTag.deleteMany({
      where: {
        contactId: { in: targetIds },
        contact: { accountId },
      },
    });

    const deletedAt = new Date();
    const stamp = deletedAt.getTime();
    await prisma.$transaction(
      targets.map((target) =>
        prisma.contact.update({
          where: { id: target.id },
          data: {
            deletedAt,
            email: `${target.email}__deleted_${stamp}_${target.id.slice(0, 6)}`,
          },
        }),
      ),
    );
    return { success: true, count: targets.length };
  }

  private async enqueueWithTimeout<T>(
    enqueue: () => Promise<T>,
    onFailure: () => Promise<void>,
    jobLabel: string,
    timeoutMs = 5000,
  ): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    try {
      return await Promise.race([
        enqueue(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            reject(new Error(`Timed out queuing ${jobLabel} after ${timeoutMs}ms`));
          }, timeoutMs);
        }),
      ]);
    } catch (err) {
      await onFailure().catch(() => {});
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`Failed to enqueue ${jobLabel}: ${message}`);
      throw new ServiceUnavailableException(
        'Background queue (Redis) is unreachable. Make sure Redis is running on port 6379 and try again.',
      );
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async importContacts(
    accountId: string,
    filePath: string,
    mappings: Record<string, string>,
  ) {
    // Create an ImportJob in the DB
    const importJob = await prisma.importJob.create({
      data: {
        accountId,
        status: 'PENDING',
        fileUrl: filePath,
      },
    });

    const jobData: ContactsImportJobData = {
      jobId: importJob.id,
      accountId,
      filePath,
      mappings,
    };

    // Fail fast rather than hanging the HTTP request when Redis is stopped
    await this.enqueueWithTimeout(
      () => this.contactsImportQueue.add('import', jobData),
      () =>
        prisma.importJob
          .update({
            where: { id: importJob.id },
            data: { status: 'FAILED' },
          })
          .then(() => undefined),
      `contact import ${importJob.id}`,
    );

    return {
      success: true,
      jobId: importJob.id,
      message: 'Import started asynchronously',
    };
  }

  async getImportStatus(accountId: string, jobId: string) {
    const job = await prisma.importJob.findFirst({
      where: { id: jobId, accountId },
    });

    if (!job) {
      throw new NotFoundException('Import job not found');
    }

    return job;
  }

  async exportContacts(accountId: string, contactIds?: string[]) {
    // Create an ExportJob in the DB
    const exportJob = await prisma.exportJob.create({
      data: {
        accountId,
        status: 'PENDING',
        contactIds:
          contactIds && contactIds.length > 0 ? contactIds : Prisma.DbNull,
      },
    });

    const jobData: ContactsExportJobData = {
      jobId: exportJob.id,
      accountId,
      contactIds: contactIds && contactIds.length > 0 ? contactIds : undefined,
    };

    // Fail fast rather than hanging the HTTP request when Redis is stopped
    await this.enqueueWithTimeout(
      () =>
        this.contactsExportQueue.add('export', jobData, {
          removeOnComplete: {
            age: 3600, // keep completed jobs in Redis for 1 hour
            count: 1000,
          },
          removeOnFail: {
            age: 86400, // keep failed jobs in Redis for 24 hours
          },
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        }),
      () =>
        prisma.exportJob
          .update({
            where: { id: exportJob.id },
            data: { status: 'FAILED' },
          })
          .then(() => undefined),
      `contact export ${exportJob.id}`,
    );

    return {
      success: true,
      jobId: exportJob.id,
      message: 'Export started asynchronously',
    };
  }

  async getExportStatus(accountId: string, jobId: string) {
    const job = await prisma.exportJob.findFirst({
      where: { id: jobId, accountId },
    });

    if (!job) {
      throw new NotFoundException('Export job not found');
    }

    return job;
  }

  async getExportFile(accountId: string, jobId: string) {
    const job = await prisma.exportJob.findFirst({
      where: { id: jobId, accountId },
    });

    if (!job) {
      throw new NotFoundException('Export job not found');
    }

    if (job.status !== 'COMPLETED' || !job.fileUrl) {
      throw new NotFoundException('Export file is not ready or does not exist');
    }

    return job.fileUrl;
  }
}
