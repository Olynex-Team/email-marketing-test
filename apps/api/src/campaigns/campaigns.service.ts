import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { prisma, Prisma, ContactStatus } from '@repo/database';
import { SegmentsService } from '../segments/segments.service';
import type {
  CreateCampaignDto,
  UpdateCampaignDto,
  QueryCampaignsDto,
  AudienceDefinitionDto,
  UpdateCampaignAudienceDto,
  PreviewCampaignAudienceDto,
  AudienceSnapshotDto,
} from './dto/campaigns.dto';

@Injectable()
export class CampaignsService {
  constructor(private readonly segmentsService: SegmentsService) {}

  private assertAudienceModifiable(status: string) {
    if (status !== 'DRAFT' && status !== 'READY') {
      throw new BadRequestException(
        `Campaign audience cannot be modified when status is ${status}. Only DRAFT and READY campaigns allow audience modifications.`,
      );
    }
  }

  private async buildAudienceWhereClause(
    accountId: string,
    definition: AudienceDefinitionDto,
  ): Promise<Prisma.ContactWhereInput | null> {
    const listIds = definition.listIds || [];
    const tagIds = definition.tagIds || [];
    const segmentIds = definition.segmentIds || [];

    if (
      listIds.length === 0 &&
      tagIds.length === 0 &&
      segmentIds.length === 0
    ) {
      return null;
    }

    const orConditions: Prisma.ContactWhereInput[] = [];

    if (listIds.length > 0) {
      orConditions.push({
        lists: {
          some: {
            listId: { in: listIds },
          },
        },
      });
    }

    if (tagIds.length > 0) {
      orConditions.push({
        tags: {
          some: {
            tagId: { in: tagIds },
          },
        },
      });
    }

    if (segmentIds.length > 0) {
      const activeSegments = await prisma.segment.findMany({
        where: {
          id: { in: segmentIds },
          accountId,
          deletedAt: null,
          status: 'ACTIVE',
        },
      });

      for (const segment of activeSegments) {
        if (segment.rules) {
          const segmentWhere = this.segmentsService.buildWhereClause(
            accountId,
            segment.rules as any,
          );
          orConditions.push(segmentWhere);
        }
      }
    }

    if (orConditions.length === 0) {
      return null;
    }

    return {
      accountId,
      deletedAt: null,
      status: ContactStatus.SUBSCRIBED,
      OR: orConditions,
    };
  }

  async create(accountId: string, dto: CreateCampaignDto) {
    const existing = await prisma.campaign.findFirst({
      where: {
        accountId,
        name: dto.name,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        'A campaign with this name already exists in your account.',
      );
    }

    return prisma.campaign.create({
      data: {
        accountId,
        name: dto.name,
        description: dto.description || null,
        status: 'DRAFT',
      },
    });
  }

  async findAll(accountId: string, query: QueryCampaignsDto) {
    const { page = 1, limit = 10, search, status } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.CampaignWhereInput = {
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

    const [total, campaigns] = await Promise.all([
      prisma.campaign.count({ where }),
      prisma.campaign.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          name: true,
          description: true,
          subject: true,
          previewText: true,
          status: true,
          audience: true,
          audienceSnapshot: true,
          scheduledAt: true,
          sentAt: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    return {
      data: campaigns,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(accountId: string, id: string) {
    const campaign = await prisma.campaign.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }

    return campaign;
  }

  async update(accountId: string, id: string, dto: UpdateCampaignDto) {
    const campaign = await prisma.campaign.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }

    // Prevent editing archived campaigns unless restoring
    if (
      campaign.status === 'ARCHIVED' &&
      (!dto.status || dto.status === 'ARCHIVED')
    ) {
      throw new BadRequestException(
        'Archived campaigns cannot be edited. Restore the campaign to active or draft status first.',
      );
    }

    if (dto.name && dto.name !== campaign.name) {
      const existing = await prisma.campaign.findFirst({
        where: {
          accountId,
          name: dto.name,
          deletedAt: null,
          NOT: { id },
        },
      });

      if (existing) {
        throw new ConflictException(
          'A campaign with this name already exists in your account.',
        );
      }
    }

    return prisma.campaign.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
    });
  }

  async remove(accountId: string, id: string) {
    const campaign = await prisma.campaign.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }

    await prisma.campaign.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { success: true };
  }

  async duplicate(accountId: string, id: string) {
    const campaign = await prisma.campaign.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }

    // Generate unique copy name
    const MAX_COPY_ATTEMPTS = 20;
    let copyName = `${campaign.name} Copy`;
    let resolved = false;

    for (let attempt = 0; attempt <= MAX_COPY_ATTEMPTS; attempt++) {
      const nameToTry =
        attempt === 0 ? copyName : `${campaign.name} Copy ${attempt}`;
      const existing = await prisma.campaign.findFirst({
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
        'Unable to generate a unique copy name. Please rename the original campaign and try again.',
      );
    }

    return prisma.campaign.create({
      data: {
        accountId,
        name: copyName,
        description: campaign.description,
        subject: campaign.subject,
        previewText: campaign.previewText,
        templateId: campaign.templateId,
        templateSnapshot: campaign.templateSnapshot ?? Prisma.DbNull,
        builderContent: campaign.builderContent ?? Prisma.DbNull,
        content: campaign.content,
        audience: campaign.audience ?? Prisma.DbNull,
        audienceSnapshot: campaign.audienceSnapshot ?? Prisma.DbNull,
        status: 'DRAFT',
      },
    });
  }

  async archive(accountId: string, id: string) {
    const campaign = await prisma.campaign.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }

    return prisma.campaign.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });
  }

  async getAudience(accountId: string, campaignId: string) {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, accountId, deletedAt: null },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }

    const [recipientCount, lists, tags, segments] = await Promise.all([
      prisma.campaignRecipient.count({
        where: { campaignId, accountId },
      }),
      prisma.list.findMany({
        where: { accountId, deletedAt: null, status: 'ACTIVE' },
        select: {
          id: true,
          name: true,
          description: true,
          _count: {
            select: {
              contacts: {
                where: {
                  contact: {
                    accountId,
                    deletedAt: null,
                    status: ContactStatus.SUBSCRIBED,
                  },
                },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.tag.findMany({
        where: { accountId, deletedAt: null, status: 'ACTIVE' },
        select: {
          id: true,
          name: true,
          color: true,
          _count: {
            select: {
              contacts: {
                where: {
                  contact: {
                    accountId,
                    deletedAt: null,
                    status: ContactStatus.SUBSCRIBED,
                  },
                },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.segment.findMany({
        where: { accountId, deletedAt: null, status: 'ACTIVE' },
        orderBy: { name: 'asc' },
      }),
    ]);

    const segmentsWithCounts = await Promise.all(
      segments.map(async (segment) => {
        const rules = segment.rules as any;
        const segmentWhere = this.segmentsService.buildWhereClause(
          accountId,
          rules,
        );
        const contactWhere: Prisma.ContactWhereInput = {
          AND: [
            segmentWhere,
            { deletedAt: null, status: ContactStatus.SUBSCRIBED },
          ],
        };
        const totalContacts = await prisma.contact.count({
          where: contactWhere,
        });

        return {
          id: segment.id,
          name: segment.name,
          description: segment.description,
          rules: segment.rules,
          totalContacts,
        };
      }),
    );

    const formattedLists = lists.map((l) => ({
      id: l.id,
      name: l.name,
      description: l.description,
      totalContacts: l._count.contacts,
    }));

    const formattedTags = tags.map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      totalContacts: t._count.contacts,
    }));

    return {
      campaignId: campaign.id,
      status: campaign.status,
      audience: campaign.audience || {
        listIds: [],
        tagIds: [],
        segmentIds: [],
      },
      audienceSnapshot: campaign.audienceSnapshot || null,
      recipientCount,
      options: {
        lists: formattedLists,
        tags: formattedTags,
        segments: segmentsWithCounts,
      },
    };
  }

  async updateAudience(
    accountId: string,
    campaignId: string,
    dto: UpdateCampaignAudienceDto,
  ) {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, accountId, deletedAt: null },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }

    this.assertAudienceModifiable(campaign.status);

    const where = await this.buildAudienceWhereClause(accountId, dto);

    let contactIds: string[] = [];
    if (where) {
      const contacts = await prisma.contact.findMany({
        where,
        select: { id: true },
      });
      contactIds = Array.from(new Set(contacts.map((c) => c.id)));
    }

    const audienceSnapshot: AudienceSnapshotDto = {
      recipientCount: contactIds.length,
      resolvedAt: new Date().toISOString(),
      selectedLists: dto.listIds || [],
      selectedTags: dto.tagIds || [],
      selectedSegments: dto.segmentIds || [],
    };

    await prisma.$transaction(async (tx) => {
      // Remove prior recipient records for this campaign
      await tx.campaignRecipient.deleteMany({
        where: { campaignId, accountId },
      });

      // Insert new resolved recipients in batches
      if (contactIds.length > 0) {
        const BATCH_SIZE = 1000;
        for (let i = 0; i < contactIds.length; i += BATCH_SIZE) {
          const batch = contactIds.slice(i, i + BATCH_SIZE);
          await tx.campaignRecipient.createMany({
            data: batch.map((contactId) => ({
              accountId,
              campaignId,
              contactId,
              deliveryStatus: 'PENDING',
            })),
            skipDuplicates: true,
          });
        }
      }

      await tx.campaign.update({
        where: { id: campaignId },
        data: {
          audience: dto as unknown as Prisma.InputJsonValue,
          audienceSnapshot:
            audienceSnapshot as unknown as Prisma.InputJsonValue,
        },
      });
    });

    return {
      success: true,
      audience: dto,
      audienceSnapshot,
      recipientCount: contactIds.length,
    };
  }

  async previewAudience(
    accountId: string,
    campaignId: string,
    dto: PreviewCampaignAudienceDto,
  ) {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, accountId, deletedAt: null },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }

    const hasExplicitDefinition =
      (dto.listIds && dto.listIds.length > 0) ||
      (dto.tagIds && dto.tagIds.length > 0) ||
      (dto.segmentIds && dto.segmentIds.length > 0);

    const definition: AudienceDefinitionDto = hasExplicitDefinition
      ? {
          listIds: dto.listIds || [],
          tagIds: dto.tagIds || [],
          segmentIds: dto.segmentIds || [],
        }
      : ((campaign.audience as unknown as AudienceDefinitionDto) || {
          listIds: [],
          tagIds: [],
          segmentIds: [],
        });

    const baseWhere = await this.buildAudienceWhereClause(
      accountId,
      definition,
    );

    const { page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;

    if (!baseWhere) {
      return {
        data: [],
        meta: {
          total: 0,
          page,
          limit,
          totalPages: 1,
        },
      };
    }

    const where: Prisma.ContactWhereInput = search
      ? {
          AND: [
            baseWhere,
            {
              OR: [
                { email: { contains: search, mode: 'insensitive' } },
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { company: { contains: search, mode: 'insensitive' } },
              ],
            },
          ],
        }
      : baseWhere;

    const [total, contacts] = await Promise.all([
      prisma.contact.count({ where }),
      prisma.contact.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          lists: {
            include: {
              list: true,
            },
          },
          tags: {
            include: {
              tag: true,
            },
          },
        },
      }),
    ]);

    const formattedContacts = contacts.map((contact) => {
      const matchedLists = contact.lists
        .filter((l) => (definition.listIds || []).includes(l.listId))
        .map((l) => ({ type: 'LIST', name: l.list.name }));

      const matchedTags = contact.tags
        .filter((t) => (definition.tagIds || []).includes(t.tagId))
        .map((t) => ({
          type: 'TAG',
          name: t.tag.name,
          color: t.tag.color,
        }));

      const sources = [...matchedLists, ...matchedTags];
      if (sources.length === 0 && (definition.segmentIds || []).length > 0) {
        sources.push({ type: 'SEGMENT', name: 'Segment Rule' });
      }

      return {
        id: contact.id,
        email: contact.email,
        firstName: contact.firstName,
        lastName: contact.lastName,
        company: contact.company,
        status: contact.status,
        createdAt: contact.createdAt,
        sources,
      };
    });

    return {
      data: formattedContacts,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async refreshAudience(accountId: string, campaignId: string) {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, accountId, deletedAt: null },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }

    this.assertAudienceModifiable(campaign.status);

    const definition = (campaign.audience as unknown as AudienceDefinitionDto) || {
      listIds: [],
      tagIds: [],
      segmentIds: [],
    };

    if (
      (!definition.listIds || definition.listIds.length === 0) &&
      (!definition.tagIds || definition.tagIds.length === 0) &&
      (!definition.segmentIds || definition.segmentIds.length === 0)
    ) {
      throw new BadRequestException(
        'Campaign has no audience sources configured. Please configure an audience first.',
      );
    }

    return this.updateAudience(accountId, campaignId, definition);
  }
}
