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
export class AwsSesWebhookHandler implements ProviderWebhookHandler {
  readonly providerName = 'AWS_SES';
  private readonly logger = new Logger(AwsSesWebhookHandler.name);
  private readonly certCache = new Map<string, { pem: string; cachedAt: number }>();
  private static readonly CERT_CACHE_TTL_MS = 60 * 60 * 1000;

  /**
   * Verify AWS SNS message signature and certificate URL
   */
  async verify(context: WebhookRequestContext): Promise<VerificationResult> {
    const payload = this.parseBody(context.body);

    if (!payload || typeof payload !== 'object') {
      return { isValid: false, reason: 'Payload is empty or not an object.' };
    }

    const { Type, SubscribeURL, SigningCertURL, Signature, TopicArn } = payload;

    const allowedTopicArns = (process.env.AWS_SNS_TOPIC_ARNS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (
      allowedTopicArns.length > 0 &&
      (!TopicArn || !allowedTopicArns.includes(String(TopicArn)))
    ) {
      return {
        isValid: false,
        reason: 'SNS TopicArn is not in the configured allowlist.',
      };
    }

    if (SigningCertURL && !this.isValidSigningCertUrl(String(SigningCertURL))) {
      return {
        isValid: false,
        reason: 'SigningCertURL host is not a valid Amazon SNS domain.',
      };
    }

    const headerSecret = this.getHeaderValue(context.headers, 'x-webhook-secret');
    const configuredSecret = process.env.AWS_SES_WEBHOOK_SECRET;
    const hasValidRelaySecret = Boolean(
      configuredSecret &&
        headerSecret &&
        headerSecret.length === configuredSecret.length &&
        crypto.timingSafeEqual(
          Buffer.from(headerSecret, 'utf8'),
          Buffer.from(configuredSecret, 'utf8'),
        ),
    );

    if (Signature && SigningCertURL) {
      const signatureResult = await this.verifySnsX509Signature(payload);
      if (!signatureResult.isValid) {
        return signatureResult;
      }
    } else if (!hasValidRelaySecret && process.env.NODE_ENV === 'production') {
      this.logger.error(
        'Rejecting unsigned AWS SNS webhook in production (missing Signature/SigningCertURL and valid x-webhook-secret).',
      );
      return {
        isValid: false,
        reason: 'Unsigned SNS payload rejected in production.',
      };
    } else if (!hasValidRelaySecret) {
      this.logger.warn(
        'AWS SNS signature verification skipped (unsigned payload in non-production environment)',
      );
    }

    // 1. Handle SNS Subscription Confirmation
    if (Type === 'SubscriptionConfirmation') {
      if (!SubscribeURL) {
        return {
          isValid: false,
          reason: 'Missing SubscribeURL in SubscriptionConfirmation.',
        };
      }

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

    return { isValid: true };
  }

  private async verifySnsX509Signature(
    payload: Record<string, any>,
  ): Promise<VerificationResult> {
    const certUrl = String(payload.SigningCertURL || '');
    const signature = String(payload.Signature || '');

    if (!this.isValidSigningCertUrl(certUrl)) {
      return {
        isValid: false,
        reason: 'SigningCertURL is not a valid AWS SNS certificate URL.',
      };
    }

    const canonical = this.buildSnsCanonicalString(payload);
    if (!canonical) {
      return {
        isValid: false,
        reason: `Unsupported SNS message Type for signature verification: ${payload.Type}`,
      };
    }

    try {
      const pem = await this.fetchSigningCertificate(certUrl);
      const x509 = new crypto.X509Certificate(pem);
      const now = Date.now();
      if (
        Number.isNaN(Date.parse(x509.validTo)) ||
        now > Date.parse(x509.validTo) ||
        now < Date.parse(x509.validFrom)
      ) {
        return {
          isValid: false,
          reason: 'AWS SNS signing certificate is expired or not yet valid.',
        };
      }

      const algorithm =
        String(payload.SignatureVersion) === '2' ? 'RSA-SHA256' : 'RSA-SHA1';
      const verifier = crypto.createVerify(algorithm);
      verifier.update(canonical, 'utf8');
      const verified = verifier.verify(pem, signature, 'base64');

      if (!verified) {
        return {
          isValid: false,
          reason: 'AWS SNS cryptographic signature verification failed.',
        };
      }

      return { isValid: true };
    } catch (error) {
      return {
        isValid: false,
        reason: `AWS SNS certificate verification error: ${(error as Error).message}`,
      };
    }
  }

  private buildSnsCanonicalString(payload: Record<string, any>): string | null {
    const type = payload.Type;
    let fields: string[];

    if (type === 'Notification') {
      fields = ['Message', 'MessageId'];
      if (typeof payload.Subject === 'string') {
        fields.push('Subject');
      }
      fields.push('Timestamp', 'TopicArn', 'Type');
    } else if (
      type === 'SubscriptionConfirmation' ||
      type === 'UnsubscribeConfirmation'
    ) {
      fields = [
        'Message',
        'MessageId',
        'SubscribeURL',
        'Timestamp',
        'Token',
        'TopicArn',
        'Type',
      ];
    } else {
      return null;
    }

    let canonical = '';
    for (const field of fields) {
      if (payload[field] === undefined || payload[field] === null) {
        return null;
      }
      canonical += `${field}\n${String(payload[field])}\n`;
    }
    return canonical;
  }

  private async fetchSigningCertificate(certUrl: string): Promise<string> {
    const cached = this.certCache.get(certUrl);
    if (
      cached &&
      Date.now() - cached.cachedAt < AwsSesWebhookHandler.CERT_CACHE_TTL_MS
    ) {
      return cached.pem;
    }

    const response = await globalThis.fetch(certUrl);
    if (!response || (response.ok === false)) {
      throw new Error(`Failed to fetch SNS signing certificate (${response?.status})`);
    }
    const pem = await response.text();
    if (!pem || !pem.includes('BEGIN CERTIFICATE')) {
      throw new Error('Fetched SNS signing certificate is invalid PEM data');
    }

    if (this.certCache.size >= 32) {
      const oldestKey = this.certCache.keys().next().value;
      if (oldestKey) this.certCache.delete(oldestKey);
    }
    this.certCache.set(certUrl, { pem, cachedAt: Date.now() });
    return pem;
  }

  private getHeaderValue(
    headers: Record<string, string | string[] | undefined>,
    name: string,
  ): string | undefined {
    const target = name.toLowerCase();
    for (const [k, v] of Object.entries(headers || {})) {
      if (k.toLowerCase() === target) {
        return Array.isArray(v) ? v[0] : v;
      }
    }
    return undefined;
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

  private isValidSigningCertUrl(urlString: string): boolean {
    try {
      const parsed = new URL(urlString);
      return (
        parsed.protocol === 'https:' &&
        /^sns\.[a-z0-9-]+\.amazonaws\.com(\.cn)?$/i.test(parsed.hostname) &&
        parsed.pathname.endsWith('.pem')
      );
    } catch {
      return false;
    }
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
