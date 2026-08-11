import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { prisma, Prisma } from '@repo/database';
import type {
  CreateLandingPageInput,
  UpdateLandingPageInput,
  UpdateLandingPageBuilderInput,
  QueryLandingPagesInput,
} from '@repo/validation';

@Injectable()
export class LandingPagesService {
  async create(accountId: string, dto: CreateLandingPageInput) {
    // Check if slug is unique for this account
    const existingSlug = await prisma.landingPage.findFirst({
      where: {
        accountId,
        slug: dto.slug,
        deletedAt: null,
      },
    });

    if (existingSlug) {
      throw new ConflictException(
        'A landing page with this slug already exists in your account.',
      );
    }

    const landingPage = await prisma.landingPage.create({
      data: {
        accountId,
        name: dto.name,
        description: dto.description || null,
        slug: dto.slug,
        status: 'DRAFT',
        currentVersion: 1,
      },
    });

    // Create initial version draft
    await prisma.landingPageVersion.create({
      data: {
        landingPageId: landingPage.id,
        version: 1,
        status: 'DRAFT',
      },
    });

    return landingPage;
  }

  async findAll(accountId: string, query: QueryLandingPagesInput) {
    const { page = 1, limit = 10, search, status } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.LandingPageWhereInput = {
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

    const [total, landingPages] = await Promise.all([
      prisma.landingPage.count({ where }),
      prisma.landingPage.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const pageIds = landingPages.map((lp) => lp.id);
    const metricsMap = new Map<
      string,
      { views: number; submissions: number; conversionRate: number }
    >();
    for (const id of pageIds) {
      metricsMap.set(id, { views: 0, submissions: 0, conversionRate: 0 });
    }

    if (pageIds.length > 0) {
      const events = await prisma.trackingEvent.findMany({
        where: {
          accountId,
          source: 'LANDING_PAGE',
          type: { in: ['LANDING_PAGE_VIEWED', 'LANDING_PAGE_SUBMITTED'] },
        },
        select: {
          type: true,
          metadata: true,
        },
      });

      for (const evt of events) {
        const lpId = (evt.metadata as any)?.landingPageId;
        if (lpId && metricsMap.has(lpId)) {
          const stats = metricsMap.get(lpId)!;
          if (evt.type === 'LANDING_PAGE_VIEWED') {
            stats.views++;
          } else if (evt.type === 'LANDING_PAGE_SUBMITTED') {
            stats.submissions++;
          }
        }
      }

      for (const [, stats] of metricsMap.entries()) {
        stats.conversionRate =
          stats.views > 0
            ? Number(((stats.submissions / stats.views) * 100).toFixed(2))
            : 0;
      }
    }

    const dataWithMetrics = landingPages.map((lp) => ({
      ...lp,
      metrics: metricsMap.get(lp.id) || {
        views: 0,
        submissions: 0,
        conversionRate: 0,
      },
    }));

    return {
      data: dataWithMetrics,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(accountId: string, id: string) {
    const landingPage = await prisma.landingPage.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 5,
        },
      },
    });

    if (!landingPage) {
      throw new NotFoundException('Landing page not found.');
    }

    return landingPage;
  }

  async update(accountId: string, id: string, dto: UpdateLandingPageInput) {
    const landingPage = await prisma.landingPage.findFirst({
      where: {
        id,
        accountId,
        deletedAt: null,
      },
    });

    if (!landingPage) {
      throw new NotFoundException('Landing page not found.');
    }

    if (dto.slug && dto.slug !== landingPage.slug) {
      const existing = await prisma.landingPage.findFirst({
        where: {
          accountId,
          slug: dto.slug,
          deletedAt: null,
          NOT: { id },
        },
      });

      if (existing) {
        throw new ConflictException(
          'A landing page with this slug already exists in your account.',
        );
      }
    }

    const updated = await prisma.landingPage.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.slug ? { slug: dto.slug } : {}),
      },
    });

    // If branding or seo is provided, update the active draft version
    if (dto.seo || dto.branding) {
      const draftVersion = await prisma.landingPageVersion.findFirst({
        where: {
          landingPageId: id,
          status: 'DRAFT',
        },
        orderBy: { version: 'desc' },
      });

      if (draftVersion) {
        await prisma.landingPageVersion.update({
          where: { id: draftVersion.id },
          data: {
            ...(dto.seo
              ? { seo: dto.seo as unknown as Prisma.InputJsonValue }
              : {}),
            ...(dto.branding
              ? { branding: dto.branding as unknown as Prisma.InputJsonValue }
              : {}),
          },
        });
      }
    }

    return updated;
  }

  async updateBuilder(
    accountId: string,
    id: string,
    dto: UpdateLandingPageBuilderInput,
  ) {
    const landingPage = await prisma.landingPage.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!landingPage) {
      throw new NotFoundException('Landing page not found.');
    }

    // Always update the latest DRAFT version. If current version is PUBLISHED, create a new DRAFT version.
    let draftVersion = await prisma.landingPageVersion.findFirst({
      where: {
        landingPageId: id,
        status: 'DRAFT',
      },
      orderBy: { version: 'desc' },
    });

    if (!draftVersion) {
      const latestVersion = await prisma.landingPageVersion.findFirst({
        where: { landingPageId: id },
        orderBy: { version: 'desc' },
      });

      const newVersionNum = (latestVersion?.version || 0) + 1;

      draftVersion = await prisma.landingPageVersion.create({
        data: {
          landingPageId: id,
          version: newVersionNum,
          status: 'DRAFT',
          builder: dto.builderContent as unknown as Prisma.InputJsonValue,
          seo: latestVersion?.seo ?? Prisma.DbNull,
          branding: latestVersion?.branding ?? Prisma.DbNull,
        },
      });
    } else {
      draftVersion = await prisma.landingPageVersion.update({
        where: { id: draftVersion.id },
        data: {
          builder: dto.builderContent as unknown as Prisma.InputJsonValue,
        },
      });
    }

    return draftVersion;
  }

  async getBuilder(accountId: string, id: string) {
    const landingPage = await prisma.landingPage.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!landingPage) {
      throw new NotFoundException('Landing page not found.');
    }

    // Get the latest draft, or if none, the latest published
    let version = await prisma.landingPageVersion.findFirst({
      where: {
        landingPageId: id,
        status: 'DRAFT',
      },
      orderBy: { version: 'desc' },
    });

    if (!version) {
      version = await prisma.landingPageVersion.findFirst({
        where: {
          landingPageId: id,
          status: 'PUBLISHED',
        },
        orderBy: { version: 'desc' },
      });
    }

    return {
      ...landingPage,
      versions: version ? [version] : [],
    };
  }

  async publish(accountId: string, id: string) {
    const landingPage = await prisma.landingPage.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!landingPage) {
      throw new NotFoundException('Landing page not found.');
    }

    const draftVersion = await prisma.landingPageVersion.findFirst({
      where: {
        landingPageId: id,
        status: 'DRAFT',
      },
      orderBy: { version: 'desc' },
    });

    if (!draftVersion) {
      throw new BadRequestException('No draft version available to publish.');
    }

    await prisma.$transaction(async (tx) => {
      // Mark current published version as archived
      await tx.landingPageVersion.updateMany({
        where: {
          landingPageId: id,
          status: 'PUBLISHED',
        },
        data: { status: 'ARCHIVED' },
      });

      // Publish the draft
      await tx.landingPageVersion.update({
        where: { id: draftVersion.id },
        data: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
        },
      });

      // Update landing page status
      await tx.landingPage.update({
        where: { id },
        data: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
          currentVersion: draftVersion.version,
        },
      });
    });

    return { success: true, message: 'Landing page published successfully.' };
  }

  async archive(accountId: string, id: string) {
    const landingPage = await prisma.landingPage.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!landingPage) {
      throw new NotFoundException('Landing page not found.');
    }

    await prisma.landingPage.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });

    return { success: true, message: 'Landing page archived.' };
  }

  async duplicate(accountId: string, id: string) {
    const original = await prisma.landingPage.findFirst({
      where: { id, accountId, deletedAt: null },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 1,
        },
      },
    });

    if (!original) {
      throw new NotFoundException('Landing page not found.');
    }

    // Generate unique slug
    const baseSlug = `${original.slug}-copy`;
    let candidateSlug = baseSlug;
    let counter = 1;

    while (true) {
      const existing = await prisma.landingPage.findFirst({
        where: { accountId, slug: candidateSlug, deletedAt: null },
      });
      if (!existing) break;
      counter++;
      candidateSlug = `${baseSlug}-${counter}`;
    }

    const latestVersion = original.versions[0];

    const duplicated = await prisma.landingPage.create({
      data: {
        accountId,
        name: `Copy of ${original.name}`,
        description: original.description,
        slug: candidateSlug,
        status: 'DRAFT',
        currentVersion: 1,
      },
    });

    await prisma.landingPageVersion.create({
      data: {
        landingPageId: duplicated.id,
        version: 1,
        status: 'DRAFT',
        builder: latestVersion?.builder ?? Prisma.DbNull,
        seo: latestVersion?.seo ?? Prisma.DbNull,
        branding: latestVersion?.branding ?? Prisma.DbNull,
      },
    });

    return duplicated;
  }

  async remove(accountId: string, id: string) {
    const landingPage = await prisma.landingPage.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!landingPage) {
      throw new NotFoundException('Landing page not found.');
    }

    const softDeletedSlug = `${landingPage.slug}_deleted_${Date.now()}`;
    await prisma.landingPage.update({
      where: { id },
      data: {
        slug: softDeletedSlug,
        deletedAt: new Date(),
      },
    });

    return { message: 'Landing page deleted successfully.' };
  }
}
