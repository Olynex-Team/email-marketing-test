import { Processor, WorkerHost, OnWorkerEvent } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { CONTACTS_IMPORT_QUEUE_NAME } from "@repo/queue";
import type { ContactsImportJobData } from "@repo/queue";
import { prisma } from "@repo/database";
import type { ContactStatus } from "@repo/database";
import * as fs from "fs";
import csvParser from "csv-parser";
import { Logger } from "@nestjs/common";

@Processor(CONTACTS_IMPORT_QUEUE_NAME)
export class ContactsWorker extends WorkerHost {
  private readonly logger = new Logger(ContactsWorker.name);

  async process(job: Job<ContactsImportJobData>) {
    const { jobId, accountId, filePath, mappings } = job.data;

    // Update job status
    await prisma.importJob.update({
      where: { id: jobId },
      data: { status: "PROCESSING" },
    });

    let processed = 0;
    let valid = 0;
    let invalid = 0;
    const errors: Array<{ row: number; error: string }> = [];

    try {
      // Verify the file exists before attempting to read
      if (!fs.existsSync(filePath)) {
        this.logger.error(`CSV file not found: ${filePath}`);
        await prisma.importJob.update({
          where: { id: jobId },
          data: { status: "FAILED" },
        });
        return;
      }

      const stream = fs.createReadStream(filePath).pipe(csvParser());
      const CHUNK_SIZE = 500;
      let chunk: Record<string, string>[] = [];

      for await (const rawData of stream) {
        const data = rawData as Record<string, string>;
        processed++;

        // Apply mappings
        const contactData: Record<string, string> = {};
        let hasEmail = false;

        for (const [csvHeader, contactField] of Object.entries(mappings)) {
          if (data[csvHeader] !== undefined && data[csvHeader] !== "") {
            contactData[contactField] = data[csvHeader];
            if (contactField === "email") hasEmail = true;
          }
        }

        if (!hasEmail || !contactData.email) {
          invalid++;
          if (errors.length < 100) {
            errors.push({ row: processed, error: "Missing or empty email" });
          }
        } else {
          valid++;
          chunk.push(contactData);
        }

        if (chunk.length >= CHUNK_SIZE) {
          await this.processChunk(accountId, chunk);
          chunk = [];

          // Update progress in database
          await prisma.importJob.update({
            where: { id: jobId },
            data: { processed, valid, invalid },
          });
        }
      }

      // Process any remaining items in the last chunk
      if (chunk.length > 0) {
        await this.processChunk(accountId, chunk);
      }

      await prisma.importJob.update({
        where: { id: jobId },
        data: {
          status: "COMPLETED",
          totalRows: processed,
          processed,
          valid,
          invalid,
          errors: errors.slice(0, 100),
        },
      });

      // Optionally delete the temp file
      fs.unlink(filePath, (err) => {
        if (err)
          this.logger.warn(`Failed to delete temp file ${filePath}`, err);
      });
    } catch (error) {
      if (error instanceof Error) {
        this.logger.error("Import failed", error.stack);
      } else {
        this.logger.error("Import failed", String(error));
      }
      await prisma.importJob.update({
        where: { id: jobId },
        data: { status: "FAILED" },
      });
      throw error;
    }
  }

  private async processChunk(
    accountId: string,
    chunk: Record<string, string>[],
  ) {
    const emails = chunk
      .map((c: Record<string, string>) => c.email)
      .filter(Boolean) as string[];

    const existingContacts = await prisma.contact.findMany({
      where: { accountId, email: { in: emails } },
      select: { email: true },
    });

    const existingEmails = new Set(
      existingContacts.map((c: { email: string }) => c.email),
    );

    const newContacts = chunk
      .filter(
        (c: Record<string, string>) => c.email && !existingEmails.has(c.email),
      )
      .map((c: Record<string, string>) => ({
        accountId,
        email: c.email as string,
        firstName: c.firstName || null,
        lastName: c.lastName || null,
        phone: c.phone || null,
        company: c.company || null,
        status: (c.status as ContactStatus) || "SUBSCRIBED",
      }));

    if (newContacts.length > 0) {
      await prisma.contact.createMany({
        data: newContacts,
        skipDuplicates: true,
      });
    }
  }

  @OnWorkerEvent("failed")
  onFailed(job: Job | undefined, error: Error) {
    if (job) {
      this.logger.error(`Job failed: ${job.id}`, error.stack);
    } else {
      this.logger.error(`Job failed: unknown`, error.stack);
    }
  }
}
