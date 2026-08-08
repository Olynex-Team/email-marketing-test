import { Test, TestingModule } from '@nestjs/testing';
import { PublicLandingPagesController } from './public-landing-pages.controller';
import { FormsService } from '../forms/forms.service';
import { prisma } from '@repo/database';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { Queue } from 'bullmq';
import { TRACKING_QUEUE_NAME, TrackingJobActions } from '@repo/queue';

import { ThrottlerGuard } from '@nestjs/throttler';

jest.mock('@repo/database', () => ({
  prisma: {
    landingPage: {
      findFirst: jest.fn(),
    },
    landingPageVersion: {
      findFirst: jest.fn(),
    },
    form: {
      findFirst: jest.fn(),
    },
    contact: {
      findFirst: jest.fn(),
    },
  },
}));

describe('PublicLandingPagesController', () => {
  let controller: PublicLandingPagesController;
  let mockTrackingQueue: Partial<Queue>;
  let mockFormsService: Partial<FormsService>;

  beforeEach(async () => {
    mockTrackingQueue = {
      add: jest.fn().mockResolvedValue({ id: 'job-1' }),
    };

    mockFormsService = {
      submitPublicForm: jest.fn().mockResolvedValue({
        success: true,
        message: 'Form submitted',
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PublicLandingPagesController],
      providers: [
        {
          provide: `BullQueue_${TRACKING_QUEUE_NAME}`,
          useValue: mockTrackingQueue,
        },
        {
          provide: FormsService,
          useValue: mockFormsService,
        },
      ],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<PublicLandingPagesController>(
      PublicLandingPagesController,
    );
    jest.clearAllMocks();
  });

  describe('getPublicPage', () => {
    it('should return published page and enqueue anonymous LANDING_PAGE_VIEWED', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue({
        id: 'lp-1',
        accountId: 'acc-1',
        name: 'Public Page',
        slug: 'public-page',
        publicId: 'pub_123',
        status: 'PUBLISHED',
      });

      (prisma.landingPageVersion.findFirst as jest.Mock).mockResolvedValue({
        id: 'v-1',
        landingPageId: 'lp-1',
        version: 1,
        status: 'PUBLISHED',
        builder: { sections: [] },
      });

      const result = await controller.getPublicPage('public-page');

      expect(result.landingPage.slug).toBe('public-page');
      expect(result.version.version).toBe(1);

      expect(mockTrackingQueue.add).toHaveBeenCalledWith(
        TrackingJobActions.PROCESS_EVENTS,
        expect.objectContaining({
          accountId: 'acc-1',
          events: [
            expect.objectContaining({
              type: 'LANDING_PAGE_VIEWED',
              source: 'LANDING_PAGE',
              metadata: {
                landingPageId: 'lp-1',
                slug: 'public-page',
                version: 1,
              },
            }),
          ],
        }),
      );
    });

    it('should throw NotFoundException if landing page is not found or not published', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(controller.getPublicPage('missing-slug')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('submitEmbeddedForm', () => {
    it('should process embedded form submission and enqueue LANDING_PAGE_SUBMITTED', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue({
        id: 'lp-1',
        accountId: 'acc-1',
        slug: 'promo',
        status: 'PUBLISHED',
      });

      (prisma.landingPageVersion.findFirst as jest.Mock).mockResolvedValue({
        id: 'v-1',
        landingPageId: 'lp-1',
        status: 'PUBLISHED',
        builder: {
          sections: [{ type: 'form', formId: 'form-123' }],
        },
      });

      (prisma.form.findFirst as jest.Mock).mockResolvedValue({
        id: 'form-123',
        publicId: 'pub_form_123',
        accountId: 'acc-1',
      });

      (prisma.contact.findFirst as jest.Mock).mockResolvedValue({
        id: 'contact-456',
        email: 'user@example.com',
        accountId: 'acc-1',
      });

      const result = await controller.submitEmbeddedForm('promo', 'form-123', {
        email: 'user@example.com',
        firstName: 'Alice',
      });

      expect(mockFormsService.submitPublicForm).toHaveBeenCalledWith(
        'pub_form_123',
        { email: 'user@example.com', firstName: 'Alice' },
      );

      expect(mockTrackingQueue.add).toHaveBeenCalledWith(
        TrackingJobActions.PROCESS_EVENTS,
        expect.objectContaining({
          accountId: 'acc-1',
          events: [
            expect.objectContaining({
              contactId: 'contact-456',
              type: 'LANDING_PAGE_SUBMITTED',
              source: 'LANDING_PAGE',
              metadata: {
                landingPageId: 'lp-1',
                formId: 'form-123',
              },
            }),
          ],
        }),
      );

      expect(result.success).toBe(true);
    });

    it('should throw BadRequestException if form is not embedded in the page', async () => {
      (prisma.landingPage.findFirst as jest.Mock).mockResolvedValue({
        id: 'lp-1',
        accountId: 'acc-1',
        slug: 'promo',
        status: 'PUBLISHED',
      });

      (prisma.landingPageVersion.findFirst as jest.Mock).mockResolvedValue({
        id: 'v-1',
        status: 'PUBLISHED',
        builder: {
          sections: [{ type: 'form', formId: 'different-form' }],
        },
      });

      await expect(
        controller.submitEmbeddedForm('promo', 'unrelated-form', {
          email: 'user@example.com',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
