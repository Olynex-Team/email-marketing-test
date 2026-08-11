import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { prisma, WebhookEndpoint } from '@repo/database';
import * as crypto from 'crypto';
import { encryptCredentials } from '@repo/email';
import type {
  CreateOutboundWebhookDto,
  UpdateOutboundWebhookDto,
} from './dto/outbound-webhooks.dto';

@Injectable()
export class OutboundWebhooksService {
  private readonly logger = new Logger(OutboundWebhooksService.name);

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
}
