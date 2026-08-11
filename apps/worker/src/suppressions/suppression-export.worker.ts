import { Injectable, Logger } from "@nestjs/common";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { prisma } from "@repo/database";
import {
  SUPPRESSION_EXPORT_QUEUE_NAME,
  SuppressionJobActions,
  SuppressionExportPayload,
} from "@repo/queue";

@Processor(SUPPRESSION_EXPORT_QUEUE_NAME)
@Injectable()
export class SuppressionExportWorker extends WorkerHost {
  private readonly logger = new Logger(SuppressionExportWorker.name);

  async process(job: Job<SuppressionExportPayload>): Promise<any> {
    this.logger.log(`Processing suppression export job ${job.id}`);

    if (job.name === SuppressionJobActions.PROCESS_EXPORT) {
      return this.handleProcessExport(job.data);
    }

    this.logger.warn(
      `Unknown job name: ${job.name} in suppression export queue`,
    );
    return { status: "ignored" };
  }

  private async handleProcessExport(payload: SuppressionExportPayload) {
    this.logger.log(
      `Generating CSV export ${payload.exportId} for account ${payload.accountId}`,
    );

    const where: any = { accountId: payload.accountId };

    if (payload.filters?.active !== undefined) {
      where.active = payload.filters.active;
    }

    if (payload.filters?.reason) {
      where.reason = payload.filters.reason;
    }

    // In a real application, you would generate a stream and upload to S3.
    // For this demonstration, we query the DB count.
    const count = await prisma.suppressionRecord.count({ where });

    this.logger.log(
      `Export finished. Found ${count} records matching filters.`,
    );
    return { count, exportId: payload.exportId, status: "completed" };
  }
}
