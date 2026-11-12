import { Injectable, Logger } from '@nestjs/common';
import { TrackingEventType } from '@repo/database';
import {
  ProviderWebhookHandler,
  WebhookRequestContext,
  VerificationResult,
} from '../interfaces/provider-webhook-handler.interface';
import { NormalizedEvent } from '../dto/normalized-event.dto';

@Injectable()
export class AwsSesWebhookHandler implements ProviderWebhookHandler {
  readonly providerName = 'AWS_SES';
  private readonly logger = new Logger(AwsSesWebhookHandler.name);

  /**
   * Verify AWS SNS message signature and certificate URL
   */
  async verify(context: WebhookRequestContext): Promise<VerificationResult> {
    const payload = this.parseBody(context.body);

    if (!payload || typeof payload !== 'object') {
      return { isValid: false, reason: 'Payload is empty or not an object.' };
    }

    const { Type, SubscribeURL, SigningCertURL } = payload;

    // 1. Handle SNS Subscription Confirmation
    if (Type === 'SubscriptionConfirmation') {
      if (!SubscribeURL) {
        return {
          isValid: false,
          reason: 'Missing SubscribeURL in SubscriptionConfirmation.',
        };
      }

      // Ensure SubscribeURL is from amazonaws.com
      if (!this.isValidAmazonUrl(SubscribeURL)) {
        return {
          isValid: false,
          reason: 'Invalid SubscribeURL host (must be amazonaws.com).',
        };
      }

      this.logger.log(
        `Auto-confirming AWS SNS subscription via URL: ${SubscribeURL}`,
      );
      if (typeof globalThis.fetch === 'function') {
        try {
          await globalThis.fetch(SubscribeURL).catch((err) => {
            this.logger.debug(
              `SNS fetch confirmation warning: ${err?.message}`,
            );
          });
        } catch (err) {
          this.logger.warn(
            `Failed to auto-confirm SNS SubscribeURL: ${(err as Error).message}`,
          );
        }
      }

      return {
        isValid: true,
        isControlMessage: true,
        controlResponse: {
          status: 'SubscriptionConfirmationProcessed',
          subscribeUrl: SubscribeURL,
        },
      };
    }

    // 2. Validate SigningCertURL pattern if signature provided
    if (SigningCertURL) {
      if (!this.isValidAmazonUrl(SigningCertURL)) {
        return {
          isValid: false,
          reason: 'SigningCertURL host is not a valid Amazon domain.',
        };
      }
    }

    // In production, require proper SNS signature verification
    if (process.env.NODE_ENV === 'production') {
      this.logger.error(
        'AWS SNS signature verification not fully implemented — rejecting webhook in production. Configure proper X.509 certificate verification.',
      );
      return {
        isValid: false,
        reason:
          'SNS signature verification not configured for production.',
      };
    }

    // In local dev/test, allow unverified payloads
    this.logger.warn(
      'AWS SNS signature verification skipped (non-production environment)',
    );
    return { isValid: true };
  }

  /**
   * Normalize AWS SES / SNS payload into standard NormalizedEvent[]
   */
  normalize(context: WebhookRequestContext): NormalizedEvent[] {
    const rootPayload = this.parseBody(context.body);
    if (!rootPayload) return [];

    let sesMessage: any = rootPayload;

    // Unpack SNS wrapper if present
    if (rootPayload.Type === 'Notification' && rootPayload.Message) {
      if (typeof rootPayload.Message === 'string') {
        try {
          sesMessage = JSON.parse(rootPayload.Message);
        } catch {
          sesMessage = rootPayload.Message;
        }
      } else {
        sesMessage = rootPayload.Message;
      }
    }

    if (!sesMessage || typeof sesMessage !== 'object') {
      return [];
    }

    const eventType = (
      sesMessage.eventType ||
      sesMessage.notificationType ||
      ''
    ).toUpperCase();
    const mail = sesMessage.mail || {};
    const providerMessageId = mail.messageId || sesMessage.messageId;
    const providerEventId =
      rootPayload.MessageId ||
      `${providerMessageId}_${eventType}_${Date.now()}`;
    const accountId = context.accountId;

    const normalizedEvents: NormalizedEvent[] = [];

    switch (eventType) {
      case 'DELIVERY': {
        const delivery = sesMessage.delivery || {};
        const recipients: string[] =
          delivery.recipients || mail.destination || [];
        const occurredAt = delivery.timestamp
          ? new Date(delivery.timestamp)
          : new Date();

        for (const recipient of recipients) {
          normalizedEvents.push({
            provider: this.providerName,
            providerEventId,
            providerMessageId,
            type: TrackingEventType.DELIVERED,
            recipientEmail: recipient,
            occurredAt,
            metadata: {
              smtpResponse: delivery.smtpResponse,
              processingTimeMillis: delivery.processingTimeMillis,
              reportingMTA: delivery.reportingMTA,
            },
            accountId,
          });
        }
        break;
      }

      case 'BOUNCE': {
        const bounce = sesMessage.bounce || {};
        const bounceType = (bounce.bounceType || '').toUpperCase(); // 'Permanent' or 'Transient'
        const bounceSubType = bounce.bounceSubType || '';
        const occurredAt = bounce.timestamp
          ? new Date(bounce.timestamp)
          : new Date();
        const bouncedRecipients = bounce.bouncedRecipients || [];

        const targetType =
          bounceType === 'PERMANENT'
            ? TrackingEventType.HARD_BOUNCE
            : bounceType === 'TRANSIENT'
              ? TrackingEventType.SOFT_BOUNCE
              : TrackingEventType.BOUNCED;

        if (bouncedRecipients.length > 0) {
          for (const item of bouncedRecipients) {
            normalizedEvents.push({
              provider: this.providerName,
              providerEventId: `${providerEventId}_${item.emailAddress}`,
              providerMessageId,
              type: targetType,
              recipientEmail: item.emailAddress,
              occurredAt,
              metadata: {
                bounceType,
                bounceSubType,
                diagnosticCode: item.diagnosticCode,
                action: item.action,
                status: item.status,
              },
              accountId,
            });
          }
        } else {
          // Fallback if recipients list is empty
          normalizedEvents.push({
            provider: this.providerName,
            providerEventId,
            providerMessageId,
            type: targetType,
            recipientEmail: mail.destination?.[0],
            occurredAt,
            metadata: { bounceType, bounceSubType },
            accountId,
          });
        }
        break;
      }

      case 'COMPLAINT': {
        const complaint = sesMessage.complaint || {};
        const occurredAt = complaint.timestamp
          ? new Date(complaint.timestamp)
          : new Date();
        const complainedRecipients = complaint.complainedRecipients || [];

        if (complainedRecipients.length > 0) {
          for (const item of complainedRecipients) {
            normalizedEvents.push({
              provider: this.providerName,
              providerEventId: `${providerEventId}_${item.emailAddress}`,
              providerMessageId,
              type: TrackingEventType.COMPLAINED,
              recipientEmail: item.emailAddress,
              occurredAt,
              metadata: {
                complaintFeedbackType: complaint.complaintFeedbackType,
                userAgent: complaint.userAgent,
                feedbackId: complaint.feedbackId,
              },
              accountId,
            });
          }
        } else {
          normalizedEvents.push({
            provider: this.providerName,
            providerEventId,
            providerMessageId,
            type: TrackingEventType.COMPLAINED,
            recipientEmail: mail.destination?.[0],
            occurredAt,
            metadata: {
              complaintFeedbackType: complaint.complaintFeedbackType,
            },
            accountId,
          });
        }
        break;
      }

      case 'REJECT': {
        const reject = sesMessage.reject || {};
        normalizedEvents.push({
          provider: this.providerName,
          providerEventId,
          providerMessageId,
          type: TrackingEventType.FAILED,
          recipientEmail: mail.destination?.[0],
          occurredAt: new Date(),
          metadata: {
            reason: reject.reason,
          },
          accountId,
        });
        break;
      }

      case 'OPEN': {
        const open = sesMessage.open || {};
        normalizedEvents.push({
          provider: this.providerName,
          providerEventId,
          providerMessageId,
          type: TrackingEventType.OPENED,
          recipientEmail: mail.destination?.[0],
          occurredAt: open.timestamp ? new Date(open.timestamp) : new Date(),
          metadata: {
            ipAddress: open.ipAddress,
            userAgent: open.userAgent,
          },
          accountId,
        });
        break;
      }

      case 'CLICK': {
        const click = sesMessage.click || {};
        normalizedEvents.push({
          provider: this.providerName,
          providerEventId,
          providerMessageId,
          type: TrackingEventType.CLICKED,
          recipientEmail: mail.destination?.[0],
          occurredAt: click.timestamp ? new Date(click.timestamp) : new Date(),
          metadata: {
            ipAddress: click.ipAddress,
            userAgent: click.userAgent,
            link: click.link,
          },
          accountId,
        });
        break;
      }

      default: {
        this.logger.debug(`Unhandled AWS SES event type: ${eventType}`);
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

  private isValidAmazonUrl(urlString: string): boolean {
    try {
      const parsed = new URL(urlString);
      return (
        parsed.protocol === 'https:' &&
        (parsed.hostname.endsWith('.amazonaws.com') ||
          parsed.hostname === 'amazonaws.com')
      );
    } catch {
      return false;
    }
  }
}
