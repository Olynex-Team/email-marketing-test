import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { TrackingEventType } from '@repo/database';
import {
  ProviderWebhookHandler,
  WebhookRequestContext,
  VerificationResult,
} from '../interfaces/provider-webhook-handler.interface';
import { NormalizedEvent } from '../dto/normalized-event.dto';

@Injectable()
export class PostmarkWebhookHandler implements ProviderWebhookHandler {
  readonly providerName = 'POSTMARK';
  private readonly logger = new Logger(PostmarkWebhookHandler.name);

  /**
   * Verify Postmark secret header if configured
   */
  verify(context: WebhookRequestContext): VerificationResult {
    const expectedSecret = process.env.POSTMARK_WEBHOOK_SECRET;
    const providedSecret =
      (context.headers['x-postmark-secret'] as string) ||
      (context.headers['x-postmark-token'] as string) ||
      (context.query?.token as string);

    if (expectedSecret) {
      if (!providedSecret) {
        return {
          isValid: false,
          reason: 'Missing Postmark webhook secret header.',
        };
      }

      // Timing-safe comparison to prevent timing attacks
      const expectedBuf = Buffer.from(expectedSecret);
      const providedBuf = Buffer.from(providedSecret);

      if (
        expectedBuf.length !== providedBuf.length ||
        !crypto.timingSafeEqual(expectedBuf, providedBuf)
      ) {
        return { isValid: false, reason: 'Invalid Postmark webhook secret.' };
      }
    } else if (process.env.NODE_ENV === 'production') {
      // Fail-closed: reject webhooks when no secret is configured in production
      this.logger.error(
        'POSTMARK_WEBHOOK_SECRET not configured — rejecting webhook in production.',
      );
      return {
        isValid: false,
        reason: 'Webhook secret not configured for production.',
      };
    }

    return { isValid: true };
  }

  /**
   * Normalize Postmark webhook payload into standard NormalizedEvent[]
   */
  normalize(context: WebhookRequestContext): NormalizedEvent[] {
    const payload = this.parseBody(context.body);
    if (!payload || typeof payload !== 'object') return [];

    const recordType = (payload.RecordType || '').toUpperCase();
    const providerMessageId =
      payload.MessageID || payload.MessageId || payload.Tag;
    const recipientEmail = payload.Recipient || payload.Email;
    const providerEventId = payload.ID
      ? String(payload.ID)
      : `${providerMessageId}_${recordType}_${Date.now()}`;
    const accountId = context.accountId;

    const normalizedEvents: NormalizedEvent[] = [];

    switch (recordType) {
      case 'DELIVERY': {
        const occurredAt = payload.DeliveredAt
          ? new Date(payload.DeliveredAt)
          : new Date();
        normalizedEvents.push({
          provider: this.providerName,
          providerEventId,
          providerMessageId,
          type: TrackingEventType.DELIVERED,
          recipientEmail,
          occurredAt,
          metadata: {
            details: payload.Details,
            tag: payload.Tag,
            serverID: payload.ServerID,
          },
          accountId,
        });
        break;
      }

      case 'BOUNCE': {
        const bounceType = payload.Type || '';
        const occurredAt = payload.BouncedAt
          ? new Date(payload.BouncedAt)
          : new Date();
        const typeCode = Number(payload.TypeCode) || 0;

        // TypeCode 1 = HardBounce, TypeCode 2 = Transient/SoftBounce
        let targetType: TrackingEventType = TrackingEventType.BOUNCED;
        if (typeCode === 1 || bounceType.toLowerCase().includes('hard')) {
          targetType = TrackingEventType.HARD_BOUNCE;
        } else if (
          typeCode === 2 ||
          bounceType.toLowerCase().includes('soft') ||
          bounceType.toLowerCase().includes('transient')
        ) {
          targetType = TrackingEventType.SOFT_BOUNCE;
        }

        normalizedEvents.push({
          provider: this.providerName,
          providerEventId,
          providerMessageId,
          type: targetType,
          recipientEmail,
          occurredAt,
          metadata: {
            type: bounceType,
            typeCode: payload.TypeCode,
            name: payload.Name,
            description: payload.Description,
            details: payload.Details,
            canActivate: payload.CanActivate,
          },
          accountId,
        });
        break;
      }

      case 'SPAMCOMPLAINT': {
        const occurredAt = payload.BouncedAt
          ? new Date(payload.BouncedAt)
          : new Date();
        normalizedEvents.push({
          provider: this.providerName,
          providerEventId,
          providerMessageId,
          type: TrackingEventType.COMPLAINED,
          recipientEmail,
          occurredAt,
          metadata: {
            type: payload.Type,
            description: payload.Description,
            details: payload.Details,
          },
          accountId,
        });
        break;
      }

      case 'SUBSCRIPTIONCHANGE': {
        const occurredAt = payload.ChangedAt
          ? new Date(payload.ChangedAt)
          : new Date();
        normalizedEvents.push({
          provider: this.providerName,
          providerEventId,
          providerMessageId,
          type: TrackingEventType.UNSUBSCRIBED,
          recipientEmail,
          occurredAt,
          metadata: {
            suppressSending: payload.SuppressSending,
            suppressionReason: payload.SuppressionReason,
            origin: payload.Origin,
          },
          accountId,
        });
        break;
      }

      case 'OPEN': {
        const occurredAt = payload.ReceivedAt
          ? new Date(payload.ReceivedAt)
          : new Date();
        normalizedEvents.push({
          provider: this.providerName,
          providerEventId,
          providerMessageId,
          type: TrackingEventType.OPENED,
          recipientEmail,
          occurredAt,
          metadata: {
            client: payload.Client,
            os: payload.OS,
            platform: payload.Platform,
            geo: payload.Geo,
          },
          accountId,
        });
        break;
      }

      case 'CLICK': {
        const occurredAt = payload.ReceivedAt
          ? new Date(payload.ReceivedAt)
          : new Date();
        normalizedEvents.push({
          provider: this.providerName,
          providerEventId,
          providerMessageId,
          type: TrackingEventType.CLICKED,
          recipientEmail,
          occurredAt,
          metadata: {
            originalLink: payload.OriginalLink,
            client: payload.Client,
            os: payload.OS,
            platform: payload.Platform,
            geo: payload.Geo,
          },
          accountId,
        });
        break;
      }

      default: {
        this.logger.debug(`Unhandled Postmark recordType: ${recordType}`);
        break;
      }
    }

    return normalizedEvents;
  }

  private parseBody(body: any): any {
    if (typeof body === 'string') {
      try {
        return JSON.parse(body);
      } catch {
        return null;
      }
    }
    return body;
  }
}
