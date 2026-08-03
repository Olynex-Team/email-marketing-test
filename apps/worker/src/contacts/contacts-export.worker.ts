import { Processor, WorkerHost, OnWorkerEvent } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { CONTACTS_EXPORT_QUEUE_NAME } from "@repo/queue";
import type { ContactsExportJobData } from "@repo/queue";
import { prisma, Prisma } from "@repo/database";
import type { Contact } from "@repo/database";
import * as fs from "fs";
import * as path from "path";
import { Logger } from "@nestjs/common";

@Processor(CONTACTS_EXPORT_QUEUE_NAME)
export class ContactsExportWorker extends WorkerHost {
  private readonly logger = new Logger(ContactsExportWorker.name);

  async process(job: Job<ContactsExportJobData>) {
    const { jobId, accountId, contactIds } = job.data;

    // Update job status to PROCESSING
    await prisma.exportJob.update({
      where: { id: jobId },
      data: { status: "PROCESSING" },
    });

    let writeStream: fs.WriteStream | null = null;
    let filePath: string | null = null;

    try {
      const where: Prisma.ContactWhereInput = {
        accountId,
        deletedAt: null,
      };

      if (contactIds && contactIds.length > 0) {
        where.id = { in: contactIds };
      }

      const totalRows = await prisma.contact.count({ where });

      await prisma.exportJob.update({
        where: { id: jobId },
        data: { totalRows },
      });

      // Ensure export directory exists
      const exportDir = process.env.EXPORTS_DIR
        ? path.resolve(process.env.EXPORTS_DIR)
        : path.resolve(process.cwd(), "exports");

      if (!fs.existsSync(exportDir)) {
        fs.mkdirSync(exportDir, { recursive: true });
      }

      const filename = `contacts-export-${jobId}-${Date.now()}.csv`;
      filePath = path.resolve(exportDir, filename);

      writeStream = fs.createWriteStream(filePath, { encoding: "utf8" });

      const escapeCsvCell = (val: string | null | undefined): string => {
        if (val === null || val === undefined) return "";
        let str = String(val);

        // Prevent CSV Formula Injection (Excel / Google Sheets macro execution)
        if (/^[=+\-@\t\r]/.test(str)) {
          str = `'${str}`;
        }

        if (
          str.includes(",") ||
          str.includes('"') ||
          str.includes("\n") ||
          str.includes("\r")
        ) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      // Write CSV header
      writeStream.write(
        "firstName,lastName,email,phone,company,status,createdAt\n",
      );

      const BATCH_SIZE = 500;
      let processed = 0;
      let cursor: string | undefined = undefined;

      while (true) {
        const contacts: Contact[] = await prisma.contact.findMany({
          where,
          take: BATCH_SIZE,
          skip: cursor ? 1 : 0,
          cursor: cursor ? { id: cursor } : undefined,
          orderBy: { id: "asc" },
        });

        if (contacts.length === 0) break;

        for (const contact of contacts) {
          const row = [
            escapeCsvCell(contact.firstName),
            escapeCsvCell(contact.lastName),
            escapeCsvCell(contact.email),
            escapeCsvCell(contact.phone),
            escapeCsvCell(contact.company),
            escapeCsvCell(contact.status),
            escapeCsvCell(contact.createdAt.toISOString()),
          ].join(",");

          // Write with backpressure handling
          if (!writeStream.write(row + "\n")) {
            await new Promise<void>((resolve) => {
              writeStream?.once("drain", resolve);
            });
          }
          processed++;
        }

        const lastContact = contacts[contacts.length - 1];
        if (lastContact) {
          cursor = lastContact.id;
        }

        await prisma.exportJob.update({
          where: { id: jobId },
          data: { processed },
        });

        if (contacts.length < BATCH_SIZE) break;
      }

      await new Promise<void>((resolvePromise, rejectPromise) => {
        if (!writeStream) return resolvePromise();
        writeStream.end((err?: Error | null) => {
          if (err) rejectPromise(err);
          else resolvePromise();
        });
      });

      await prisma.exportJob.update({
        where: { id: jobId },
        data: {
          status: "COMPLETED",
          totalRows,
          processed,
          fileUrl: filePath,
        },
      });

      this.logger.log(
        `Export job ${jobId} completed successfully with ${processed} contacts.`,
      );
    } catch (error) {
      if (writeStream) {
        writeStream.destroy();
      }

      if (error instanceof Error) {
        this.logger.error(`Export job ${jobId} failed`, error.stack);
      } else {
        this.logger.error(`Export job ${jobId} failed`, String(error));
      }

      await prisma.exportJob.update({
        where: { id: jobId },
        data: { status: "FAILED" },
      });

      throw error;
    }
  }

  @OnWorkerEvent("failed")
  onFailed(job: Job | undefined, error: Error) {
    if (job) {
      this.logger.error(`Export job failed: ${job.id}`, error.stack);
    } else {
      this.logger.error(`Export job failed: unknown`, error.stack);
    }
  }
}
