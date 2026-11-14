import * as crypto from "crypto";
import type {
  EmailProviderType,
  AwsSesCredentials,
  SmtpCredentials,
  MaskedAwsSesCredentials,
  MaskedSmtpCredentials,
} from "../types";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // Standard 96-bit IV for AES-GCM
const DEFAULT_DEV_KEY =
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

/**
 * Resolves a 32-byte (256-bit) Buffer key from input or environment.
 */
function resolveKeyBuffer(customKey?: string): Buffer {
  const keyString =
    customKey ||
    process.env.APP_ENCRYPTION_KEY ||
    process.env.ENCRYPTION_KEY ||
    (process.env.NODE_ENV !== "production" ? DEFAULT_DEV_KEY : undefined);

  if (!keyString) {
    throw new Error(
      "Encryption key not found. Please set APP_ENCRYPTION_KEY in your environment.",
    );
  }

  // If 64 hex characters (32 bytes hex-encoded)
  if (/^[0-9a-fA-F]{64}$/.test(keyString)) {
    return Buffer.from(keyString, "hex");
  }

  // If already 32 bytes UTF-8
  const utf8Buffer = Buffer.from(keyString, "utf8");
  if (utf8Buffer.length === 32) {
    return utf8Buffer;
  }

  // Otherwise, derive a 32-byte key via SHA-256
  return crypto.createHash("sha256").update(keyString).digest();
}

/**
 * Encrypts an object/credentials using AES-256-GCM authenticated encryption.
 * Output format: `ivHex:authTagHex:encryptedHex`
 */
export function encryptCredentials(
  data: Record<string, unknown> | object,
  customKey?: string,
): string {
  const keyBuffer = resolveKeyBuffer(customKey);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, keyBuffer, iv);

  const plaintext = typeof data === "string" ? data : JSON.stringify(data);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypts raw AES-256-GCM ciphertext buffers using a resolved 32-byte key.
 */
function decryptPayloadWithKey(
  iv: Buffer,
  authTag: Buffer,
  encrypted: Buffer,
  keyBuffer: Buffer,
): string {
  const decipher = crypto.createDecipheriv(ALGORITHM, keyBuffer, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]).toString("utf8");
}

/**
 * Decrypts an AES-256-GCM encrypted payload and parses JSON.
 */
export function decryptCredentials<T = Record<string, unknown>>(
  encryptedPayload: string,
  customKey?: string,
): T {
  if (!encryptedPayload || typeof encryptedPayload !== "string") {
    throw new Error("Invalid encrypted payload");
  }

  const parts = encryptedPayload.split(":");
  if (parts.length !== 3) {
    throw new Error(
      "Malformed encrypted payload. Expected format: iv:authTag:ciphertext",
    );
  }

  const ivHex = parts[0];
  const authTagHex = parts[1];
  const encryptedHex = parts[2];

  if (!ivHex || !authTagHex || !encryptedHex) {
    throw new Error(
      "Malformed encrypted payload. Missing iv, authTag, or ciphertext",
    );
  }

  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const encrypted = Buffer.from(encryptedHex, "hex");

  let decrypted: string;
  try {
    decrypted = decryptPayloadWithKey(
      iv,
      authTag,
      encrypted,
      resolveKeyBuffer(customKey),
    );
  } catch (primaryError) {
    if (customKey) {
      throw primaryError;
    }

    const fallbackKeys = [
      process.env.PREVIOUS_ENCRYPTION_KEY,
      process.env.NODE_ENV !== "production" ? DEFAULT_DEV_KEY : undefined,
    ].filter((k): k is string => Boolean(k));

    let fallbackDecrypted: string | null = null;
    for (const candidate of fallbackKeys) {
      try {
        fallbackDecrypted = decryptPayloadWithKey(
          iv,
          authTag,
          encrypted,
          resolveKeyBuffer(candidate),
        );
        break;
      } catch {
        // Try next fallback key
      }
    }

    if (fallbackDecrypted === null) {
      throw primaryError;
    }
    decrypted = fallbackDecrypted;
  }

  try {
    return JSON.parse(decrypted) as T;
  } catch {
    return decrypted as unknown as T;
  }
}

/**
 * Masks sensitive fields (passwords, secret keys) for secure API presentation.
 */
export function maskCredentials(
  type: "AWS_SES",
  credentials: Record<string, unknown>,
): MaskedAwsSesCredentials;
export function maskCredentials(
  type: "SMTP",
  credentials: Record<string, unknown>,
): MaskedSmtpCredentials;
export function maskCredentials(
  type: EmailProviderType,
  credentials: Record<string, unknown>,
): MaskedAwsSesCredentials | MaskedSmtpCredentials;
export function maskCredentials(
  type: EmailProviderType,
  credentials: Record<string, unknown>,
): MaskedAwsSesCredentials | MaskedSmtpCredentials {
  if (type === "AWS_SES") {
    const creds = credentials as unknown as AwsSesCredentials;
    return {
      region: creds.region || "",
      accessKeyId: creds.accessKeyId || "",
      secretAccessKey: creds.secretAccessKey ? "••••••••" : "",
      configurationSet: creds.configurationSet,
      endpointOverride: creds.endpointOverride,
    };
  }

  if (type === "SMTP") {
    const creds = credentials as unknown as SmtpCredentials;
    return {
      host: creds.host || "",
      port: creds.port || 587,
      username: creds.username || "",
      hasPassword: Boolean(creds.password),
      secure: creds.secure,
      ignoreTls: creds.ignoreTls,
    };
  }

  return credentials as any;
}
