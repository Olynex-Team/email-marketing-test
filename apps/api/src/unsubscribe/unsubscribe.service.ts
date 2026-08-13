import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { prisma } from '@repo/database';
import { verifyUnsubscribeToken } from '@repo/email';

@Injectable()
export class UnsubscribeService {
  private readonly logger = new Logger(UnsubscribeService.name);

  async unsubscribe(token: string) {
    let payload;
    try {
      payload = verifyUnsubscribeToken(token);
    } catch (error) {
      this.logger.warn(`Invalid unsubscribe token: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw new BadRequestException('Invalid or expired unsubscribe token');
    }

    const { accountId, contactId } = payload;

    const contact = await prisma.contact.findUnique({
      where: { id: contactId, accountId },
    });

    if (!contact) {
      this.logger.warn(`Unsubscribe requested for missing contact: ${contactId}`);
      throw new BadRequestException('Contact not found');
    }

    // Attempt to update first to avoid Prisma upsert unique constraint requirement
    const existing = await prisma.suppressionRecord.findFirst({
      where: {
        accountId,
        email: contact.email,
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
          email: contact.email,
          reason: 'UNSUBSCRIBED',
          source: 'API',
          active: true,
          contactId,
        }
      });
    }

    this.logger.log(`Successfully unsubscribed ${contact.email} for account ${accountId}`);
    return { success: true };
  }
}
