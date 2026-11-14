import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import {
  prisma,
  ContactStatus,
  TrackingEventType,
  TrackingSource,
} from '@repo/database';
import { verifyUnsubscribeToken } from '@repo/email';

@Injectable()
export class UnsubscribeService {
  private readonly logger = new Logger(UnsubscribeService.name);

  async unsubscribe(token: string) {
    let payload: ReturnType<typeof verifyUnsubscribeToken>;
    try {
      payload = verifyUnsubscribeToken(token);
    } catch (error) {
      this.logger.warn(`Invalid unsubscribe token: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw new BadRequestException('Invalid or expired unsubscribe token');
    }

    const { accountId, contactId, campaignId } = payload;

    const contact = await prisma.contact.findUnique({
      where: { id: contactId, accountId },
    });

    if (!contact) {
      this.logger.warn(`Unsubscribe requested for missing contact: ${contactId}`);
      throw new BadRequestException('Contact not found');
    }

    const normalizedEmail = contact.email.toLowerCase().trim();

    // Attempt to update first to avoid Prisma upsert unique constraint requirement
    const existing = await prisma.suppressionRecord.findFirst({
      where: {
        accountId,
        email: normalizedEmail,
      }
    });

    if (existing) {
      await prisma.suppressionRecord.update({
        where: { id: existing.id },
        data: {
          reason: 'UNSUBSCRIBED',
          source: 'API',
          active: true,
          contactId,
        }
      });
    } else {
      await prisma.suppressionRecord.create({
        data: {
          accountId,
          email: normalizedEmail,
          reason: 'UNSUBSCRIBED',
          source: 'API',
          active: true,
          contactId,
        }
      });
    }

    if (typeof (prisma.contact as any).update === 'function') {
      await prisma.contact.update({
        where: { id: contactId },
        data: { status: ContactStatus.UNSUBSCRIBED },
      });
    }

    if (typeof (prisma as any).trackingEvent?.create === 'function') {
      await prisma.trackingEvent.create({
        data: {
          accountId,
          contactId,
          campaignId: campaignId || null,
          type: TrackingEventType.UNSUBSCRIBED,
          source: TrackingSource.SYSTEM,
          metadata: { via: 'unsubscribe_token' },
          occurredAt: new Date(),
        },
      });
    }

    this.logger.log(`Successfully unsubscribed ${normalizedEmail} for account ${accountId}`);
    return { success: true };
  }
}
