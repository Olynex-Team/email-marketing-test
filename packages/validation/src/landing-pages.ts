import { z } from "zod";
import { builderContentSchema } from "./builder";

export const createLandingPageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Landing page name is required")
    .max(100, "Landing page name must be less than 100 characters"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(100, "Slug must be less than 100 characters")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug can only contain lowercase letters, numbers, and hyphens",
    ),
  description: z
    .string()
    .trim()
    .max(500, "Description must be less than 500 characters")
    .optional()
    .nullable(),
});

export const updateLandingPageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Landing page name is required")
    .max(100, "Landing page name must be less than 100 characters")
    .optional(),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(100, "Slug must be less than 100 characters")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug can only contain lowercase letters, numbers, and hyphens",
    )
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description must be less than 500 characters")
    .optional()
    .nullable(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  seo: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
      ogImage: z.string().optional(),
      keywords: z.string().optional(),
    })
    .optional(),
  branding: z
    .object({
      logo: z.string().optional(),
      primaryColor: z.string().optional(),
      fontFamily: z.string().optional(),
    })
    .optional(),
});

export const updateLandingPageBuilderSchema = z.object({
  builderContent: builderContentSchema,
});

export const queryLandingPagesSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
});

export type CreateLandingPageInput = z.infer<typeof createLandingPageSchema>;
export type UpdateLandingPageInput = z.infer<typeof updateLandingPageSchema>;
export type UpdateLandingPageBuilderInput = z.infer<
  typeof updateLandingPageBuilderSchema
>;
export type QueryLandingPagesInput = z.infer<typeof queryLandingPagesSchema>;

export type CreateLandingPageDto = CreateLandingPageInput;
export type UpdateLandingPageDto = UpdateLandingPageInput;
export type UpdateLandingPageBuilderDto = UpdateLandingPageBuilderInput;
export type QueryLandingPagesDto = QueryLandingPagesInput;
