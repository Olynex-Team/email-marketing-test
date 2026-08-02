import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { EMAIL_QUEUE_NAME, EmailJobActions } from "@repo/queue";
import { Logger } from "@nestjs/common";

@Processor(EMAIL_QUEUE_NAME)
export class EmailWorker extends WorkerHost {
  private readonly logger = new Logger(EmailWorker.name);

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Received job ${job.id} of type ${job.name}`);

    // Await added to satisfy require-await lint rule
    await Promise.resolve();

    switch (job.name) {
      case EmailJobActions.SEND_CAMPAIGN as string:
        this.logger.log(`Processing campaign send for job ${job.id}`, job.data);
        // TODO: Implement campaign sending logic later
        break;
      case EmailJobActions.SEND_TRANSACTIONAL as string:
        this.logger.log(
          `Processing transactional email for job ${job.id}`,
          job.data,
        );
        // TODO: Implement transactional sending logic later
        break;
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }

    return { status: "success" };
  }
}
