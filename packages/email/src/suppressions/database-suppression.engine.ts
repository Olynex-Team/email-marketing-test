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
}
