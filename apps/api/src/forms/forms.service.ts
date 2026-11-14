import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { prisma, Prisma } from '@repo/database';
import type {
  CreateFormDto,
  UpdateFormDto,
  QueryFormsDto,
  SubmitFormDto,
  FormFieldDto,
} from './dto/forms.dto';
import { DatabaseSuppressionEngine, formatSenderAddress } from '@repo/email';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { TRACKING_QUEUE_NAME, TrackingJobActions } from '@repo/queue';
import { TriggerResolver } from '../automation/engine/trigger-resolver';
import { EmailProvidersService } from '../email-providers/email-providers.service';

@Injectable()
export class FormsService {
  private readonly logger = new Logger(FormsService.name);

  constructor(
    private readonly suppressionEngine: DatabaseSuppressionEngine,
    @InjectQueue(TRACKING_QUEUE_NAME) private readonly trackingQueue: Queue,
    @Optional() private readonly triggerResolver?: TriggerResolver,
    @Optional() private readonly emailProvidersService?: EmailProvidersService,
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

    const dtoAny = dto as CreateFormDto & Record<string, any>;
    const form = await prisma.form.create({
      data: {
        accountId,
        name: dto.name,
        description: dto.description || null,
        fields: dto.fields as unknown as Prisma.InputJsonValue,
        listId: dto.listId || null,
        tags: validTags,
        ...(dtoAny.status ? { status: dtoAny.status } : {}),
        ...(dtoAny.doubleOptIn !== undefined
          ? { doubleOptIn: Boolean(dtoAny.doubleOptIn) }
          : {}),
        ...(dtoAny.behavior !== undefined
          ? { behavior: dtoAny.behavior as Prisma.InputJsonValue }
          : {}),
        ...(dtoAny.successSettings !== undefined
          ? { successSettings: dtoAny.successSettings as Prisma.InputJsonValue }
          : {}),
        ...(dtoAny.branding !== undefined
          ? { branding: dtoAny.branding as Prisma.InputJsonValue }
          : {}),
        ...(dtoAny.embedSettings !== undefined
          ? { embedSettings: dtoAny.embedSettings as Prisma.InputJsonValue }
          : {}),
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

    const dtoAny = dto as UpdateFormDto & Record<string, any>;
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
        ...(dtoAny.doubleOptIn !== undefined
          ? { doubleOptIn: Boolean(dtoAny.doubleOptIn) }
          : {}),
        ...(dtoAny.behavior !== undefined
          ? { behavior: dtoAny.behavior as Prisma.InputJsonValue }
          : {}),
        ...(dtoAny.successSettings !== undefined
          ? { successSettings: dtoAny.successSettings as Prisma.InputJsonValue }
          : {}),
        ...(dtoAny.branding !== undefined
          ? { branding: dtoAny.branding as Prisma.InputJsonValue }
          : {}),
        ...(dtoAny.embedSettings !== undefined
          ? { embedSettings: dtoAny.embedSettings as Prisma.InputJsonValue }
          : {}),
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
        branding: true,
        behavior: true,
        doubleOptIn: true,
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

  async submitPublicForm(
    publicId: string,
    dto: SubmitFormDto,
    clientIp?: string,
  ) {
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

    const dtoAny = dto as SubmitFormDto & Record<string, any>;
    if (
      (typeof dtoAny.honeypot === 'string' && dtoAny.honeypot.trim() !== '') ||
      (typeof dtoAny._hp === 'string' && dtoAny._hp.trim() !== '')
    ) {
      return {
        success: true,
        message: 'Thank you for subscribing!',
        redirectUrl: null,
      };
    }

    const fields = (form.fields as unknown as FormFieldDto[]) || [];

    // Validate required fields based on form configuration
    for (const field of fields) {
      if (field.enabled && field.required) {
        const val = dtoAny[field.fieldKey];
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
    const formBehavior = (form.behavior as Record<string, any>) || {};
    const successSettings = (form.successSettings as Record<string, any>) || {};

    // Active suppression compliance check BEFORE mutating contact status
    const activeSuppression = await prisma.suppressionRecord.findFirst({
      where: {
        accountId: form.accountId,
        email: normalizedEmail,
        active: true,
      },
    });

    let isReactivated = false;
    if (activeSuppression) {
      const reason = String(activeSuppression.reason || '');
      const neverAutoReactivate = [
        'HARD_BOUNCE',
        'COMPLAINT',
        'SOFT_BOUNCE_THRESHOLD',
        'MANUAL',
      ].includes(reason);

      if (neverAutoReactivate) {
        throw new BadRequestException(
          'Compliance Error: This email address cannot be subscribed via a public form.',
        );
      }

      const settings = await prisma.accountSettings.findUnique({
        where: { accountId: form.accountId },
      });

      const canReactivate =
        formBehavior.reactivateSuppressedContacts !== undefined
          ? Boolean(formBehavior.reactivateSuppressedContacts)
          : Boolean(settings?.reactivateSuppressedContactsOnOptIn);

      if (!canReactivate) {
        throw new BadRequestException(
          'Compliance Error: This email address is suppressed and cannot be resubscribed via this form.',
        );
      }
    }

    // Check if contact already exists in this account
    const existingContact = await prisma.contact.findFirst({
      where: {
        accountId: form.accountId,
        email: normalizedEmail,
        deletedAt: null,
      },
    });

    const isDoubleOptIn = Boolean((form as any).doubleOptIn);
    const alreadySubscribed =
      existingContact?.status === 'SUBSCRIBED' && !activeSuppression;

    if (isDoubleOptIn && !alreadySubscribed) {
      const confirmationToken = crypto.randomBytes(32).toString('hex');
      const consentSource = `form:${form.id}`;

      const pendingContact = existingContact
        ? await prisma.contact.update({
            where: { id: existingContact.id },
            data: {
              ...(dto.firstName?.trim()
                ? { firstName: dto.firstName.trim() }
                : {}),
              ...(dto.lastName?.trim()
                ? { lastName: dto.lastName.trim() }
                : {}),
              ...(dto.phone?.trim() ? { phone: dto.phone.trim() } : {}),
              ...(dto.company?.trim() ? { company: dto.company.trim() } : {}),
              status: 'PENDING',
              confirmationToken,
              consentIp: clientIp || null,
              consentSource,
            },
          })
        : await prisma.contact.create({
            data: {
              accountId: form.accountId,
              email: normalizedEmail,
              firstName: dto.firstName?.trim() || null,
              lastName: dto.lastName?.trim() || null,
              phone: dto.phone?.trim() || null,
              company: dto.company?.trim() || null,
              status: 'PENDING',
              confirmationToken,
              consentIp: clientIp || null,
              consentSource,
            },
          });

      await prisma.form.update({
        where: { id: form.id },
        data: { submissions: { increment: 1 } },
      });

      await this.sendDoubleOptInEmail(
        form.accountId,
        form.name,
        normalizedEmail,
        confirmationToken,
        dto.firstName?.trim(),
      );

      await this.trackingQueue.add(TrackingJobActions.PROCESS_EVENTS, {
        accountId: form.accountId,
        events: [
          {
            accountId: form.accountId,
            contactId: pendingContact.id,
            source: 'WEB_FORM',
            type: 'FORM_SUBMITTED',
            occurredAt: new Date().toISOString(),
            metadata: { formId: form.id, doubleOptInPending: true },
          },
        ],
      });

      return {
        success: true,
        doubleOptIn: true,
        message:
          'Please check your inbox and click the confirmation link to complete your subscription.',
        redirectUrl: null,
        contactId: pendingContact.id,
      };
    }

    if (activeSuppression) {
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
    }

    let contactId: string;
    const isNewContact = !existingContact;
    const consentData = {
      consentAt: new Date(),
      consentIp: clientIp || null,
      consentSource: `form:${form.id}`,
      confirmationToken: null,
    };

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
          ...consentData,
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
          ...consentData,
        },
      });
      contactId = created.id;
    }

    const assigned = await this.assignFormListsAndTags(
      form.accountId,
      contactId,
      form.listId,
      form.tags || [],
    );

    // Increment submissions counter atomically
    await prisma.form.update({
      where: { id: form.id },
      data: {
        submissions: { increment: 1 },
      },
    });

    await this.dispatchOptInAutomations(form.accountId, contactId, {
      formId: form.id,
      isNewContact,
      isReactivated,
      listId: assigned.assignedListId,
      tagIds: assigned.assignedTagIds,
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
      accountId: form.accountId,
      events: trackingEvents,
    });

    return {
      success: true,
      doubleOptIn: false,
      message: successSettings.message || 'Thank you for subscribing!',
      redirectUrl: successSettings.redirectUrl || null,
      contactId,
    };
  }

  async confirmDoubleOptIn(token: string) {
    if (!token || typeof token !== 'string' || token.trim().length < 16) {
      throw new BadRequestException('Invalid confirmation token.');
    }

    const contact = await prisma.contact.findFirst({
      where: {
        confirmationToken: token.trim(),
        deletedAt: null,
      },
    });

    if (!contact) {
      throw new NotFoundException(
        'Confirmation link is invalid or has already been used.',
      );
    }

    const formId = contact.consentSource?.startsWith('form:')
      ? contact.consentSource.slice(5)
      : null;

    const form = formId
      ? await prisma.form.findFirst({
          where: { id: formId, accountId: contact.accountId, deletedAt: null },
        })
      : null;

    await prisma.suppressionRecord.updateMany({
      where: {
        accountId: contact.accountId,
        email: contact.email.toLowerCase(),
        reason: 'UNSUBSCRIBED',
        active: true,
      },
      data: {
        active: false,
        restoredAt: new Date(),
        restoredBy: 'DOUBLE_OPT_IN',
      },
    });

    await prisma.contact.update({
      where: { id: contact.id },
      data: {
        status: 'SUBSCRIBED',
        confirmationToken: null,
        consentAt: new Date(),
      },
    });

    const assigned = form
      ? await this.assignFormListsAndTags(
          contact.accountId,
          contact.id,
          form.listId,
          form.tags || [],
        )
      : { assignedListId: null, assignedTagIds: [] };

    await this.dispatchOptInAutomations(contact.accountId, contact.id, {
      formId: form?.id,
      isNewContact: true,
      isReactivated: false,
      listId: assigned.assignedListId,
      tagIds: assigned.assignedTagIds,
    });

    await this.trackingQueue.add(TrackingJobActions.PROCESS_EVENTS, {
      accountId: contact.accountId,
      events: [
        {
          accountId: contact.accountId,
          contactId: contact.id,
          source: 'WEB_FORM',
          type: 'FORM_SUBMITTED',
          occurredAt: new Date().toISOString(),
          metadata: { formId: form?.id, doubleOptInConfirmed: true },
        },
      ],
    });

    const successSettings =
      (form?.successSettings as Record<string, any> | null) || {};
    return {
      success: true,
      message:
        successSettings.message ||
        'Your email subscription has been confirmed. Thank you!',
      redirectUrl: successSettings.redirectUrl || null,
    };
  }

  private async assignFormListsAndTags(
    accountId: string,
    contactId: string,
    listId: string | null,
    tagIds: string[],
  ) {
    let assignedListId: string | null = null;
    if (listId) {
      const listExists = await prisma.list.findFirst({
        where: { id: listId, accountId, deletedAt: null },
        select: { id: true },
      });
      if (listExists) {
        await prisma.contactList.createMany({
          data: [{ contactId, listId: listExists.id }],
          skipDuplicates: true,
        });
        assignedListId = listExists.id;
      }
    }

    const assignedTagIds: string[] = [];
    if (tagIds.length > 0) {
      const validTags = await prisma.tag.findMany({
        where: { id: { in: tagIds }, accountId, deletedAt: null },
        select: { id: true },
      });
      if (validTags.length > 0) {
        await prisma.contactTag.createMany({
          data: validTags.map((t) => ({ contactId, tagId: t.id })),
          skipDuplicates: true,
        });
        assignedTagIds.push(...validTags.map((t) => t.id));
      }
    }

    return { assignedListId, assignedTagIds };
  }

  private async dispatchOptInAutomations(
    accountId: string,
    contactId: string,
    opts: {
      formId?: string;
      isNewContact: boolean;
      isReactivated: boolean;
      listId: string | null;
      tagIds: string[];
    },
  ) {
    if (!this.triggerResolver) return;
    try {
      if (opts.isNewContact) {
        await this.triggerResolver.handleContactEvent({
          accountId,
          contactId,
          type: 'CONTACT_ADDED',
        });
      }
      if (opts.listId) {
        await this.triggerResolver.handleContactEvent({
          accountId,
          contactId,
          type: 'LIST_JOINED',
          listId: opts.listId,
        });
      }
      for (const tagId of opts.tagIds) {
        await this.triggerResolver.handleContactEvent({
          accountId,
          contactId,
          type: 'TAG_ADDED',
          tagId,
        });
      }
      if (opts.formId) {
        await this.triggerResolver.handleTrackingEvent({
          accountId,
          contactId,
          type: 'FORM_SUBMITTED',
          metadata: {
            formId: opts.formId,
            isReactivated: opts.isReactivated,
          },
        });
      }
    } catch (err) {
      this.logger.warn(
        `Non-blocking form automation trigger error: ${(err as Error).message}`,
      );
    }
  }

  private async sendDoubleOptInEmail(
    accountId: string,
    formName: string,
    recipientEmail: string,
    token: string,
    firstName?: string,
  ) {
    if (!this.emailProvidersService) {
      this.logger.warn(
        `EmailProvidersService unavailable; skipping double opt-in email for ${recipientEmail}`,
      );
      return;
    }

    try {
      const [settings, providerRecord, senderRecord] = await Promise.all([
        prisma.accountSettings.findUnique({ where: { accountId } }),
        prisma.emailProvider.findFirst({
          where: { accountId, status: 'ACTIVE', deletedAt: null },
          orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
        }),
        prisma.senderIdentity.findFirst({
          where: { accountId, deletedAt: null },
          orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
        }),
      ]);

      const targetProviderId =
        settings?.defaultEmailProviderId || providerRecord?.id;
      if (!targetProviderId || !senderRecord) {
        this.logger.warn(
          `No active email provider or sender identity for account ${accountId}; confirmation email not sent.`,
        );
        return;
      }

      const provider = await this.emailProvidersService.getProviderInstance(
        accountId,
        targetProviderId,
      );
      const apiBase = (
        process.env.API_URL ||
        process.env.BACKEND_URL ||
        'http://localhost:4000'
      ).replace(/\/$/, '');
      const confirmUrl = `${apiBase}/api/public/forms/confirm?token=${encodeURIComponent(token)}`;
      const orgName = settings?.organizationName || 'Our Newsletter';
      const greeting = firstName ? `Hi ${firstName},` : 'Hello,';

      await provider.sendEmail({
        to: recipientEmail,
        from: formatSenderAddress(senderRecord.email, senderRecord.name || orgName),
        replyTo: senderRecord.replyTo || undefined,
        subject: `Confirm your subscription to ${orgName}`,
        html: `<!doctype html><html><body style="font-family:Arial,sans-serif;line-height:1.6;color:#1e293b;max-width:560px;margin:24px auto;padding:20px;">
          <h2 style="margin-top:0;">Confirm your subscription</h2>
          <p>${greeting}</p>
          <p>Thanks for signing up via <strong>${formName}</strong>. Please confirm your email address to activate your subscription:</p>
          <p style="margin:24px 0;"><a href="${confirmUrl}" style="display:inline-block;padding:12px 24px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;">Confirm Subscription</a></p>
          <p style="font-size:13px;color:#64748b;">Or copy and paste this link in your browser:<br>${confirmUrl}</p>
          <p style="font-size:12px;color:#94a3b8;">If you didn't request this subscription, you can safely ignore this email.</p>
        </body></html>`,
        text: `${greeting}\n\nPlease confirm your subscription to ${orgName} (${formName}) by visiting:\n${confirmUrl}\n\nIf you did not request this, simply ignore this email.`,
      });
    } catch (err) {
      this.logger.warn(
        `Failed to send double opt-in confirmation email: ${(err as Error).message}`,
      );
    }
  }
}
