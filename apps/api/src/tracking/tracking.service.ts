import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { prisma } from '@repo/database';
import type {
  CreateTrackingEventDto,
  QueryTrackingEventsDto,
} from './dto/tracking.dto';

@Injectable()
export class TrackingService {
  private readonly logger = new Logger(TrackingService.name);

  /**
   * Append a single immutable tracking event.
   */
  async createEvent(accountId: string, dto: CreateTrackingEventDto) {
    if (!dto.contactId) {
      throw new BadRequestException(
        'contactId is required to record a tracking event.',
      );
    }

    const event = await prisma.trackingEvent.create({
      data: {
        accountId,
        campaignId: dto.campaignId || null,
        campaignRecipientId: dto.campaignRecipientId || null,
        contactId: dto.contactId,
        senderIdentityId: dto.senderIdentityId || null,
        providerId: dto.providerId || null,
        type: dto.type,
        source: dto.source || 'WORKER',
        providerMessageId: dto.providerMessageId || null,
        metadata: dto.metadata ? (dto.metadata as any) : undefined,
        occurredAt: dto.occurredAt
          ? new Date(dto.occurredAt as string | number | Date)
          : new Date(),
      },
      include: {
        contact: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        campaign: {
          select: {
            id: true,
            name: true,
          },
        },
        senderIdentity: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        provider: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
    });

    return event;
  }

  /**
   * Batch-append multiple immutable tracking events (used by workers and webhook batch processors).
   */
  async createManyEvents(accountId: string, events: CreateTrackingEventDto[]) {
    if (!events || events.length === 0) {
      return { count: 0 };
    }

    const records = events.map((event) => ({
      accountId,
      campaignId: event.campaignId || null,
      campaignRecipientId: event.campaignRecipientId || null,
      contactId: event.contactId,
      senderIdentityId: event.senderIdentityId || null,
      providerId: event.providerId || null,
      type: event.type,
      source: event.source || 'WORKER',
      providerMessageId: event.providerMessageId || null,
      metadata: event.metadata ? (event.metadata as any) : undefined,
      occurredAt: event.occurredAt
        ? new Date(event.occurredAt as string | number | Date)
        : new Date(),
    }));

    const result = await prisma.trackingEvent.createMany({
      data: records,
    });

    return result;
  }

  /**
   * Query tracking events with multi-tenant filtering and pagination.
   */
  async findAll(accountId: string, query: QueryTrackingEventsDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 50));
    const skip = (page - 1) * limit;

    const where: any = { accountId };

    if (query.campaignId) {
      where.campaignId = query.campaignId;
    }
    if (query.campaignRecipientId) {
      where.campaignRecipientId = query.campaignRecipientId;
    }
    if (query.contactId) {
      where.contactId = query.contactId;
    }
    if (query.senderIdentityId) {
      where.senderIdentityId = query.senderIdentityId;
    }
    if (query.providerId) {
      where.providerId = query.providerId;
    }
    if (query.type) {
      where.type = query.type;
    }
    if (query.source) {
      where.source = query.source;
    }
    if (query.providerMessageId) {
      where.providerMessageId = query.providerMessageId;
    }

    if (query.startDate || query.endDate) {
      where.occurredAt = {};
      if (query.startDate) {
        where.occurredAt.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        where.occurredAt.lte = new Date(query.endDate);
      }
    }

    const [events, total] = await Promise.all([
      prisma.trackingEvent.findMany({
        where,
        skip,
        take: limit,
        orderBy: { occurredAt: 'desc' },
        include: {
          contact: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          campaign: {
            select: {
              id: true,
              name: true,
            },
          },
          senderIdentity: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          provider: {
            select: {
              id: true,
              name: true,
              type: true,
            },
          },
        },
      }),
      prisma.trackingEvent.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data: events,
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Retrieve a single tracking event by ID.
   */
  async findById(accountId: string, id: string) {
    const event = await prisma.trackingEvent.findFirst({
      where: { id, accountId },
      include: {
        contact: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        campaign: {
          select: {
            id: true,
            name: true,
          },
        },
        campaignRecipient: {
          select: {
            id: true,
            deliveryStatus: true,
            retryCount: true,
            sentAt: true,
            failedAt: true,
          },
        },
        senderIdentity: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        provider: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException(
        `Tracking event with ID "${id}" was not found.`,
      );
    }

    return event;
  }

  /**
   * Retrieve all tracking events for a specific campaign.
   */
  async findByCampaign(
    accountId: string,
    campaignId: string,
    query: QueryTrackingEventsDto,
  ) {
    // Verify campaign exists and belongs to account
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, accountId },
      select: { id: true, name: true },
    });

    if (!campaign) {
      throw new NotFoundException(
        `Campaign with ID "${campaignId}" was not found.`,
      );
    }

    return this.findAll(accountId, { ...query, campaignId });
  }

  /**
   * Retrieve chronological event timeline for a campaign recipient.
   */
  async findByRecipient(accountId: string, recipientId: string) {
    const recipient = await prisma.campaignRecipient.findFirst({
      where: { id: recipientId, accountId },
      select: {
        id: true,
        campaignId: true,
        contactId: true,
        deliveryStatus: true,
        failureReason: true,
        sentAt: true,
        failedAt: true,
      },
    });

    if (!recipient) {
      throw new NotFoundException(
        `Campaign recipient with ID "${recipientId}" was not found.`,
      );
    }

    const events = await prisma.trackingEvent.findMany({
      where: {
        accountId,
        campaignRecipientId: recipientId,
      },
      orderBy: { occurredAt: 'asc' },
      include: {
        senderIdentity: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        provider: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
    });

    return {
      recipient,
      events,
    };
  }

  /**
   * Retrieve complete lifecycle tracking history for a contact.
   */
  async findByContact(
    accountId: string,
    contactId: string,
    query: QueryTrackingEventsDto,
  ) {
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, accountId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        status: true,
      },
    });

    if (!contact) {
      throw new NotFoundException(
        `Contact with ID "${contactId}" was not found.`,
      );
    }

    return this.findAll(accountId, { ...query, contactId });
  }
}
