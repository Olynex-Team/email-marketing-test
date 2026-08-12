import {
  Injectable,
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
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
import { UsageService } from '../usage/usage.service';
import * as crypto from 'crypto';

@Injectable()
export class TransactionalEmailsService {
  private readonly logger = new Logger(TransactionalEmailsService.name);

  constructor(
    private readonly domainsService: DomainsService,
    private readonly senderIdentitiesService: SenderIdentitiesService,
    private readonly usageService: UsageService,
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

    // 3. Atomically Reserve Quota and Create Record in a single DB Transaction
    const messageId = `msg_${crypto.randomUUID().replace(/-/g, '')}`;
    const quotaSql = await this.usageService.prepareQuotaReservation(accountId);

    let transactionalEmail;
    try {
      transactionalEmail = await prisma.$transaction(async (tx) => {
        // Reserve quota safely using Raw SQL atomic update
        const rowsUpdated = await tx.$executeRaw(quotaSql);

        if (rowsUpdated === 0) {
          throw new HttpException(
            {
              error: 'quota_exceeded',
              message: 'Monthly transactional email quota exceeded.',
            },
            HttpStatus.PAYMENT_REQUIRED,
          );
        }

        // Create the email record
        const email = await tx.transactionalEmail.create({
          data: {
            accountId,
            messageId,
            senderIdentityId: senderIdentity.id,
            providerId: senderIdentity.providerId,
            from: dto.from,
            to: dto.to,
            subject: dto.subject,
            status: 'QUEUED', // It is conceptually "accepted" right now.
            trackOpens: dto.trackOpens ?? false,
            trackClicks: dto.trackClicks ?? false,
            payload: {
              create: {
                html: dto.html,
                replyTo: dto.replyTo,
                previewText: dto.previewText,
              }
            }
          },
        });
        
        return email;
      });
    } catch (error) {
      if (error instanceof HttpException) {
        throw error; // Re-throw Payment Required
      }
      this.logger.error(`Database transaction failed for msg ${messageId}`, error);
      throw new BadRequestException('Failed to process email request.');
    }

    // 4. Dispatch queue job (after DB commit succeeds)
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
      await this.emailQueue.add(EmailJobActions.SEND_TRANSACTIONAL, payload, {
        jobId: transactionalEmail.id,
      });
    } catch (error) {
      this.logger.error(
        `Failed to enqueue transactional email ${messageId} (BullMQ Error). Email remains QUEUED and recoverable.`,
        error,
      );
      // Notice: We specifically do NOT revert the DB here, nor do we change the state to FAILED.
      // The email stays QUEUED so a background cron (or manual intervention) can re-enqueue it.
      // The quota was rightfully consumed because the platform successfully accepted the email into the DB.
      // We throw 500 equivalent to indicate the internal enqueue failure.
      
      const errorResponse = new HttpException(
        'Email was accepted but failed to immediately enqueue for delivery. It will be retried automatically.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
      (errorResponse as any).preserveIdempotency = true;
      throw errorResponse;
    }

    return {
      success: true,
      data: {
        messageId,
        status: 'QUEUED',
      },
    };
  }

  async getHistory(accountId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.transactionalEmail.findMany({
        where: { accountId },
        select: {
          id: true,
          messageId: true,
          to: true,
          subject: true,
          status: true,
          providerId: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.transactionalEmail.count({
        where: { accountId },
      }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getOne(accountId: string, id: string) {
    const item = await prisma.transactionalEmail.findUnique({
      where: { id },
      select: {
        id: true,
        accountId: true,
        messageId: true,
        to: true,
        from: true,
        subject: true,
        status: true,
        providerId: true,
        createdAt: true,
        updatedAt: true,
        error: true,
      },
    });

    if (!item || item.accountId !== accountId) {
      throw new BadRequestException('Email not found');
    }

    // Don't leak the accountId in the response, we already verified it
    const { ...safeItem } = item;
    return safeItem;
  }
}
