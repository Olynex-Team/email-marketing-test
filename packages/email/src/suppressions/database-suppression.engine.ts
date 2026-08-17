import { PrismaClient } from "@repo/database";
import { SuppressionEngine } from "./suppression.engine.interface";
import { Injectable } from "@nestjs/common";

@Injectable()
export class DatabaseSuppressionEngine implements SuppressionEngine {
  constructor(private readonly prisma: PrismaClient) {}

  async getSuppressedEmails(
    accountId: string,
    emails: string[],
  ): Promise<Set<string>> {
    if (emails.length === 0) {
      return new Set();
    }

    const normalizedEmails = emails.map((e) => e.toLowerCase().trim());

    const suppressions = await this.prisma.suppressionRecord.findMany({
      where: {
        accountId,
        email: {
          in: normalizedEmails,
        },
        active: true,
      },
      select: {
        email: true,
      },
    });

    return new Set(suppressions.map((s) => s.email.toLowerCase().trim()));
  }

  async getWorkspaceSuppressions(accountId: string): Promise<Set<string>> {
    const suppressions = await this.prisma.suppressionRecord.findMany({
      where: {
        accountId,
        active: true,
      },
      select: {
        email: true,
      },
    });
    return new Set(suppressions.map((s) => s.email.toLowerCase().trim()));
  }

  async addSuppression(
    accountId: string,
    email: string,
    reason: string,
    source: string,
    contactId?: string | null,
  ): Promise<void> {
    const normalizedEmail = email.toLowerCase().trim();

    // Check if it already exists to be idempotent
    const existing = await this.prisma.suppressionRecord.findFirst({
      where: {
        accountId,
        email: normalizedEmail,
      },
    });

    if (existing) {
      if (!existing.active) {
        await this.prisma.suppressionRecord.update({
          where: { id: existing.id },
          data: {
            active: true,
            reason: reason as any,
            source: source as any,
            contactId: contactId || existing.contactId,
            suppressedAt: new Date(),
          },
        });
      }
      return;
    }

    await this.prisma.suppressionRecord.create({
      data: {
        accountId,
        email: normalizedEmail,
        reason: reason as any,
        source: source as any,
        contactId,
        active: true,
      },
    });
  }
}
