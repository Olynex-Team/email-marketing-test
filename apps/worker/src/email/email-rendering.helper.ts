import { formatSenderAddress } from "@repo/email";

export interface ComplianceSettingsLike {
  organizationName?: string | null;
  address?: string | null;
  billingEmail?: string | null;
  emailFooterHtml?: string | null;
  emailFooterText?: string | null;
  customTrackingDomain?: string | null;
}

/**
 * Escapes minimal HTML special characters inside plain-text metadata fields.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Resolves the public HTTP(S) base URL used for open pixels, click redirects,
 * and RFC 8058 one-click unsubscribe headers.
 */
export function resolveTrackingBaseUrl(
  settings?: ComplianceSettingsLike | null,
): string {
  const raw =
    settings?.customTrackingDomain?.trim() ||
    process.env.API_URL?.trim() ||
    process.env.TRACKING_BASE_URL?.trim() ||
    "http://localhost:4000";
  return raw.startsWith("http://") || raw.startsWith("https://")
    ? raw.replace(/\/+$/, "")
    : `https://${raw.replace(/\/+$/, "")}`;
}

/**
 * Resolves a fallback sender address when an account has not yet created a
 * verified SenderIdentity, throwing rather than fabricating a fake address.
 */
export function resolveFallbackFromAddress(
  accountId: string,
  settings?: ComplianceSettingsLike | null,
): string {
  const email = (
    (settings as { organizationEmail?: string | null } | null)?.organizationEmail ||
    settings?.billingEmail ||
    ""
  ).trim();

  if (!email) {
    throw new Error(
      `No verified sender identity or account sender email configured for account ${accountId}. Please verify a sender identity in Settings.`,
    );
  }

  return typeof formatSenderAddress === "function"
    ? formatSenderAddress(settings?.organizationName || undefined, email)
    : settings?.organizationName
      ? `"${settings.organizationName}" <${email}>`
      : email;
}

/**
 * Builds an RFC / CAN-SPAM / GDPR compliant footer HTML snippet including
 * sender identity/address, workspace footer notice, and unsubscribe link.
 */
export function buildComplianceFooterHtml(
  settings: ComplianceSettingsLike | null | undefined,
  unsubscribeUrl: string,
): string {
  const parts: string[] = [];

  if (settings?.emailFooterHtml?.trim()) {
    parts.push(settings.emailFooterHtml.trim());
  } else {
    if (settings?.organizationName?.trim()) {
      parts.push(`<strong>${escapeHtml(settings.organizationName.trim())}</strong>`);
    }
    if (settings?.address?.trim()) {
      parts.push(escapeHtml(settings.address.trim()));
    }
    if (settings?.emailFooterText?.trim()) {
      parts.push(escapeHtml(settings.emailFooterText.trim()));
    }
  }

  const unsubLink = `<a href="${unsubscribeUrl}" style="color:#4f46e5;text-decoration:underline;">Unsubscribe</a>`;
  const body = parts.length > 0 ? `${parts.join(" &middot; ")}<br/>` : "";

  return `<div style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb;font-size:12px;line-height:1.5;color:#6b7280;text-align:center;">${body}You received this email because you subscribed to updates. ${unsubLink}</div>`;
}
