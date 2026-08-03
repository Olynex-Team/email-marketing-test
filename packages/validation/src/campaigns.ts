import { z } from 'zod';

export const campaignStatusSchema = z.enum([
  'DRAFT',
  'READY',
  'SCHEDULED',
  'QUEUED',
  'SENDING',
  'SENT',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
  'ARCHIVED',
]);

export const createCampaignSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Campaign name is required')
    .max(150, 'Campaign name must be less than 150 characters'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be less than 500 characters')
    .optional()
    .nullable(),
});

export const updateCampaignSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Campaign name is required')
    .max(150, 'Campaign name must be less than 150 characters')
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be less than 500 characters')
    .optional()
    .nullable(),
  status: campaignStatusSchema.optional(),
});

export const queryCampaignsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
  status: campaignStatusSchema.optional(),
});

export const deliveryStatusSchema = z.enum([
  'PENDING',
  'QUEUED',
  'SENDING',
  'SENT',
  'DELIVERED',
  'FAILED',
  'BOUNCED',
  'COMPLAINED',
  'UNSUBSCRIBED',
]);

export const audienceDefinitionSchema = z
  .object({
    listIds: z.array(z.string()).default([]),
    tagIds: z.array(z.string()).default([]),
    segmentIds: z.array(z.string()).default([]),
  })
  .refine(
    (data) =>
      (data.listIds?.length ?? 0) > 0 ||
      (data.tagIds?.length ?? 0) > 0 ||
      (data.segmentIds?.length ?? 0) > 0,
    {
      message:
        'At least one audience source (list, tag, or segment) must be selected',
    },
  );

export const updateCampaignAudienceSchema = audienceDefinitionSchema;

export const previewCampaignAudienceSchema = z.object({
  listIds: z.array(z.string()).optional().default([]),
  tagIds: z.array(z.string()).optional().default([]),
  segmentIds: z.array(z.string()).optional().default([]),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
});

export interface AudienceSnapshot {
  recipientCount: number;
  resolvedAt: string;
  selectedLists: string[];
  selectedTags: string[];
  selectedSegments: string[];
}

export type CampaignStatus = z.infer<typeof campaignStatusSchema>;
export type DeliveryStatus = z.infer<typeof deliveryStatusSchema>;
export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;
export type QueryCampaignsInput = z.infer<typeof queryCampaignsSchema>;
export type AudienceDefinition = z.infer<typeof audienceDefinitionSchema>;
export type UpdateCampaignAudienceInput = z.infer<
  typeof updateCampaignAudienceSchema
>;
export type PreviewCampaignAudienceInput = z.infer<
  typeof previewCampaignAudienceSchema
>;
