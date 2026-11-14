import { Processor, WorkerHost, OnWorkerEvent } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { CONTACTS_IMPORT_QUEUE_NAME } from "@repo/queue";
import type { ContactsImportJobData } from "@repo/queue";
import { prisma, Prisma } from "@repo/database";
import type { ContactStatus } from "@repo/database";
import * as fs from "fs";
import csvParser from "csv-parser";
import { Logger } from "@nestjs/common";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ParsedContactRow {
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  company?: string;
  status?: ContactStatus;
  customFields?: Record<string, string>;
}

@Processor(CONTACTS_IMPORT_QUEUE_NAME)
export class ContactsWorker extends WorkerHost {
  private readonly logger = new Logger(ContactsWorker.name);

  async process(job: Job<ContactsImportJobData>) {
    const { jobId, accountId, filePath, mappings } = job.data;
    const jobExtras = job.data as ContactsImportJobData & {
      listIds?: string[];
      tagIds?: string[];
      updateExisting?: boolean;
    };

    // Update job status
    await prisma.importJob.update({
      where: { id: jobId },
      data: { status: "PROCESSING" },
    });

    let processed = 0;
    let valid = 0;
    let invalid = 0;
    const errors: Array<{ row: number; error: string }> = [];
    const seenEmails = new Set<string>();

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

      const stream = fs
        .createReadStream(filePath)
        .pipe(csvParser({ mapHeaders: ({ header }) => header.replace(/^\uFEFF/, "") }));
      const CHUNK_SIZE = 500;
      let chunk: ParsedContactRow[] = [];

      for await (const rawData of stream) {
        const data = rawData as Record<string, string>;
        processed++;

        // Apply mappings
        const row: Partial<ParsedContactRow> = { customFields: {} };

        for (const [csvHeader, contactField] of Object.entries(mappings)) {
          const rawValue = data[csvHeader]?.trim();
          if (!rawValue) continue;

          if (contactField === "email") {
            row.email = rawValue.toLowerCase();
          } else if (contactField === "firstName") {
            row.firstName = rawValue;
          } else if (contactField === "lastName") {
            row.lastName = rawValue;
          } else if (contactField === "phone") {
            row.phone = rawValue;
          } else if (contactField === "company") {
            row.company = rawValue;
          } else if (
            contactField === "status" &&
            ["SUBSCRIBED", "UNSUBSCRIBED", "PENDING"].includes(
              rawValue.toUpperCase(),
            )
          ) {
            row.status = rawValue.toUpperCase() as ContactStatus;
          } else if (contactField.startsWith("customFields.")) {
            const key = contactField.slice("customFields.".length).trim();
            if (key) {
              row.customFields![key] = rawValue;
            }
          } else if (contactField) {
            row.customFields![contactField] = rawValue;
          }
        }

        if (!row.email || !EMAIL_REGEX.test(row.email)) {
          invalid++;
          if (errors.length < 100) {
            errors.push({
              row: processed,
              error: row.email
                ? `Invalid email format: ${row.email}`
                : "Missing or empty email",
            });
          }
        } else if (seenEmails.has(row.email)) {
          invalid++;
          if (errors.length < 100) {
            errors.push({
              row: processed,
              error: `Duplicate email in CSV: ${row.email}`,
            });
          }
        } else {
          seenEmails.add(row.email);
          valid++;
          chunk.push(row as ParsedContactRow);
        }

        if (chunk.length >= CHUNK_SIZE) {
          const chunkResult = await this.processChunk(
            accountId,
            chunk,
            jobExtras,
            errors,
            processed,
          );
          invalid += chunkResult.suppressedSkipped;
          valid -= chunkResult.suppressedSkipped;
          chunk = [];

          // Update progress in database
          await prisma.importJob.update({
            where: { id: jobId },
            data: { processed, valid: Math.max(0, valid), invalid },
          });
        }
      }

      // Process any remaining items in the last chunk
      if (chunk.length > 0) {
        const chunkResult = await this.processChunk(
          accountId,
          chunk,
          jobExtras,
          errors,
          processed,
        );
        invalid += chunkResult.suppressedSkipped;
        valid -= chunkResult.suppressedSkipped;
      }

      await prisma.importJob.update({
        where: { id: jobId },
        data: {
          status: "COMPLETED",
          totalRows: processed,
          processed,
          valid: Math.max(0, valid),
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
    chunk: ParsedContactRow[],
    opts: { listIds?: string[]; tagIds?: string[]; updateExisting?: boolean },
    errors: Array<{ row: number; error: string }>,
    currentRow: number,
  ): Promise<{ suppressedSkipped: number }> {
    const emails = chunk.map((c) => c.email).filter(Boolean);
    if (emails.length === 0) return { suppressedSkipped: 0 };

    const [suppressedRecords, existingContacts] = await Promise.all([
      prisma.suppressionRecord.findMany({
        where: { accountId, email: { in: emails }, active: true },
        select: { email: true },
      }),
      prisma.contact.findMany({
        where: { accountId, email: { in: emails }, deletedAt: null },
        select: { id: true, email: true, customFields: true },
      }),
    ]);

    const suppressedEmails = new Set(
      suppressedRecords.map((s) => s.email.toLowerCase()),
    );
    const existingByEmail = new Map(
      existingContacts.map((c) => [c.email.toLowerCase(), c]),
    );

    let suppressedSkipped = 0;
    const toInsert: Prisma.ContactCreateManyInput[] = [];
    const targetContactIds: string[] = [];

    for (const row of chunk) {
      if (suppressedEmails.has(row.email)) {
        suppressedSkipped++;
        if (errors.length < 100) {
          errors.push({
            row: currentRow,
            error: `Skipped suppressed email: ${row.email}`,
          });
        }
        continue;
      }

      const existing = existingByEmail.get(row.email);
      if (existing) {
        targetContactIds.push(existing.id);
        if (opts.updateExisting) {
          const mergedCustomFields = {
            ...((existing.customFields &&
            typeof existing.customFields === "object" &&
            !Array.isArray(existing.customFields)
              ? existing.customFields
              : {}) as Record<string, unknown>),
            ...(row.customFields || {}),
          };
          await prisma.contact.update({
            where: { id: existing.id },
            data: {
              ...(row.firstName ? { firstName: row.firstName } : {}),
              ...(row.lastName ? { lastName: row.lastName } : {}),
              ...(row.phone ? { phone: row.phone } : {}),
              ...(row.company ? { company: row.company } : {}),
              ...(Object.keys(mergedCustomFields).length > 0
                ? {
                    customFields:
                      mergedCustomFields as unknown as Prisma.InputJsonValue,
                  }
                : {}),
            },
          });
        }
        continue;
      }

      toInsert.push({
        accountId,
        email: row.email,
        firstName: row.firstName || null,
        lastName: row.lastName || null,
        phone: row.phone || null,
        company: row.company || null,
        status: row.status || "SUBSCRIBED",
        consentSource: "csv_import",
        consentAt: new Date(),
        ...(row.customFields && Object.keys(row.customFields).length > 0
          ? {
              customFields:
                row.customFields as unknown as Prisma.InputJsonValue,
            }
          : {}),
      });
    }

    if (toInsert.length > 0) {
      await prisma.contact.createMany({
        data: toInsert,
        skipDuplicates: true,
      });

      if ((opts.listIds && opts.listIds.length > 0) || (opts.tagIds && opts.tagIds.length > 0)) {
        const insertedEmails = toInsert.map((c) => c.email);
        const inserted = await prisma.contact.findMany({
          where: { accountId, email: { in: insertedEmails }, deletedAt: null },
          select: { id: true },
        });
        targetContactIds.push(...inserted.map((c) => c.id));
      }
    }

    if (targetContactIds.length > 0) {
      if (opts.listIds && opts.listIds.length > 0) {
        const listLinks = opts.listIds.flatMap((listId) =>
          targetContactIds.map((contactId) => ({ contactId, listId })),
        );
        await prisma.contactList.createMany({
          data: listLinks,
          skipDuplicates: true,
        });
      }
      if (opts.tagIds && opts.tagIds.length > 0) {
        const tagLinks = opts.tagIds.flatMap((tagId) =>
          targetContactIds.map((contactId) => ({ contactId, tagId })),
        );
        await prisma.contactTag.createMany({
          data: tagLinks,
          skipDuplicates: true,
        });
      }
    }

    return { suppressedSkipped };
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
