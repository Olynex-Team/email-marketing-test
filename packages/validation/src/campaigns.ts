import { z } from "zod";
import { templateTypeSchema } from "./templates";
import { builderContentSchema } from "./builder";

export const campaignStatusSchema = z.enum([
  "DRAFT",
  "READY",
  "SCHEDULED",
  "QUEUED",
  "SENDING",
  "PAUSED",
  "SENT",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
  "ARCHIVED",
]);

export const createCampaignSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Campaign name is required")
    .max(150, "Campaign name must be less than 150 characters"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be less than 500 characters")
    .optional()
    .nullable(),
  senderIdentityId: z.string().optional().nullable(),
});

export const updateCampaignSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Campaign name is required")
    .max(150, "Campaign name must be less than 150 characters")
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description must be less than 500 characters")
    .optional()
    .nullable(),
  status: campaignStatusSchema.optional(),
  senderIdentityId: z.string().optional().nullable(),
});

export const queryCampaignsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
  status: campaignStatusSchema.optional(),
});

export const deliveryStatusSchema = z.enum([
  "PENDING",
  "QUEUED",
  "SENDING",
  "SENT",
  "DELIVERED",
  "FAILED",
  "BOUNCED",
  "COMPLAINED",
  "UNSUBSCRIBED",
]);

export const queryCampaignRecipientsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.union([deliveryStatusSchema, z.literal("ALL")]).optional(),
  search: z.string().optional(),
});

export const retryCampaignSchema = z.object({
  recipientIds: z.array(z.string()).optional(),
});

export const audienceDefinitionSchema = z
  .object({
    listIds: z.array(z.string()).default([]),
    tagIds: z.array(z.string()).default([]),
    segmentIds: z.array(z.string()).default([]),
    exclusionListIds: z.array(z.string()).optional().default([]),
    exclusionTagIds: z.array(z.string()).optional().default([]),
    exclusionSegmentIds: z.array(z.string()).optional().default([]),
  })
  .refine(
    (data) =>
      (data.listIds?.length ?? 0) > 0 ||
      (data.tagIds?.length ?? 0) > 0 ||
      (data.segmentIds?.length ?? 0) > 0,
    {
      message:
        "At least one audience source (list, tag, or segment) must be selected",
    },
  );

export const updateCampaignAudienceSchema = audienceDefinitionSchema;

export const previewCampaignAudienceSchema = z.object({
  listIds: z.array(z.string()).optional().default([]),
  tagIds: z.array(z.string()).optional().default([]),
  segmentIds: z.array(z.string()).optional().default([]),
  exclusionListIds: z.array(z.string()).optional().default([]),
  exclusionTagIds: z.array(z.string()).optional().default([]),
  exclusionSegmentIds: z.array(z.string()).optional().default([]),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
});

export const updateCampaignContentSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(1, "Subject line is required")
    .max(998, "Subject must be less than 998 characters")
    .optional()
    .nullable(),
  previewText: z
    .string()
    .trim()
    .max(200, "Preview text must be less than 200 characters")
    .optional()
    .nullable(),
  builderContent: builderContentSchema.optional().nullable(),
  htmlContent: z.string().max(500_000).optional().nullable(),
  textContent: z.string().max(250_000).optional().nullable(),
  editorMode: templateTypeSchema.optional(),
});

export const selectCampaignTemplateSchema = z.object({
  templateId: z.string().optional().nullable(),
  isBlank: z.boolean().optional(),
});

export interface AudienceSnapshot {
  recipientCount: number;
  excludedCount?: number;
  resolvedAt: string;
  selectedLists: string[];
  selectedTags: string[];
  selectedSegments: string[];
  excludedLists?: string[];
  excludedTags?: string[];
  excludedSegments?: string[];
}

export const sendTestEmailSchema = z.object({
  email: z.string().email("Valid email address is required"),
});

export const scheduleCampaignSchema = z.object({
  scheduledAt: z.string().datetime(),
  timezone: z.string().optional(),
});

export interface CampaignProgress {
  total: number;
  sent: number;
  failed: number;
  pending: number;
  percentage: number;
}

export type CampaignEventActorType = "USER" | "SYSTEM" | "WORKER";
export type CampaignEventType =
  | "CREATED"
  | "AUDIENCE_UPDATED"
  | "CONTENT_UPDATED"
  | "READY_FOR_DELIVERY"
  | "SCHEDULED"
  | "STARTED"
  | "PAUSED"
  | "RESUMED"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | "RETRIED";

export interface CampaignReadinessError {
  code?: string;
  field: "details" | "audience" | "content" | "provider" | "sender" | "domain" | "quota";
  message: string;
  action?: string;
  href?: string;
}

export interface CampaignReadinessChecks {
  detailsComplete: boolean;
  audienceSelected: boolean;
  audienceSnapshotCreated: boolean;
  subjectPresent: boolean;
  htmlGenerated: boolean;
  templateSnapshotAttached: boolean;
  providerActive: boolean;
  senderVerified: boolean;
  domainVerified: boolean;
  quotaSufficient: boolean;
}

export interface CampaignReadinessResponse {
  ready: boolean;
  status: CampaignStatus;
  errors: CampaignReadinessError[];
  checks: CampaignReadinessChecks;
}

export type CampaignStatus = z.infer<typeof campaignStatusSchema>;
export type DeliveryStatus = z.infer<typeof deliveryStatusSchema>;
export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;
export type QueryCampaignsInput = z.infer<typeof queryCampaignsSchema>;
export type QueryCampaignRecipientsInput = z.infer<
  typeof queryCampaignRecipientsSchema
>;
export type RetryCampaignInput = z.infer<typeof retryCampaignSchema>;
export type AudienceDefinition = z.infer<typeof audienceDefinitionSchema>;
export type UpdateCampaignAudienceInput = z.infer<
  typeof updateCampaignAudienceSchema
>;
export type PreviewCampaignAudienceInput = z.infer<
  typeof previewCampaignAudienceSchema
>;
export type UpdateCampaignContentInput = z.infer<
  typeof updateCampaignContentSchema
>;
export type SelectCampaignTemplateInput = z.infer<
  typeof selectCampaignTemplateSchema
>;
export type SendTestEmailInput = z.infer<typeof sendTestEmailSchema>;
export type ScheduleCampaignInput = z.infer<typeof scheduleCampaignSchema>;

export type CreateCampaignDto = CreateCampaignInput;
export type UpdateCampaignDto = UpdateCampaignInput;
export type QueryCampaignsDto = QueryCampaignsInput;
export type QueryCampaignRecipientsDto = QueryCampaignRecipientsInput;
export type RetryCampaignDto = RetryCampaignInput;
export type UpdateCampaignAudienceDto = UpdateCampaignAudienceInput;
export type PreviewCampaignAudienceDto = PreviewCampaignAudienceInput;
export type UpdateCampaignContentDto = UpdateCampaignContentInput;
export type SelectCampaignTemplateDto = SelectCampaignTemplateInput;
export type SendTestEmailDto = SendTestEmailInput;
export type ScheduleCampaignDto = ScheduleCampaignInput;
