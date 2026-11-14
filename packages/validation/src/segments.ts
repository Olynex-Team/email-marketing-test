import { z } from "zod";

export const segmentConditionSchema = z.object({
  field: z.enum([
    "email",
    "firstName",
    "lastName",
    "company",
    "phone",
    "status",
    "list",
    "tag",
    "createdAt",
    "lastEngagedAt",
    "campaignActivity",
    "customField",
  ]),
  operator: z.enum([
    "EQUALS",
    "NOT_EQUALS",
    "CONTAINS",
    "NOT_CONTAINS",
    "STARTS_WITH",
    "ENDS_WITH",
    "IS_EMPTY",
    "IS_NOT_EMPTY",
    "IN_LIST",
    "NOT_IN_LIST",
    "HAS_TAG",
    "DOES_NOT_HAVE_TAG",
    "BEFORE",
    "AFTER",
    "WITHIN_LAST_DAYS",
    "OPENED_ANY",
    "CLICKED_ANY",
    "OPENED_CAMPAIGN",
    "NOT_OPENED_CAMPAIGN",
    "CLICKED_CAMPAIGN",
  ]),
  value: z.string().optional().default(""),
  customFieldKey: z.string().optional(),
});

export const segmentRulesSchema = z.object({
  matchType: z.enum(["AND", "OR"]).default("AND"),
  conditions: z
    .array(segmentConditionSchema)
    .min(1, "At least one rule condition is required"),
});

export const createSegmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Segment name is required")
    .max(100, "Segment name must be less than 100 characters"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be less than 500 characters")
    .optional()
    .nullable(),
  rules: segmentRulesSchema,
});

export const updateSegmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Segment name is required")
    .max(100, "Segment name must be less than 100 characters")
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description must be less than 500 characters")
    .optional()
    .nullable(),
  rules: segmentRulesSchema.optional(),
  status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
});

export const querySegmentsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
  status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
});

export const previewSegmentRulesSchema = z.object({
  rules: segmentRulesSchema,
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
});

export const querySegmentContactsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
});

export type SegmentCondition = z.infer<typeof segmentConditionSchema>;
export type SegmentRules = z.infer<typeof segmentRulesSchema>;
export type CreateSegmentInput = z.infer<typeof createSegmentSchema>;
export type UpdateSegmentInput = z.infer<typeof updateSegmentSchema>;
export type QuerySegmentsInput = z.infer<typeof querySegmentsSchema>;
export type PreviewSegmentRulesInput = z.infer<
  typeof previewSegmentRulesSchema
>;
export type QuerySegmentContactsInput = z.infer<
  typeof querySegmentContactsSchema
>;

export type CreateSegmentDto = CreateSegmentInput;
export type UpdateSegmentDto = UpdateSegmentInput;
export type QuerySegmentsDto = QuerySegmentsInput;
export type PreviewSegmentRulesDto = PreviewSegmentRulesInput;
export type QuerySegmentContactsDto = QuerySegmentContactsInput;
