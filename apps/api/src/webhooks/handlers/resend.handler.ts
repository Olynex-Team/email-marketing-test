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
export class ResendWebhookHandler implements ProviderWebhookHandler {
  readonly providerName = 'RESEND';
  private readonly logger = new Logger(ResendWebhookHandler.name);

  /**
   * Verify Resend (Svix) HMAC signature and timestamp
   */
  verify(context: WebhookRequestContext): VerificationResult {
    const expectedSecret = process.env.RESEND_WEBHOOK_SECRET;
    const svixId =
      (context.headers['svix-id'] as string) ||
      (context.headers['resend-id'] as string);
    const svixTimestamp =
      (context.headers['svix-timestamp'] as string) ||
      (context.headers['resend-timestamp'] as string);
    const svixSignature =
      (context.headers['svix-signature'] as string) ||
      (context.headers['resend-signature'] as string);

    // If a webhook secret is configured, enforce strict verification
    if (expectedSecret) {
      if (!svixId || !svixTimestamp || !svixSignature) {
        return {
          isValid: false,
          reason:
            'Missing required svix signature headers (svix-id, svix-timestamp, svix-signature).',
        };
      }

      // Check timestamp freshness (tolerance: 5 minutes / 300 seconds)
      const timestampSec = parseInt(svixTimestamp, 10);
      const nowSec = Math.floor(Date.now() / 1000);
      if (isNaN(timestampSec) || Math.abs(nowSec - timestampSec) > 300) {
        return {
          isValid: false,
          reason:
            'Webhook timestamp expired or out of tolerance window (replay protection).',
        };
      }

      // Verify HMAC-SHA256 signature
      const rawPayload =
        typeof context.rawBody === 'string'
          ? context.rawBody
          : Buffer.isBuffer(context.rawBody)
            ? context.rawBody.toString('utf8')
            : JSON.stringify(context.body);

      const secretKey = expectedSecret.startsWith('whsec_')
        ? Buffer.from(expectedSecret.substring(6), 'base64')
        : Buffer.from(expectedSecret, 'utf8');

      const signedPayload = `${svixId}.${svixTimestamp}.${rawPayload}`;
      const expectedSig = crypto
        .createHmac('sha256', secretKey)
        .update(signedPayload)
        .digest('base64');

      // The header can contain multiple signatures separated by space, e.g. "v1,g0hM9L... v1,..."
      const signatures = svixSignature
        .split(' ')
        .map((sig) => {
          const parts = sig.split(',');
          return parts.length > 1 ? parts[1] : parts[0];
        })
        .filter((s): s is string => typeof s === 'string' && s.length > 0);

      const matched = signatures.some((sig) => {
        try {
          const sigBuf = Buffer.from(sig, 'base64');
          const expBuf = Buffer.from(expectedSig, 'base64');
          return (
            sigBuf.length === expBuf.length &&
            crypto.timingSafeEqual(sigBuf, expBuf)
          );
        } catch {
          return false;
        }
      });

      if (!matched) {
        return {
          isValid: false,
          reason: 'Invalid svix signature for Resend webhook payload.',
        };
      }
    } else if (process.env.NODE_ENV === 'production') {
      // Fail-closed: reject webhooks when no secret is configured in production
      this.logger.error(
        'RESEND_WEBHOOK_SECRET not configured — rejecting webhook in production.',
      );
      return {
        isValid: false,
        reason: 'Webhook secret not configured for production.',
      };
    }

    return { isValid: true };
  }

  /**
   * Normalize Resend webhook payload into standard NormalizedEvent[]
   */
  normalize(context: WebhookRequestContext): NormalizedEvent[] {
    const payload = this.parseBody(context.body);
    if (!payload || typeof payload !== 'object') return [];

    const eventType = (payload.type || '').toLowerCase();
    const data = payload.data || {};
    const providerMessageId = data.email_id || data.id || payload.id;
    const providerEventId =
      (context.headers['svix-id'] as string) ||
      `${providerMessageId}_${eventType}_${Date.now()}`;
    const accountId = context.accountId;
    const recipients: string[] = Array.isArray(data.to)
      ? data.to
      : data.to
        ? [data.to]
        : [];
    const occurredAt =
      data.created_at || payload.created_at
        ? new Date(data.created_at || payload.created_at)
        : new Date();

    const normalizedEvents: NormalizedEvent[] = [];

    switch (eventType) {
      case 'email.delivered': {
        for (const recipient of recipients.length ? recipients : [undefined]) {
          normalizedEvents.push({
            provider: this.providerName,
            providerEventId,
            providerMessageId,
            type: TrackingEventType.DELIVERED,
            recipientEmail: recipient,
            occurredAt,
            metadata: {
              subject: data.subject,
              from: data.from,
            },
            accountId,
          });
        }
        break;
      }

      case 'email.bounced': {
        const bounceType = (data.bounce_type || '').toLowerCase();
        let targetType: TrackingEventType = TrackingEventType.BOUNCED;
        if (bounceType.includes('permanent') || bounceType.includes('hard')) {
          targetType = TrackingEventType.HARD_BOUNCE;
        } else if (
          bounceType.includes('transient') ||
          bounceType.includes('soft')
        ) {
          targetType = TrackingEventType.SOFT_BOUNCE;
        }

        for (const recipient of recipients.length ? recipients : [undefined]) {
          normalizedEvents.push({
            provider: this.providerName,
            providerEventId,
            providerMessageId,
            type: targetType,
            recipientEmail: recipient,
            occurredAt,
            metadata: {
              bounceType: data.bounce_type,
              reason: data.reason || data.description,
              statusCode: data.status_code,
            },
            accountId,
          });
        }
        break;
      }

      case 'email.complained': {
        for (const recipient of recipients.length ? recipients : [undefined]) {
          normalizedEvents.push({
            provider: this.providerName,
            providerEventId,
            providerMessageId,
            type: TrackingEventType.COMPLAINED,
            recipientEmail: recipient,
            occurredAt,
            metadata: {
              complaintType: data.complaint_type,
            },
            accountId,
          });
        }
        break;
      }

      case 'email.delivery_delayed': {
        for (const recipient of recipients.length ? recipients : [undefined]) {
          normalizedEvents.push({
            provider: this.providerName,
            providerEventId,
            providerMessageId,
            type: TrackingEventType.DEFERRED,
            recipientEmail: recipient,
            occurredAt,
            metadata: {
              reason: data.reason,
            },
            accountId,
          });
        }
        break;
      }

      case 'email.opened': {
        for (const recipient of recipients.length ? recipients : [undefined]) {
          normalizedEvents.push({
            provider: this.providerName,
            providerEventId,
            providerMessageId,
            type: TrackingEventType.OPENED,
            recipientEmail: recipient,
            occurredAt,
            metadata: {
              ipAddress: data.ip_address,
              userAgent: data.user_agent,
            },
            accountId,
          });
        }
        break;
      }

      case 'email.clicked': {
        for (const recipient of recipients.length ? recipients : [undefined]) {
          normalizedEvents.push({
            provider: this.providerName,
            providerEventId,
            providerMessageId,
            type: TrackingEventType.CLICKED,
            recipientEmail: recipient,
            occurredAt,
            metadata: {
              ipAddress: data.ip_address,
              userAgent: data.user_agent,
              link: data.click?.link,
            },
            accountId,
          });
        }
        break;
      }

      default: {
        this.logger.debug(`Unhandled Resend event type: ${eventType}`);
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
