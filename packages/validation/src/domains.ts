import { z } from "zod";

// Basic domain validation regex (no protocol, no paths, valid TLD)
export const domainSchema = z
  .string()
  .min(3, "Domain is too short")
  .max(253, "Domain is too long")
  .regex(
    /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/,
    "Invalid domain format",
  )
  .transform((val) => val.trim().toLowerCase());

// We use z.enum instead of Prisma's nativeEnum to avoid importing Prisma client into the frontend bundle
export const DomainPurposeEnum = z.enum(["SENDING", "TRACKING", "MAIL_FROM"]);

export const createDomainSchema = z.object({
  domain: domainSchema,
  purposes: z
    .array(DomainPurposeEnum)
    .min(1, "At least one purpose is required"),
  providerId: z.string().cuid("Invalid provider ID").optional(),
});

export type CreateDomainInput = z.infer<typeof createDomainSchema>;

export const updateDomainSchema = z.object({
  purposes: z
    .array(DomainPurposeEnum)
    .min(1, "At least one purpose is required")
    .optional(),
  providerId: z.string().cuid("Invalid provider ID").optional().nullable(),
});

export type UpdateDomainInput = z.infer<typeof updateDomainSchema>;
