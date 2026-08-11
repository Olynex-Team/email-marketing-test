import { Test, TestingModule } from '@nestjs/testing';
import { LandingPagesService } from './landing-pages.service';
import { prisma } from '@repo/database';
import {
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

jest.mock('@repo/database', () => ({
  prisma: {
    landingPage: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    landingPageVersion: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    trackingEvent: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn((cb) => cb(prisma)),
  },
  Prisma: {
    DbNull: null,
  },
}));

describe('LandingPagesService', () => {
  let service: LandingPagesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LandingPagesService],
    }).compile();

    service = module.get<LandingPagesService>(LandingPagesService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a landing page and initial draft version', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.landingPage.create as jest.Mock).mockResolvedValue({
        id: 'lp-1',
        accountId: 'acc-1',
        name: 'Spring Launch',
        slug: 'spring-launch',
        status: 'DRAFT',
        currentVersion: 1,
      });

      const result = await service.create('acc-1', {
        name: 'Spring Launch',
        slug: 'spring-launch',
        description: 'Launch page',
      });

      expect(prisma.landingPage.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          accountId: 'acc-1',
          name: 'Spring Launch',
          slug: 'spring-launch',
          status: 'DRAFT',
          currentVersion: 1,
        }),
      });
      expect(prisma.landingPageVersion.create).toHaveBeenCalledWith({
        data: {
          landingPageId: 'lp-1',
          version: 1,
          status: 'DRAFT',
        },
      });
      expect(result.id).toBe('lp-1');
    });

    it('should throw ConflictException if slug already exists in account', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue({
        id: 'existing-lp',
      });

      await expect(
        service.create('acc-1', {
          name: 'Duplicate Slug',
          slug: 'existing-slug',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return landing pages with aggregated metrics from tracking events', async () => {
      (prisma.landingPage.count as jest.Mock).mockResolvedValue(1);
      (prisma.landingPage.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'lp-1',
          accountId: 'acc-1',
          name: 'Demo Page',
          slug: 'demo-page',
          status: 'PUBLISHED',
        },
      ]);
      (prisma.trackingEvent.findMany as jest.Mock).mockResolvedValue([
        { type: 'LANDING_PAGE_VIEWED', metadata: { landingPageId: 'lp-1' } },
        { type: 'LANDING_PAGE_VIEWED', metadata: { landingPageId: 'lp-1' } },
        { type: 'LANDING_PAGE_SUBMITTED', metadata: { landingPageId: 'lp-1' } },
      ]);

      const result = await service.findAll('acc-1', { page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.data[0]!.metrics).toEqual({
        views: 2,
        submissions: 1,
        conversionRate: 50,
      });
      expect(result.meta.total).toBe(1);
    });
  });

  describe('findOne', () => {
    it('should return landing page with versions', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue({
        id: 'lp-1',
        accountId: 'acc-1',
        name: 'Page 1',
        versions: [{ id: 'v-1', version: 1 }],
      });

      const result = await service.findOne('acc-1', 'lp-1');
      expect(result.id).toBe('lp-1');
      expect(result.versions).toHaveLength(1);
    });

    it('should throw NotFoundException if landing page not found', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(service.findOne('acc-1', 'lp-unknown')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('duplicate', () => {
    it('should create a duplicate copy with unique slug and new draft version', async () => {
      (prisma.landingPage.findFirst as jest.Mock)
        .mockResolvedValueOnce({
          id: 'lp-1',
          accountId: 'acc-1',
          name: 'Original Page',
          slug: 'original-page',
          description: 'Original description',
          versions: [
            {
              id: 'v-1',
              version: 1,
              builder: { sections: [{ type: 'hero', title: 'Hello' }] },
              seo: { title: 'SEO Title' },
              branding: { primaryColor: '#000000' },
            },
          ],
        })
        .mockResolvedValueOnce(null); // slug availability check

      (prisma.landingPage.create as jest.Mock).mockResolvedValue({
        id: 'lp-duplicate',
        accountId: 'acc-1',
        name: 'Copy of Original Page',
        slug: 'original-page-copy',
        status: 'DRAFT',
      });

      const result = await service.duplicate('acc-1', 'lp-1');

      expect(prisma.landingPage.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          accountId: 'acc-1',
          name: 'Copy of Original Page',
          slug: 'original-page-copy',
          status: 'DRAFT',
          currentVersion: 1,
        }),
      });

      expect(prisma.landingPageVersion.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          landingPageId: 'lp-duplicate',
          version: 1,
          status: 'DRAFT',
          builder: { sections: [{ type: 'hero', title: 'Hello' }] },
        }),
      });

      expect(result.id).toBe('lp-duplicate');
    });
  });

  describe('publish', () => {
    it('should publish active draft version and archive previously published versions', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue({
        id: 'lp-1',
        accountId: 'acc-1',
        status: 'DRAFT',
      });

      (prisma.landingPageVersion.findFirst as jest.Mock).mockResolvedValue({
        id: 'v-2',
        version: 2,
        status: 'DRAFT',
      });

      const result = await service.publish('acc-1', 'lp-1');

      expect(prisma.landingPageVersion.updateMany).toHaveBeenCalledWith({
        where: { landingPageId: 'lp-1', status: 'PUBLISHED' },
        data: { status: 'ARCHIVED' },
      });
      expect(prisma.landingPageVersion.update).toHaveBeenCalledWith({
        where: { id: 'v-2' },
        data: expect.objectContaining({ status: 'PUBLISHED' }),
      });
      expect(prisma.landingPage.update).toHaveBeenCalledWith({
        where: { id: 'lp-1' },
        data: expect.objectContaining({
          status: 'PUBLISHED',
          currentVersion: 2,
        }),
      });
      expect(result.success).toBe(true);
    });

    it('should throw BadRequestException if no draft version is available', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue({
        id: 'lp-1',
        accountId: 'acc-1',
      });
      (prisma.landingPageVersion.findFirst as jest.Mock).mockResolvedValue(
        null,
      );

      await expect(service.publish('acc-1', 'lp-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('archive and remove', () => {
    it('should archive landing page', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue({
        id: 'lp-1',
        accountId: 'acc-1',
      });

      const result = await service.archive('acc-1', 'lp-1');

      expect(prisma.landingPage.update).toHaveBeenCalledWith({
        where: { id: 'lp-1' },
        data: { status: 'ARCHIVED' },
      });
      expect(result.success).toBe(true);
    });

    it('should soft delete landing page and free up slug', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue({
        id: 'lp-1',
        slug: 'my-slug',
        accountId: 'acc-1',
      });

      const result = await service.remove('acc-1', 'lp-1');

      expect(prisma.landingPage.update).toHaveBeenCalledWith({
        where: { id: 'lp-1' },
        data: expect.objectContaining({
          deletedAt: expect.any(Date),
          slug: expect.stringMatching(/^my-slug_deleted_/),
        }),
      });
      expect(result.message).toContain('deleted successfully');
    });
  });
});
