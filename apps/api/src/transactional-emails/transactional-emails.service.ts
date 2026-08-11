import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { prisma } from '@repo/database';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import {
  EMAIL_QUEUE_NAME,
  EmailJobActions,
  SendTransactionalEmailPayload,
} from '@repo/queue';
import type { SendTransactionalEmailDto } from '@repo/validation';
import { DomainsService } from '../domains/domains.service';
import { SenderIdentitiesService } from '../sender-identities/sender-identities.service';
import * as crypto from 'crypto';

@Injectable()
export class TransactionalEmailsService {
  private readonly logger = new Logger(TransactionalEmailsService.name);

  constructor(
    private readonly domainsService: DomainsService,
    private readonly senderIdentitiesService: SenderIdentitiesService,
    @InjectQueue(EMAIL_QUEUE_NAME) private readonly emailQueue: Queue,
  ) {}

  async sendEmail(accountId: string, dto: SendTransactionalEmailDto) {
    // 1. Extract and validate domain
    const domain = dto.from
      .substring(dto.from.lastIndexOf('@') + 1)
      .toLowerCase();
    const eligibility = await this.domainsService.checkSendingEligibility(
      accountId,
      domain,
    );

    if (!eligibility.hasRecord) {
      throw new BadRequestException('The sender domain has not been verified.');
    }
    if (!eligibility.isEligible) {
      throw new BadRequestException(
        `The sender domain is not authorized for sending: ${eligibility.reason}`,
      );
    }

    // 2. Resolve Sender Identity
    const senderIdentity = await this.senderIdentitiesService.findByEmail(
      accountId,
      dto.from,
    );

    if (!senderIdentity) {
      throw new BadRequestException(
        'Sender identity not found for the requested from address.',
      );
    }
    if (senderIdentity.status !== 'VERIFIED') {
      throw new BadRequestException('Sender identity is not verified.');
    }

    // 3. Create metadata record
    const messageId = `msg_${crypto.randomUUID().replace(/-/g, '')}`;
    const transactionalEmail = await prisma.transactionalEmail.create({
      data: {
        accountId,
        messageId,
        senderIdentityId: senderIdentity.id,
        providerId: senderIdentity.providerId,
        from: dto.from,
        to: dto.to,
        subject: dto.subject,
        status: 'QUEUED',
        trackOpens: dto.trackOpens ?? false,
        trackClicks: dto.trackClicks ?? false,
      },
    });

    // 4. Dispatch queue job
    const payload: SendTransactionalEmailPayload = {
      transactionalEmailId: transactionalEmail.id,
      messageId,
      accountId,
      senderIdentityId: senderIdentity.id,
      to: dto.to,
      subject: dto.subject,
      html: dto.html,
      replyTo: dto.replyTo,
      previewText: dto.previewText,
      trackOpens: dto.trackOpens,
      trackClicks: dto.trackClicks,
    };

    try {
      await this.emailQueue.add(EmailJobActions.SEND_TRANSACTIONAL, payload);
    } catch (error) {
      this.logger.error(
        `Failed to enqueue transactional email ${messageId}`,
        error,
      );
      // Even though DB created successfully, if queue fails, we mark it failed
      await prisma.transactionalEmail.update({
        where: { id: transactionalEmail.id },
        data: { status: 'FAILED', error: 'Queue dispatch failed' },
      });
      throw new BadRequestException(
        'Failed to enqueue email. Please try again.',
      );
    }

    return {
      success: true,
      data: {
        messageId,
        status: 'QUEUED',
      },
    };
  }
}
