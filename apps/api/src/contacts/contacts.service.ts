import {
  Injectable,
  NotFoundException,
  ConflictException,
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

@Injectable()
export class ContactsService {
  constructor(
    @InjectQueue(CONTACTS_IMPORT_QUEUE_NAME)
    private readonly contactsImportQueue: Queue,
    @InjectQueue(CONTACTS_EXPORT_QUEUE_NAME)
    private readonly contactsExportQueue: Queue,
  ) {}
  async create(accountId: string, createContactDto: CreateContactDto) {
    const existing = await prisma.contact.findFirst({
      where: {
        accountId,
        email: createContactDto.email,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        'A contact with this email already exists in this account.',
      );
    }

    return prisma.contact.create({
      data: {
        ...createContactDto,
        accountId,
      },
    });
  }

  async findAll(accountId: string, query: QueryContactsDto) {
    const { page, limit, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ContactWhereInput = {
      accountId,
      deletedAt: null,
    };

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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

    if (updateContactDto.email && updateContactDto.email !== contact.email) {
      const existing = await prisma.contact.findFirst({
        where: {
          accountId,
          email: updateContactDto.email,
          deletedAt: null,
        },
      });

      if (existing) {
        throw new ConflictException(
          'A contact with this email already exists in this account.',
        );
      }
    }

    return prisma.contact.update({
      where: { id },
      data: updateContactDto,
    });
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
      data: { deletedAt: new Date() },
    });
  }

  async bulkDelete(accountId: string, ids: string[]) {
    // Only delete contacts, list associations, and tag associations that belong to this account
    await prisma.contactList.deleteMany({
      where: {
        contactId: { in: ids },
        contact: { accountId },
      },
    });
    await prisma.contactTag.deleteMany({
      where: {
        contactId: { in: ids },
        contact: { accountId },
      },
    });

    const result = await prisma.contact.updateMany({
      where: {
        id: { in: ids },
        accountId,
      },
      data: { deletedAt: new Date() },
    });
    return { success: true, count: result.count };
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

    // Queue the job
    await this.contactsImportQueue.add('import', jobData);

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

    // Queue the job with retention and backoff options
    await this.contactsExportQueue.add('export', jobData, {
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
    });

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
