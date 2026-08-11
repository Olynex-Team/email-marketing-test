import * as crypto from "crypto";

export class HmacUtil {
  /**
   * Generates a Stripe-compatible HMAC-SHA256 signature for a webhook payload.
   * Format: t=<timestamp>,v1=<signature>
   *
   * @param payload The canonical JSON payload object
   * @param secret The plaintext webhook secret
   * @param timestamp Optional unix timestamp (seconds). If not provided, generates a new one.
   * @returns The complete signature header value
   */
  static generateSignature(
    payload: unknown,
    secret: string,
    timestamp: number = Math.floor(Date.now() / 1000),
  ): string {
    const jsonPayload = JSON.stringify(payload);
    const canonicalString = `${timestamp}.${jsonPayload}`;

    const signature = crypto
      .createHmac("sha256", secret)
      .update(canonicalString, "utf8")
      .digest("hex")
      .toLowerCase();

    return `t=${timestamp},v1=${signature}`;
  }
}
