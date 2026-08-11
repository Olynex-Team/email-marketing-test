import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { prisma, Prisma } from '@repo/database';
import type {
  CreateFormDto,
  UpdateFormDto,
  QueryFormsDto,
  SubmitFormDto,
  FormFieldDto,
} from './dto/forms.dto';
import { DatabaseSuppressionEngine } from '@repo/email';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { TRACKING_QUEUE_NAME, TrackingJobActions } from '@repo/queue';

@Injectable()
export class FormsService {
  constructor(
    private readonly suppressionEngine: DatabaseSuppressionEngine,
    @InjectQueue(TRACKING_QUEUE_NAME) private readonly trackingQueue: Queue,
  ) {}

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

  async getPublicForm(publicId: string) {
    const form = await prisma.form.findFirst({
      where: {
        publicId,
        deletedAt: null,
      },
      select: {
        id: true,
        publicId: true,
        name: true,
        description: true,
        fields: true,
        successSettings: true,
        status: true,
      },
    });

    if (!form) {
      throw new NotFoundException('Form not found.');
    }

    if (form.status !== 'ACTIVE') {
      throw new BadRequestException('This form is currently not active.');
    }

    return form;
  }

  async submitPublicForm(publicId: string, dto: SubmitFormDto) {
    const form = await prisma.form.findFirst({
      where: {
        publicId,
        deletedAt: null,
      },
    });

    if (!form) {
      throw new NotFoundException('Form not found.');
    }

    if (form.status !== 'ACTIVE') {
      throw new BadRequestException(
        'This form is currently not accepting submissions.',
      );
    }

    const fields = (form.fields as unknown as FormFieldDto[]) || [];

    // Validate required fields based on form configuration
    for (const field of fields) {
      if (field.enabled && field.required) {
        const val = dto[field.fieldKey];
        if (
          val === undefined ||
          val === null ||
          (typeof val === 'string' && val.trim() === '')
        ) {
          throw new BadRequestException(
            `${field.label || field.fieldKey} is required.`,
          );
        }
      }
    }

    const normalizedEmail = dto.email.toLowerCase().trim();

    // Check if contact already exists in this account
    const existingContact = await prisma.contact.findFirst({
      where: {
        accountId: form.accountId,
        email: normalizedEmail,
        deletedAt: null,
      },
    });

    let contactId: string;

    if (existingContact) {
      // Update existing contact with submitted non-empty fields
      const updated = await prisma.contact.update({
        where: { id: existingContact.id },
        data: {
          ...(dto.firstName?.trim() ? { firstName: dto.firstName.trim() } : {}),
          ...(dto.lastName?.trim() ? { lastName: dto.lastName.trim() } : {}),
          ...(dto.phone?.trim() ? { phone: dto.phone.trim() } : {}),
          ...(dto.company?.trim() ? { company: dto.company.trim() } : {}),
          status: 'SUBSCRIBED',
        },
      });
      contactId = updated.id;
    } else {
      // Create new contact
      const created = await prisma.contact.create({
        data: {
          accountId: form.accountId,
          email: normalizedEmail,
          firstName: dto.firstName?.trim() || null,
          lastName: dto.lastName?.trim() || null,
          phone: dto.phone?.trim() || null,
          company: dto.company?.trim() || null,
          status: 'SUBSCRIBED',
        },
      });
      contactId = created.id;
    }

    // Suppression Check
    const suppressed = await this.suppressionEngine.getSuppressedEmails(
      form.accountId,
      [normalizedEmail],
    );

    let isReactivated = false;

    if (suppressed.size > 0) {
      // Reactivate suppressed contact based on settings
      const settings = await prisma.accountSettings.findUnique({
        where: { accountId: form.accountId },
      });

      const formBehavior = form.behavior as Record<string, any> | undefined;
      let reactivate = true; // Default

      if (formBehavior?.reactivateSuppressedContacts !== undefined) {
        reactivate = formBehavior.reactivateSuppressedContacts;
      } else if (settings?.reactivateSuppressedContactsOnOptIn !== undefined) {
        reactivate = settings.reactivateSuppressedContactsOnOptIn;
      }

      if (reactivate) {
        await prisma.suppressionRecord.updateMany({
          where: {
            accountId: form.accountId,
            email: normalizedEmail,
            active: true,
          },
          data: {
            active: false,
            restoredAt: new Date(),
            restoredBy: 'WEB_FORM',
          },
        });
        isReactivated = true;
      } else {
        throw new BadRequestException(
          'Compliance Error: This email address is suppressed and cannot be resubscribed via this form.',
        );
      }
    }

    // Assign to configured list if list exists in account
    if (form.listId) {
      const listExists = await prisma.list.findFirst({
        where: {
          id: form.listId,
          accountId: form.accountId,
          deletedAt: null,
        },
        select: { id: true },
      });

      if (listExists) {
        await prisma.contactList.createMany({
          data: [{ contactId, listId: form.listId }],
          skipDuplicates: true,
        });
      }
    }

    // Assign configured tags if tags exist in account
    if (form.tags && form.tags.length > 0) {
      const validTags = await prisma.tag.findMany({
        where: {
          id: { in: form.tags },
          accountId: form.accountId,
          deletedAt: null,
        },
        select: { id: true },
      });

      if (validTags.length > 0) {
        await prisma.contactTag.createMany({
          data: validTags.map((t) => ({ contactId, tagId: t.id })),
          skipDuplicates: true,
        });
      }
    }

    // Increment submissions counter atomically
    await prisma.form.update({
      where: { id: form.id },
      data: {
        submissions: { increment: 1 },
      },
    });

    const trackingEvents: any[] = [];
    const baseEvent = {
      accountId: form.accountId,
      contactId,
      source: 'WEB_FORM',
      occurredAt: new Date().toISOString(),
      metadata: { formId: form.id },
    };

    if (isReactivated) {
      trackingEvents.push({ ...baseEvent, type: 'FORM_REACTIVATED' });
    }

    if (existingContact) {
      trackingEvents.push({ ...baseEvent, type: 'FORM_UPDATED_CONTACT' });
    } else {
      trackingEvents.push({ ...baseEvent, type: 'FORM_SUBMITTED' });
    }

    await this.trackingQueue.add(TrackingJobActions.PROCESS_EVENTS, {
      events: trackingEvents,
    });

    return {
      success: true,
      message: 'Thank you for subscribing!',
    };
  }
}
