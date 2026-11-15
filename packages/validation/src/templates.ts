import { z } from "zod";
import { builderContentSchema } from "./builder";

export const templateTypeSchema = z.enum(["HTML", "BUILDER"]);
export const templateStatusSchema = z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]);

export const createTemplateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Template name is required")
    .max(150, "Template name must be less than 150 characters"),
  subject: z
    .string()
    .trim()
    .min(1, "Subject line is required")
    .max(998, "Subject must be less than 998 characters"),
  previewText: z
    .string()
    .trim()
    .max(200, "Preview text must be less than 200 characters")
    .optional()
    .nullable(),
  content: z
    .string()
    .min(1, "Email content is required")
    .max(500_000, "Content must be less than 500,000 characters"),
  textContent: z.string().max(250_000).optional().nullable(),
  builderContent: builderContentSchema.optional().nullable(),
  type: templateTypeSchema.default("HTML"),
});

export const updateTemplateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Template name is required")
    .max(150, "Template name must be less than 150 characters")
    .optional(),
  subject: z
    .string()
    .trim()
    .min(1, "Subject line is required")
    .max(998, "Subject must be less than 998 characters")
    .optional(),
  previewText: z
    .string()
    .trim()
    .max(200, "Preview text must be less than 200 characters")
    .optional()
    .nullable(),
  content: z
    .string()
    .min(1, "Email content is required")
    .max(500_000, "Content must be less than 500,000 characters")
    .optional(),
  textContent: z.string().max(250_000).optional().nullable(),
  builderContent: builderContentSchema.optional().nullable(),
  status: templateStatusSchema.optional(),
});

export const createTemplateFromPresetSchema = z.object({
  presetId: z.string().trim().min(1, "Preset ID is required"),
  name: z
    .string()
    .trim()
    .min(1, "Template name must not be empty")
    .max(150, "Template name must be less than 150 characters")
    .optional(),
  status: templateStatusSchema.default("DRAFT"),
});

export const sendTemplateTestEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid recipient email address")
    .toLowerCase(),
  subject: z.string().trim().max(998).optional(),
  previewText: z.string().trim().max(200).optional().nullable(),
  htmlContent: z.string().max(500_000).optional(),
});

export const queryTemplatesSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
  status: templateStatusSchema.optional(),
  type: templateTypeSchema.optional(),
  includeContent: z.coerce.boolean().optional(),
});

export type TemplateType = z.infer<typeof templateTypeSchema>;
export type TemplateStatus = z.infer<typeof templateStatusSchema>;
export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;
export type CreateTemplateFromPresetInput = z.infer<
  typeof createTemplateFromPresetSchema
>;
export type SendTemplateTestEmailInput = z.infer<
  typeof sendTemplateTestEmailSchema
>;
export type QueryTemplatesInput = z.infer<typeof queryTemplatesSchema>;

export type CreateTemplateDto = CreateTemplateInput;
export type UpdateTemplateDto = UpdateTemplateInput;
export type CreateTemplateFromPresetDto = CreateTemplateFromPresetInput;
export type SendTemplateTestEmailDto = SendTemplateTestEmailInput;
export type QueryTemplatesDto = QueryTemplatesInput;
