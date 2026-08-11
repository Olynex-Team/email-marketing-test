import { z } from "zod";

export const emailProviderTypeSchema = z.enum(["AWS_SES", "SMTP"]);
export type EmailProviderTypeDto = z.infer<typeof emailProviderTypeSchema>;

export const emailProviderStatusSchema = z.enum([
  "ACTIVE",
  "DISABLED",
  "ERROR",
]);
export type EmailProviderStatusDto = z.infer<typeof emailProviderStatusSchema>;

export const awsSesCredentialsSchema = z.object({
  region: z.string().min(1, "Region is required"),
  accessKeyId: z.string().min(1, "Access Key ID is required"),
  secretAccessKey: z.string().min(1, "Secret Access Key is required"),
  configurationSet: z.string().optional(),
  endpointOverride: z.string().optional(),
});
export type AwsSesCredentialsDto = z.infer<typeof awsSesCredentialsSchema>;

export const smtpCredentialsSchema = z.object({
  host: z.string().min(1, "Host is required"),
  port: z.coerce.number().int().min(1).max(65535, "Invalid port number"),
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  secure: z.boolean().optional(),
  ignoreTls: z.boolean().optional(),
});
export type SmtpCredentialsDto = z.infer<typeof smtpCredentialsSchema>;

export const createEmailProviderSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(100, "Name cannot exceed 100 characters"),
  type: emailProviderTypeSchema,
  credentials: z.record(z.string(), z.unknown()),
  isDefault: z.boolean().optional().default(false),
});
export type CreateEmailProviderDto = z.infer<typeof createEmailProviderSchema>;

export const updateEmailProviderSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  credentials: z.record(z.string(), z.unknown()).optional(),
  isDefault: z.boolean().optional(),
  status: emailProviderStatusSchema.optional(),
});
export type UpdateEmailProviderDto = z.infer<typeof updateEmailProviderSchema>;

export const queryEmailProvidersSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  search: z.string().optional(),
  status: emailProviderStatusSchema.optional(),
  type: emailProviderTypeSchema.optional(),
});
export type QueryEmailProvidersDto = z.infer<typeof queryEmailProvidersSchema>;

export const testEmailProviderSchema = z.object({
  recipientEmail: z.string().email().optional(),
});
export type TestEmailProviderDto = z.infer<typeof testEmailProviderSchema>;
