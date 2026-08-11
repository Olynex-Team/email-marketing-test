import { Injectable, NotFoundException, Logger, ForbiddenException } from '@nestjs/common';
import { prisma, WebhookEndpoint } from '@repo/database';
import * as crypto from 'crypto';
import { encryptCredentials } from '@repo/email';
import type {
  CreateOutboundWebhookDto,
  UpdateOutboundWebhookDto,
} from './dto/outbound-webhooks.dto';

import { OutboundWebhookDispatcherService } from './outbound-webhook.dispatcher';

@Injectable()
export class OutboundWebhooksService {
  private readonly logger = new Logger(OutboundWebhooksService.name);

  constructor(
    private readonly dispatcher: OutboundWebhookDispatcherService,
  ) {}

  /**
   * Generates a cryptographically secure random secret for webhooks.
   * Prefix: whsec_live_
   */
  private generateSecret(): string {
    const entropy = crypto.randomBytes(32).toString('base64url');
    return `whsec_live_${entropy}`;
  }

  /**
   * Encrypts the raw secret using the repository's standard encryption utility.
   * Returns the ciphertext formatted for storage.
   */
  private encryptSecret(secret: string): string {
    // encryptCredentials expects an object, which it stringifies
    return encryptCredentials({ secret } as any);
  }

  /**
   * Creates a new Webhook Endpoint.
   * Returns the plaintext secret ONLY ONCE in the response.
   */
  async createWebhook(accountId: string, dto: CreateOutboundWebhookDto) {
    const rawSecret = this.generateSecret();
    const encryptedSecret = this.encryptSecret(rawSecret);

    const endpoint = await prisma.webhookEndpoint.create({
      data: {
        accountId,
        name: dto.name,
        url: dto.url,
        events: dto.events,
        enabled: dto.enabled !== false,
        secret: encryptedSecret,
      },
    });

    return {
      id: endpoint.id,
      name: endpoint.name,
      url: endpoint.url,
      events: endpoint.events,
      enabled: endpoint.enabled,
      secret: rawSecret, // Returned ONLY ONCE
      createdAt: endpoint.createdAt,
      updatedAt: endpoint.updatedAt,
    };
  }

  /**
   * Lists webhooks for an account.
   * NEVER returns plaintext or encrypted secrets.
   */
  async listWebhooks(accountId: string) {
    const endpoints = await prisma.webhookEndpoint.findMany({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        url: true,
        events: true,
        enabled: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return { data: endpoints };
  }

  /**
   * Gets a specific webhook by ID.
   * NEVER returns plaintext or encrypted secrets.
   */
  async getWebhookById(accountId: string, id: string) {
    const endpoint = await prisma.webhookEndpoint.findFirst({
      where: { id, accountId },
      select: {
        id: true,
        name: true,
        url: true,
        events: true,
        enabled: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!endpoint) {
      throw new NotFoundException('Webhook endpoint not found');
    }

    return endpoint;
  }

  /**
   * Updates a webhook endpoint.
   */
  async updateWebhook(
    accountId: string,
    id: string,
    dto: UpdateOutboundWebhookDto,
  ) {
    // Verify existence and ownership
    const existing = await prisma.webhookEndpoint.findFirst({
      where: { id, accountId },
    });

    if (!existing) {
      throw new NotFoundException('Webhook endpoint not found');
    }

    const updated = await prisma.webhookEndpoint.update({
      where: { id },
      data: {
        name: dto.name,
        url: dto.url,
        events: dto.events,
        enabled: dto.enabled,
      },
      select: {
        id: true,
        name: true,
        url: true,
        events: true,
        enabled: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return updated;
  }

  /**
   * Hard deletes a webhook endpoint and its cascaded deliveries.
   */
  async deleteWebhook(accountId: string, id: string) {
    const existing = await prisma.webhookEndpoint.findFirst({
      where: { id, accountId },
    });

    if (!existing) {
      throw new NotFoundException('Webhook endpoint not found');
    }

    await prisma.webhookEndpoint.delete({
      where: { id },
    });

    return { success: true };
  }

  /**
   * Regenerates a webhook secret.
   * Returns the new plaintext secret ONLY ONCE in the response.
   */
  async regenerateSecret(accountId: string, id: string) {
    const existing = await prisma.webhookEndpoint.findFirst({
      where: { id, accountId },
    });

    if (!existing) {
      throw new NotFoundException('Webhook endpoint not found');
    }

    const newRawSecret = this.generateSecret();
    const newEncryptedSecret = this.encryptSecret(newRawSecret);

    const updated = await prisma.webhookEndpoint.update({
      where: { id },
      data: {
        secret: newEncryptedSecret,
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      url: updated.url,
      events: updated.events,
      enabled: updated.enabled,
      secret: newRawSecret, // Returned ONLY ONCE
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  /**
   * Lists paginated delivery attempts for a specific webhook endpoint.
   */
  async listDeliveries(accountId: string, endpointId: string, page = 1, limit = 10) {
    // 1. Verify ownership of the endpoint
    const endpoint = await prisma.webhookEndpoint.findFirst({
      where: { id: endpointId, accountId },
    });

    if (!endpoint) {
      throw new NotFoundException('Webhook endpoint not found');
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.webhookDelivery.findMany({
        where: { endpointId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          eventId: true,
          eventType: true,
          attempt: true,
          responseStatus: true,
          responseError: true,
          durationMs: true,
          createdAt: true,
        },
      }),
      prisma.webhookDelivery.count({ where: { endpointId } }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Gets detailed information for a specific delivery.
   */
  async getDeliveryDetail(accountId: string, endpointId: string, deliveryId: string) {
    // 1. Verify ownership of the endpoint
    const endpoint = await prisma.webhookEndpoint.findFirst({
      where: { id: endpointId, accountId },
    });

    if (!endpoint) {
      throw new NotFoundException('Webhook endpoint not found');
    }

    // 2. Fetch delivery
    const delivery = await prisma.webhookDelivery.findFirst({
      where: { id: deliveryId, endpointId },
      select: {
        id: true,
        endpointId: true,
        eventId: true,
        eventType: true,
        attempt: true,
        requestPayload: true,
        responseStatus: true,
        responseError: true,
        durationMs: true,
        createdAt: true,
      },
    });

    if (!delivery) {
      throw new NotFoundException('Webhook delivery not found');
    }

    return delivery;
  }

  /**
   * Dispatches a test event to the specified webhook endpoint.
   */
  async triggerTestWebhook(accountId: string, endpointId: string) {
    // 1. Verify ownership of the endpoint
    const endpoint = await prisma.webhookEndpoint.findFirst({
      where: { id: endpointId, accountId },
    });

    if (!endpoint) {
      throw new NotFoundException('Webhook endpoint not found');
    }

    if (!endpoint.enabled) {
      throw new ForbiddenException('Cannot send test event to a disabled webhook');
    }

    const eventId = `test_${crypto.randomUUID().replace(/-/g, '')}`;
    const payload = {
      message: 'Test payload',
    };

    // Use the existing dispatcher pipeline
    await this.dispatcher.dispatchToEndpoint(
      accountId,
      endpoint.id,
      'webhook.test',
      eventId,
      payload,
    );

    return { success: true, eventId };
  }
}
