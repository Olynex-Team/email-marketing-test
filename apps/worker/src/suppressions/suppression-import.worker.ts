import { Injectable, Logger } from "@nestjs/common";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import * as fs from "fs";
import { Readable } from "stream";
import csvParser from "csv-parser";
import { prisma, SuppressionReason, SuppressionSource } from "@repo/database";
import {
  SUPPRESSION_IMPORT_QUEUE_NAME,
  SuppressionJobActions,
  SuppressionImportPayload,
} from "@repo/queue";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_REASONS = new Set<string>([
  "UNSUBSCRIBED",
  "HARD_BOUNCE",
  "COMPLAINT",
  "SOFT_BOUNCE_THRESHOLD",
  "MANUAL",
]);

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

  private async openCsvStream(sourceUrl: string): Promise<{
    stream: NodeJS.ReadableStream;
    isLocalTemp: boolean;
  }> {
    if (sourceUrl.startsWith("data:")) {
      const commaIdx = sourceUrl.indexOf(",");
      const meta = commaIdx >= 0 ? sourceUrl.slice(0, commaIdx) : "";
      const body = commaIdx >= 0 ? sourceUrl.slice(commaIdx + 1) : "";
      const rawBuffer = meta.includes(";base64")
        ? Buffer.from(body, "base64")
        : Buffer.from(decodeURIComponent(body), "utf8");
      return { stream: Readable.from(rawBuffer), isLocalTemp: false };
    }

    if (/^https?:\/\//i.test(sourceUrl)) {
      const response = await fetch(sourceUrl);
      if (!response.ok) {
        throw new Error(
          `Failed to download suppression CSV (${response.status} ${response.statusText})`,
        );
      }
      const csvText = await response.text();
      return { stream: Readable.from(Buffer.from(csvText, "utf8")), isLocalTemp: false };
    }

    if (!fs.existsSync(sourceUrl)) {
      throw new Error(`Suppression CSV file not found: ${sourceUrl}`);
    }
    return { stream: fs.createReadStream(sourceUrl), isLocalTemp: true };
  }

  private async handleProcessImport(payload: SuppressionImportPayload) {
    const { accountId, fileUrl, mapping = {}, source } = payload;
    this.logger.log(
      `Parsing suppression CSV from ${fileUrl.slice(0, 120)} for account ${accountId}`,
    );

    const { stream, isLocalTemp } = await this.openCsvStream(fileUrl);
    const parsedStream = stream.pipe(csvParser());

    const emailCol =
      Object.entries(mapping).find(([, target]) => target === "email")?.[0] ||
      "email";
    const reasonCol =
      Object.entries(mapping).find(([, target]) => target === "reason")?.[0] ||
      "reason";
    const notesCol =
      Object.entries(mapping).find(([, target]) => target === "notes")?.[0] ||
      "notes";

    let processedCount = 0;
    let skippedCount = 0;
    let invalidCount = 0;

    const batch: Array<{
      email: string;
      reason: SuppressionReason;
      notes?: string;
    }> = [];
    const seenEmails = new Set<string>();

    const flushBatch = async () => {
      if (batch.length === 0) return;
      const items = batch.splice(0, batch.length);
      const emails = items.map((i) => i.email);

      const [existingActive, matchingContacts] = await Promise.all([
        prisma.suppressionRecord.findMany({
          where: { accountId, email: { in: emails }, active: true },
          select: { email: true },
        }),
        prisma.contact.findMany({
          where: { accountId, email: { in: emails }, deletedAt: null },
          select: { id: true, email: true },
        }),
      ]);

      const activeSet = new Set(
        existingActive.map((e) => e.email.toLowerCase()),
      );
      const contactIdByEmail = new Map(
        matchingContacts.map((c) => [c.email.toLowerCase(), c.id]),
      );

      for (const item of items) {
        if (activeSet.has(item.email)) {
          skippedCount++;
          continue;
        }
        await prisma.suppressionRecord.create({
          data: {
            accountId,
            email: item.email,
            contactId: contactIdByEmail.get(item.email) || null,
            reason: item.reason,
            notes: item.notes || null,
            source: (source as SuppressionSource) || SuppressionSource.IMPORT,
            active: true,
          },
        });
        processedCount++;
      }
    };

    try {
      for await (const rawRow of parsedStream) {
        const row = rawRow as Record<string, string>;
        const rawEmail =
          row[emailCol] ?? row.email ?? row.Email ?? Object.values(row)[0];
        const normalizedEmail = rawEmail?.toLowerCase().trim();

        if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
          invalidCount++;
          continue;
        }
        if (seenEmails.has(normalizedEmail)) {
          skippedCount++;
          continue;
        }
        seenEmails.add(normalizedEmail);

        const rawReason = (row[reasonCol] ?? row.reason ?? "MANUAL")
          .toString()
          .toUpperCase()
          .trim();
        const reason = (
          VALID_REASONS.has(rawReason) ? rawReason : "MANUAL"
        ) as SuppressionReason;
        const notes = (row[notesCol] ?? row.notes)?.toString().trim();

        batch.push({ email: normalizedEmail, reason, notes });
        if (batch.length >= 250) {
          await flushBatch();
        }
      }

      await flushBatch();
    } finally {
      if (isLocalTemp) {
        fs.unlink(fileUrl, (err) => {
          if (err) {
            this.logger.warn(`Failed to delete temp suppression file ${fileUrl}`, err);
          }
        });
      }
    }

    this.logger.log(
      `Import finished. Processed: ${processedCount}, Skipped: ${skippedCount}, Invalid: ${invalidCount}`,
    );
    return { processedCount, skippedCount, invalidCount };
  }
}
