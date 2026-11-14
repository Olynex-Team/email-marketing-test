import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { prisma } from '@repo/database';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { TRACKING_QUEUE_NAME, TrackingJobActions } from '@repo/queue';
import { FormsService } from '../forms/forms.service';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { submitFormSchema } from '@repo/validation';
import type { SubmitFormInput } from '@repo/validation';

@Controller('public/pages')
@UseGuards(ThrottlerGuard)
export class PublicLandingPagesController {
  constructor(
    @InjectQueue(TRACKING_QUEUE_NAME) private readonly trackingQueue: Queue,
    private readonly formsService: FormsService,
  ) {}

  @Get(':slug')
  async getPublicPage(@Param('slug') slug: string) {
    const landingPage = await prisma.landingPage.findFirst({
      where: {
        slug,
        status: 'PUBLISHED',
        deletedAt: null,
      },
    });

    if (!landingPage) {
      throw new NotFoundException('Landing page not found.');
    }

    const publishedVersion = await prisma.landingPageVersion.findFirst({
      where: {
        landingPageId: landingPage.id,
        status: 'PUBLISHED',
      },
      orderBy: { version: 'desc' },
    });

    if (!publishedVersion) {
      throw new NotFoundException('Published version not found.');
    }

    // Asynchronously queue anonymous LANDING_PAGE_VIEWED tracking event (non-blocking)
    this.trackingQueue
      .add(TrackingJobActions.PROCESS_EVENTS, {
        accountId: landingPage.accountId,
        events: [
          {
            type: 'LANDING_PAGE_VIEWED',
            source: 'LANDING_PAGE',
            occurredAt: new Date().toISOString(),
            metadata: {
              landingPageId: landingPage.id,
              slug: landingPage.slug,
              version: publishedVersion.version,
            },
          },
        ],
      })
      .catch(() => {
        // Non-blocking fire-and-forget
      });

    return {
      landingPage: {
        id: landingPage.id,
        name: landingPage.name,
        slug: landingPage.slug,
        publicId: landingPage.publicId,
      },
      version: publishedVersion,
    };
  }

  @Post(':slug/forms/:formId/submit')
  async submitEmbeddedForm(
    @Param('slug') slug: string,
    @Param('formId') formId: string,
    @Body(new ZodValidationPipe(submitFormSchema))
    submitFormDto: SubmitFormInput,
  ) {
    // 1. Verify the landing page exists and is published
    const landingPage = await prisma.landingPage.findFirst({
      where: {
        slug,
        status: 'PUBLISHED',
        deletedAt: null,
      },
    });

    if (!landingPage) {
      throw new NotFoundException('Landing page not found.');
    }

    const publishedVersion = await prisma.landingPageVersion.findFirst({
      where: {
        landingPageId: landingPage.id,
        status: 'PUBLISHED',
      },
      orderBy: { version: 'desc' },
    });

    if (!publishedVersion) {
      throw new NotFoundException('Published version not found.');
    }

    // 2. Verify the form is actually embedded in this landing page
    const builderData = publishedVersion.builder as any;
    const sections = builderData?.sections || [];
    const isFormEmbedded = sections.some(
      (section: any) =>
        section.type === 'form' &&
        (section.formId === formId || section.config?.formId === formId),
    );

    if (!isFormEmbedded) {
      throw new BadRequestException(
        'Form is not embedded in this landing page.',
      );
    }

    // 3. Process the form submission using the existing FormsService
    // Look up by internal id or publicId so builders referencing either work seamlessly.
    const form = await prisma.form.findFirst({
      where: {
        accountId: landingPage.accountId,
        deletedAt: null,
        OR: [{ id: formId }, { publicId: formId }],
      },
    });

    if (!form) {
      throw new NotFoundException('Form not found.');
    }

    // We call the existing submitPublicForm method
    const result = await this.formsService.submitPublicForm(
      form.publicId,
      submitFormDto,
    );

    // 4. Look up the contact that was just created/updated by the FormsService
    const contact = await prisma.contact.findFirst({
      where: {
        accountId: landingPage.accountId,
        email: submitFormDto.email.toLowerCase().trim(),
      },
    });

    if (contact) {
      // 5. Emit the LANDING_PAGE_SUBMITTED tracking event
      await this.trackingQueue.add(TrackingJobActions.PROCESS_EVENTS, {
        accountId: landingPage.accountId,
        events: [
          {
            contactId: contact.id,
            type: 'LANDING_PAGE_SUBMITTED',
            source: 'LANDING_PAGE',
            occurredAt: new Date().toISOString(),
            metadata: {
              landingPageId: landingPage.id,
              formId: form.id,
            },
          },
        ],
      });
    }

    return result;
  }
}
