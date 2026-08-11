import { Injectable, Logger } from "@nestjs/common";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { prisma, SuppressionReason, SuppressionSource } from "@repo/database";
import {
  SUPPRESSION_IMPORT_QUEUE_NAME,
  SuppressionJobActions,
  SuppressionImportPayload,
} from "@repo/queue";

@Processor(SUPPRESSION_IMPORT_QUEUE_NAME)
@Injectable()
export class SuppressionImportWorker extends WorkerHost {
  private readonly logger = new Logger(SuppressionImportWorker.name);

  async process(job: Job<SuppressionImportPayload>): Promise<any> {
    this.logger.log(`Processing suppression import job ${job.id}`);

    if (job.name === SuppressionJobActions.PROCESS_IMPORT) {
      return this.handleProcessImport(job.data);
    }

    this.logger.warn(
      `Unknown job name: ${job.name} in suppression import queue`,
    );
    return { status: "ignored" };
  }

  private async handleProcessImport(payload: SuppressionImportPayload) {
    // In a real application, download file from payload.fileUrl and parse CSV stream.
    // Here we'll simulate processing a batch of records.
    this.logger.log(
      `Downloading and processing CSV from ${payload.fileUrl} for account ${payload.accountId}`,
    );

    const simulatedRecords = [
      { email: "import1@example.com", reason: "MANUAL" },
      { email: "import2@example.com", reason: "DOMAIN" },
    ];

    let processedCount = 0;
    let skippedCount = 0;

    for (const record of simulatedRecords) {
      const normalizedEmail = record.email.toLowerCase().trim();
      const existing = await prisma.suppressionRecord.findFirst({
        where: {
          accountId: payload.accountId,
          email: normalizedEmail,
          active: true,
        },
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      await prisma.suppressionRecord.create({
        data: {
          accountId: payload.accountId,
          email: normalizedEmail,
          reason:
            (record.reason as SuppressionReason) || SuppressionReason.MANUAL,
          source:
            (payload.source as SuppressionSource) || SuppressionSource.IMPORT,
          active: true,
        },
      });
      processedCount++;
    }

    this.logger.log(
      `Import finished. Processed: ${processedCount}, Skipped: ${skippedCount}`,
    );
    return { processedCount, skippedCount };
  }
}
