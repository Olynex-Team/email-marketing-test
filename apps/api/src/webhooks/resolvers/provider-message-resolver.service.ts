import { Injectable, Logger } from '@nestjs/common';
import { prisma, TrackingEventType, resolveTenantId } from '@repo/database';
import { NormalizedEvent } from '../dto/normalized-event.dto';

export interface ResolvedEventContext {
  accountId: string;
  contactId: string;
  campaignId?: string | null;
  campaignRecipientId?: string | null;
  senderIdentityId?: string | null;
  providerId?: string | null;
  type: TrackingEventType;
  source: 'WEBHOOK';
  providerMessageId?: string | null;
  metadata?: Record<string, any>;
  occurredAt: Date;
  isDuplicate: boolean;
  resolved: boolean;
}

@Injectable()
export class ProviderMessageResolver {
  private readonly logger = new Logger(ProviderMessageResolver.name);

  /**
   * Resolves platform entities (Account, Campaign, Recipient, Contact, Sender, Provider)
   * and checks for duplicate/replay events.
   */
  async resolve(event: NormalizedEvent): Promise<ResolvedEventContext | null> {
    let accountId = event.accountId;
    let campaignId: string | null = null;
    let campaignRecipientId: string | null = null;
    let contactId: string | null = null;
    let senderIdentityId: string | null = null;
    let providerId: string | null = null;

    // 1. Primary Resolution: Lookup by providerMessageId
    if (event.providerMessageId) {
      const priorEvent = await prisma.trackingEvent.findFirst({
        where: { providerMessageId: event.providerMessageId },
        select: {
          accountId: true,
          campaignId: true,
          campaignRecipientId: true,
          contactId: true,
          senderIdentityId: true,
          providerId: true,
        },
      });

      if (priorEvent) {
        accountId = priorEvent.accountId;
        campaignId = priorEvent.campaignId;
        campaignRecipientId = priorEvent.campaignRecipientId;
        contactId = priorEvent.contactId;
        senderIdentityId = priorEvent.senderIdentityId;
        providerId = priorEvent.providerId;
      }
    }

    // 1.5 Tenant Normalization
    if (accountId) {
      try {
        const canonicalAccountId = await resolveTenantId(prisma, accountId);
        if (canonicalAccountId !== accountId) {
          this.logger.warn({
            msg: "Legacy tenant resolved in ProviderMessageResolver",
            legacyId: accountId,
            canonicalWorkspaceId: canonicalAccountId
          });
        }
        accountId = canonicalAccountId;
      } catch (err: any) {
        this.logger.error(`Failed to resolve tenant for inbound webhook: ${accountId}. ${err.message}`);
        return null; // Route to DLQ if tenant cannot be resolved safely
      }
    }

    // 2. Secondary Resolution: Recipient Email Fallback
    if (!contactId && event.recipientEmail) {
      const contact = await prisma.contact.findFirst({
        where: {
          email: event.recipientEmail,
          ...(accountId ? { accountId } : {}),
        },
        select: { id: true, accountId: true },
      });

      if (contact) {
        contactId = contact.id;
        if (!accountId) {
          accountId = contact.accountId;
        }
      }
    }

    // If no tenant account or contact could be resolved, mark unresolved
    if (!accountId || !contactId) {
      this.logger.warn(
        `Unable to resolve account or contact for provider event: messageId=${event.providerMessageId}, email=${event.recipientEmail}`,
      );
      return null;
    }

    // 3. Database Idempotency / Duplicate Check
    const existingDuplicate = await prisma.trackingEvent.findFirst({
      where: {
        accountId,
        type: event.type,
        ...(event.providerMessageId
          ? { providerMessageId: event.providerMessageId }
          : {}),
        contactId,
        ...(campaignId ? { campaignId } : {}),
      },
      select: { id: true },
    });

    if (existingDuplicate) {
      this.logger.debug(
        `Duplicate tracking event detected in DB: type=${event.type}, messageId=${event.providerMessageId}, contact=${contactId}`,
      );
      return {
        accountId,
        contactId,
        campaignId,
        campaignRecipientId,
        senderIdentityId,
        providerId,
        type: event.type,
        source: 'WEBHOOK',
        providerMessageId: event.providerMessageId || null,
        metadata: event.metadata,
        occurredAt: event.occurredAt,
        isDuplicate: true,
        resolved: true,
      };
    }

    return {
      accountId,
      contactId,
      campaignId,
      campaignRecipientId,
      senderIdentityId,
      providerId,
      type: event.type,
      source: 'WEBHOOK',
      providerMessageId: event.providerMessageId || null,
      metadata: event.metadata,
      occurredAt: event.occurredAt,
      isDuplicate: false,
      resolved: true,
    };
  }
}
