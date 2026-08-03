import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { prisma, Prisma } from '@repo/database';
import type {
  CreateCampaignDto,
  UpdateCampaignDto,
  QueryCampaignsDto,
} from './dto/campaigns.dto';

@Injectable()
export class CampaignsService {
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
        totalPages: Math.ceil(total / limit),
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
}
