import { Injectable, Logger } from "@nestjs/common";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job, UnrecoverableError } from "bullmq";
import { prisma, resolveTenantId } from "@repo/database";
import {
  OUTBOUND_WEBHOOK_QUEUE_NAME,
  OutboundWebhookJobActions,
  OutboundWebhookPayload,
} from "@repo/queue";
import { decryptCredentials } from "@repo/email";
import { safeWebhookRequest } from "@repo/utils";
import { HmacUtil } from "./utils/hmac.util";

export class WebhookDeliveryPermanentError extends UnrecoverableError {
  constructor(message: string) {
    super(message);
    this.name = "WebhookDeliveryPermanentError";
  }
}

@Injectable()
@Processor(OUTBOUND_WEBHOOK_QUEUE_NAME, {
  concurrency: 10,
})
export class OutboundWebhookWorker extends WorkerHost {
  private readonly logger = new Logger(OutboundWebhookWorker.name);

  async process(job: Job<any, any, string>): Promise<any> {
    if (job.name !== OutboundWebhookJobActions.SEND_WEBHOOK) {
      this.logger.warn(`Unknown job name: ${job.name}`);
      return { status: "ignored" };
    }

    const payload = job.data as OutboundWebhookPayload & { accountId: string };
    const {
      endpointId,
      eventId,
      eventType,
      payload: eventData,
      accountId,
    } = payload;
    const attempt = job.attemptsMade + 1; // Job attempt is 0 before first execution

    this.logger.log(
      `Processing outbound webhook job ${job.id} for endpoint ${endpointId} (attempt ${attempt})`,
    );

    // 1. Fetch Endpoint
    const endpoint = await prisma.webhookEndpoint.findUnique({
      where: { id: endpointId },
    });

    // 2. Validate Endpoint State
    if (!endpoint) {
      this.logger.warn(
        `Endpoint ${endpointId} was deleted. Skipping delivery.`,
      );
      return { status: "skipped", reason: "deleted" };
    }

    if (!endpoint.enabled) {
      this.logger.warn(
        `Endpoint ${endpointId} is disabled. Skipping delivery.`,
      );
      return { status: "skipped", reason: "disabled" };
    }

    // 3. Explicit Account Isolation Check
    let canonicalAccountId = accountId;
    try {
      canonicalAccountId = await resolveTenantId(prisma, accountId);
      if (canonicalAccountId !== accountId) {
        this.logger.warn({
          msg: "Legacy tenant resolved in OutboundWebhookWorker",
          queue: OUTBOUND_WEBHOOK_QUEUE_NAME,
          jobId: job.id,
          legacyId: accountId,
          canonicalWorkspaceId: canonicalAccountId
        });
      }
    } catch (err: any) {
      this.logger.error(`Failed to resolve tenant for accountId ${accountId}: ${err.message}`);
      throw new WebhookDeliveryPermanentError("Account resolution failed");
    }

    if (endpoint.accountId !== canonicalAccountId) {
      this.logger.error(
        `Account mismatch for endpoint ${endpointId}. Expected ${canonicalAccountId}, got ${endpoint.accountId}`,
      );
      throw new WebhookDeliveryPermanentError("Account mismatch");
    }

    // 4. Decrypt Secret
    let secret: string;
    try {
      const decrypted = decryptCredentials<{ secret: string }>(endpoint.secret);
      secret = decrypted.secret;
    } catch (err) {
      this.logger.error(`Failed to decrypt secret for endpoint ${endpointId}`);
      throw new WebhookDeliveryPermanentError("Secret decryption failed");
    }

    // 5. Generate fresh timestamp and signature for THIS attempt
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = HmacUtil.generateSignature(eventData, secret, timestamp);

    // 6. Execute Request via safeWebhookRequest
    let responseStatus: number | null = null;
    let responseError: string | null = null;
    const startTime = Date.now();

    try {
      const response = await safeWebhookRequest({
        url: endpoint.url,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Olynex/1.0 Webhook-Dispatcher",
          "Webhook-Id": eventId,
          "Webhook-Event": eventType,
          "Webhook-Signature": signature,
        },
        body: JSON.stringify(eventData),
        timeoutMs: 10000,
        maxResponseBytes: 1024 * 1024, // 1MB
      });

      responseStatus = response.status;
    } catch (err) {
      responseError =
        err instanceof Error ? err.message : "Unknown network error";
    }

    const durationMs = Date.now() - startTime;

    // 7. Record one Delivery row for THIS physical attempt
    await prisma.webhookDelivery.create({
      data: {
        endpointId,
        eventId,
        eventType,
        requestPayload: eventData as any,
        responseStatus,
        responseError,
        durationMs,
        attempt,
      },
    });

    // 8. Apply Retry Matrix based on responseStatus / responseError
    if (responseError) {
      this.logger.warn(
        `Network error for webhook ${eventId} to ${endpoint.url}: ${responseError}`,
      );
      if (
        responseError.toLowerCase().includes("tls") ||
        responseError.toLowerCase().includes("ssl")
      ) {
        // Customer SSL misconfiguration -> Permanent
        throw new WebhookDeliveryPermanentError(`TLS Error: ${responseError}`);
      }
      if (responseError.toLowerCase().includes("too large")) {
        throw new WebhookDeliveryPermanentError(
          `Response Too Large: ${responseError}`,
        );
      }
      // DNS, timeout, connection reset -> Retry
      throw new Error(responseError);
    }

    if (responseStatus) {
      this.logger.log(
        `Received status ${responseStatus} for webhook ${eventId} to ${endpoint.url}`,
      );

      if (responseStatus >= 200 && responseStatus < 300) {
        return { status: "success" };
      }

      // 3xx -> Redirects are blocked by safe-fetch, meaning if we got a 3xx, it's a direct response not followed.
      // Usually webhook endpoints shouldn't return redirects.
      if (responseStatus >= 300 && responseStatus < 400) {
        throw new WebhookDeliveryPermanentError(
          `Redirect ${responseStatus} not followed`,
        );
      }

      if (
        responseStatus === 408 ||
        responseStatus === 425 ||
        responseStatus === 429
      ) {
        throw new Error(`Transient status ${responseStatus}`);
      }

      if (responseStatus >= 400 && responseStatus < 500) {
        throw new WebhookDeliveryPermanentError(
          `Permanent failure status ${responseStatus}`,
        );
      }

      if (responseStatus >= 500 && responseStatus < 600) {
        throw new Error(`Transient server error ${responseStatus}`);
      }
    }

    return { status: "unknown" };
  }
}
