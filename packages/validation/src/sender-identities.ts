import { z } from "zod";

export const senderIdentityStatusEnum = z.enum([
  "PENDING",
  "VERIFIED",
  "FAILED",
  "DISABLED",
]);

export const createSenderIdentitySchema = z.object({
  name: z
    .string()
    .min(1, "Sender name is required")
    .max(100, "Sender name must be at most 100 characters")
    .trim(),
  email: z
    .string()
    .email("Invalid email address format")
    .max(255, "Email address must be at most 255 characters")
    .toLowerCase()
    .trim(),
  replyTo: z
    .string()
    .email("Invalid reply-to email address format")
    .max(255, "Reply-To address must be at most 255 characters")
    .toLowerCase()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((val) => (val === "" ? undefined : val)),
  providerId: z.string().min(1, "Email provider is required"),
  isDefault: z.boolean().optional().default(false),
});

export const updateSenderIdentitySchema = z.object({
  name: z
    .string()
    .min(1, "Sender name cannot be empty")
    .max(100, "Sender name must be at most 100 characters")
    .trim()
    .optional(),
  replyTo: z
    .string()
    .email("Invalid reply-to email address format")
    .max(255, "Reply-To address must be at most 255 characters")
    .toLowerCase()
    .trim()
    .nullable()
    .optional()
    .or(z.literal(""))
    .transform((val) => (val === "" ? null : val)),
  providerId: z.string().min(1, "Email provider cannot be empty").optional(),
  isDefault: z.boolean().optional(),
  status: senderIdentityStatusEnum.optional(),
});

export const querySenderIdentitiesSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  search: z.string().optional(),
  status: senderIdentityStatusEnum.optional(),
  providerId: z.string().optional(),
});

export const testSenderIdentitySchema = z.object({
  testEmail: z
    .string()
    .email("Invalid recipient email address")
    .toLowerCase()
    .trim(),
  subject: z.string().max(200).optional(),
});

export type SenderIdentityStatus = z.infer<typeof senderIdentityStatusEnum>;
export type CreateSenderIdentityDto = z.input<
  typeof createSenderIdentitySchema
>;
export type UpdateSenderIdentityDto = z.input<
  typeof updateSenderIdentitySchema
>;
export type QuerySenderIdentitiesDto = z.input<
  typeof querySenderIdentitiesSchema
>;
export type TestSenderIdentityDto = z.input<typeof testSenderIdentitySchema>;
