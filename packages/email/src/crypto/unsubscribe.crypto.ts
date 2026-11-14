import * as crypto from "crypto";

const ALGORITHM = "sha256";
const DEFAULT_DEV_SECRET = "unsubscribe-dev-secret-unsafe-1234567890";

/**
 * Resolves the secret specifically for Unsubscribe tokens.
 * Do not reuse APP_ENCRYPTION_KEY to prevent purpose confusion.
 */
function resolveUnsubscribeSecret(): Buffer {
  let secretString = process.env.UNSUBSCRIBE_TOKEN_SECRET;

  if (!secretString) {
    if (process.env.NODE_ENV === "development") {
      secretString = DEFAULT_DEV_SECRET;
    } else {
      throw new Error(
        "Unsubscribe token secret not found. Please set UNSUBSCRIBE_TOKEN_SECRET in your environment.",
      );
    }
  }

  return crypto.createHash("sha256").update(secretString).digest();
}

export interface UnsubscribeTokenPayload {
  purpose: "MARKETING_UNSUBSCRIBE";
  accountId: string;
  contactId: string;
  campaignId: string | null;
  exp: number; // Expiration timestamp in ms
}

/**
 * Generates a cryptographically secure HMAC token for unsubscription.
 */
export function generateUnsubscribeToken(
  accountId: string,
  contactId: string,
  campaignId: string | null = null,
): string {
  const secret = resolveUnsubscribeSecret();
  
  // Default expiration: 365 days so long-tail email readers can still unsubscribe cleanly
  const expirationMs = 365 * 24 * 60 * 60 * 1000;

  const payload: UnsubscribeTokenPayload = {
    purpose: "MARKETING_UNSUBSCRIBE",
    accountId,
    contactId,
    campaignId,
    exp: Date.now() + expirationMs,
  };

  const b64Payload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac(ALGORITHM, secret)
    .update(b64Payload)
    .digest("base64url");

  return `${b64Payload}.${signature}`;
}

/**
 * Verifies a token and extracts the payload.
 * Validates HMAC signature, expiration, and token purpose.
 */
export function verifyUnsubscribeToken(token: string): UnsubscribeTokenPayload {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    throw new Error("Invalid token format");
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    throw new Error("Invalid token format");
  }

  const b64Payload = parts[0] as string;
  const signature = parts[1] as string;
  const secret = resolveUnsubscribeSecret();

  const expectedSignature = crypto
    .createHmac(ALGORITHM, secret)
    .update(b64Payload)
    .digest("base64url");

  // Constant-time comparison to prevent timing attacks
  const signatureBuffer = Buffer.from(signature, "base64url");
  const expectedBuffer = Buffer.from(expectedSignature, "base64url");

  if (signatureBuffer.length !== expectedBuffer.length) {
    throw new Error("Invalid token signature");
  }

  if (!crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) {
    throw new Error("Invalid token signature");
  }

  let payload: Partial<UnsubscribeTokenPayload>;
  try {
    const jsonStr = Buffer.from(b64Payload, "base64url").toString("utf8");
    payload = JSON.parse(jsonStr);
  } catch {
    throw new Error("Invalid token payload format");
  }

  if (payload.purpose !== "MARKETING_UNSUBSCRIBE") {
    throw new Error("Invalid token purpose");
  }

  if (!payload.accountId || !payload.contactId) {
    throw new Error("Missing required token claims");
  }

  if (payload.exp && payload.exp < Date.now()) {
    throw new Error("Token has expired");
  }

  return payload as UnsubscribeTokenPayload;
}
