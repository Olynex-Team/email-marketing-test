import * as cheerio from "cheerio";
import { TrackingTokenGenerator } from "./tracking-token.generator";
import { PrismaClient } from "@repo/database";

export interface RewriteContext {
  accountId: string;
  contactId?: string;
  transactionalEmailId?: string;
  campaignId?: string;
  campaignRecipientId?: string;
  senderIdentityId?: string;
  providerId?: string;
}

export class LinkRewriteService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly tokenGenerator: TrackingTokenGenerator,
  ) {}

  /**
   * Processes email HTML content:
   * 1. Rewrites <a> tags for click tracking.
   * 2. Injects an open tracking pixel (if enabled).
   *
   * Returns the modified HTML.
   */
  async processEmailContent(
    html: string,
    context: RewriteContext,
    options: {
      trackOpens: boolean;
      trackClicks: boolean;
      trackingBaseUrl: string; // The fully resolved domain (e.g., https://track.example.com)
    },
  ): Promise<string> {
    if (!options.trackOpens && !options.trackClicks) {
      return html;
    }

    const $ = cheerio.load(html);
    const tokensToCreate: any[] = [];
    const now = new Date();

    // 1. Process Click Tracking
    if (options.trackClicks) {
      const links = $("a");
      links.each((index, element) => {
        const href = $(element).attr("href");
        const noTrack = $(element).attr("data-no-track");

        if (
          !href ||
          noTrack === "true" ||
          href.startsWith("mailto:") ||
          href.startsWith("tel:") ||
          href.startsWith("#") ||
          href.includes("unsubscribe")
        ) {
          return; // Skip non-trackable links
        }

        const signedToken = this.tokenGenerator.generateOpaqueToken();

        tokensToCreate.push({
          token: signedToken.id, // Store only the ID in the DB
          type: "CLICK",
          accountId: context.accountId,
          campaignId: context.campaignId || null,
          campaignRecipientId: context.campaignRecipientId || null,
          contactId: context.contactId || null,
          transactionalEmailId: context.transactionalEmailId || null,
          senderIdentityId: context.senderIdentityId || null,
          providerId: context.providerId || null,
          targetUrl: href,
          metadata: { linkIndex: index },
          createdAt: now,
        });

        // Replace href with tracking URL (using full token)
        $(element).attr(
          "href",
          `${options.trackingBaseUrl}/track/c/${signedToken.token}`,
        );
      });
    }

    // 2. Process Open Tracking
    if (options.trackOpens) {
      const signedToken = this.tokenGenerator.generateOpaqueToken();

      tokensToCreate.push({
        token: signedToken.id,
        type: "OPEN",
        accountId: context.accountId,
        campaignId: context.campaignId || null,
        campaignRecipientId: context.campaignRecipientId || null,
        contactId: context.contactId || null,
        transactionalEmailId: context.transactionalEmailId || null,
        senderIdentityId: context.senderIdentityId || null,
        providerId: context.providerId || null,
        targetUrl: null,
        createdAt: now,
      });

      const pixelUrl = `${options.trackingBaseUrl}/track/o/${signedToken.token}`;
      // Use standard 1x1 dimensions instead of display:none to avoid spam/proxy filters.
      const pixelHtml = `<img src="${pixelUrl}" width="1" height="1" border="0" alt="" style="width:1px;height:1px;border:0;margin:0;padding:0;opacity:0;" />`;

      // Inject pixel right before </body> if present, else append
      if ($("body").length > 0) {
        $("body").append(pixelHtml);
      } else {
        $.root().append(pixelHtml);
      }
    }

    // 3. Batch Create Tokens
    if (tokensToCreate.length > 0) {
      await (this.prisma as any).trackingToken.createMany({
        data: tokensToCreate,
      });
    }

    return $.html();
  }
}
