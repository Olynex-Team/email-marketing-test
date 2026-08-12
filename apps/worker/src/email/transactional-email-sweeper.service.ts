import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { prisma } from '@repo/database';
import { EMAIL_QUEUE_NAME, EmailJobActions, SendTransactionalEmailPayload } from '@repo/queue';

@Injectable()
export class TransactionalEmailSweeperService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(TransactionalEmailSweeperService.name);
  private intervalId?: NodeJS.Timeout;
  private isSweeping = false;

  constructor(
    @InjectQueue(EMAIL_QUEUE_NAME) private readonly emailQueue: Queue,
  ) {}

  onApplicationBootstrap() {
    // Run sweeper every minute
    this.intervalId = setInterval(() => {
      this.sweepStaleEmails().catch((err) => {
        this.logger.error('Error during transactional email sweep', err);
      });
    }, 60000);
  }

  onApplicationShutdown() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  async sweepStaleEmails() {
    if (this.isSweeping) return;
    this.isSweeping = true;

    try {
      const recoveryMinutes = parseInt(process.env.TRANSACTIONAL_EMAIL_RECOVERY_AGE_MINUTES || '5', 10);
      const batchSize = parseInt(process.env.TRANSACTIONAL_EMAIL_RECOVERY_BATCH_SIZE || '100', 10);
      
      const cutoff = new Date(Date.now() - recoveryMinutes * 60000);

      const staleEmails = await prisma.transactionalEmail.findMany({
        where: {
          status: 'QUEUED',
          createdAt: { lt: cutoff },
        },
        take: batchSize,
        orderBy: [
          { createdAt: 'asc' },
          { id: 'asc' },
        ],
        include: { payload: true },
      });

      if (staleEmails.length === 0) {
        return;
      }

      this.logger.log(`Found ${staleEmails.length} stale QUEUED transactional emails. Evaluating recovery.`);

      for (const txEmail of staleEmails) {
        try {
          // 1. Validate payload exists
          if (!txEmail.payload) {
            this.logger.error(`Stale email ${txEmail.id} has no payload. Marking as FAILED to prevent infinite loop.`);
            await prisma.transactionalEmail.update({
              where: { id: txEmail.id },
              data: {
                status: 'FAILED',
                error: 'Recovery payload missing (unrecoverable state)',
              }
            });
            continue;
          }

          // 2. Check if job exists in BullMQ natively
          const existingJob = await this.emailQueue.getJob(txEmail.id);
          if (existingJob) {
            // It could be in wait, active, delayed, failed, or completed
            const state = await existingJob.getState();
            this.logger.debug(`Job ${txEmail.id} exists in state '${state}'. Skipping recovery.`);
            continue;
          }

          // 3. Job is genuinely absent, enqueue exactly one job using the deterministic ID
          const payload: SendTransactionalEmailPayload = {
            transactionalEmailId: txEmail.id,
            accountId: txEmail.accountId,
            messageId: txEmail.messageId,
            senderIdentityId: txEmail.senderIdentityId,
            to: txEmail.to,
            subject: txEmail.subject,
            html: txEmail.payload.html,
            replyTo: txEmail.payload.replyTo || undefined,
            previewText: txEmail.payload.previewText || undefined,
            trackOpens: txEmail.trackOpens,
            trackClicks: txEmail.trackClicks,
          };

          this.logger.log(`Recovering dropped BullMQ job for email ${txEmail.id}`);
          
          await this.emailQueue.add(EmailJobActions.SEND_TRANSACTIONAL, payload, {
            jobId: txEmail.id, // Deterministic ID prevents concurrent sweeper race
          });
        } catch (error) {
          this.logger.error(`Failed to recover email ${txEmail.id}`, error);
          // Do not crash the sweeper loop if Redis or DB drops for one item
        }
      }
    } finally {
      this.isSweeping = false;
    }
  }
}
