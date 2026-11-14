import { z } from "zod";

export const trackingEventTypeSchema = z.enum([
  "SENT",
  "DELIVERED",
  "FAILED",
  "BOUNCED",
  "COMPLAINED",
  "UNSUBSCRIBED",
  "OPENED",
  "CLICKED",
  "HARD_BOUNCE",
  "SOFT_BOUNCE",
  "DEFERRED",
  "DROPPED",
  "SPAM",
  "REPLIED",
  "SUPPRESSED",
  "FORM_SUBMITTED",
  "FORM_UPDATED_CONTACT",
  "FORM_REACTIVATED",
  "LANDING_PAGE_VIEWED",
  "LANDING_PAGE_SUBMITTED",
]);

export const trackingSourceSchema = z.enum([
  "WORKER",
  "WEBHOOK",
  "SYSTEM",
  "WEB_FORM",
  "LANDING_PAGE",
]);

export const queryTrackingEventsSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(50),
  campaignId: z.string().optional(),
  campaignRecipientId: z.string().optional(),
  contactId: z.string().optional(),
  senderIdentityId: z.string().optional(),
  providerId: z.string().optional(),
  type: trackingEventTypeSchema.optional(),
  source: trackingSourceSchema.optional(),
  providerMessageId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const createTrackingEventSchema = z.object({
  campaignId: z.string().optional().nullable(),
  campaignRecipientId: z.string().optional().nullable(),
  contactId: z.string().optional().nullable(),
  senderIdentityId: z.string().optional().nullable(),
  providerId: z.string().optional().nullable(),
  type: trackingEventTypeSchema,
  source: trackingSourceSchema.optional().default("WORKER"),
  providerMessageId: z.string().optional().nullable(),
  metadata: z.record(z.string(), z.unknown()).optional().nullable(),
  occurredAt: z.coerce.date().optional(),
});

export type TrackingEventType = z.infer<typeof trackingEventTypeSchema>;
export type TrackingSource = z.infer<typeof trackingSourceSchema>;
export type QueryTrackingEventsDto = z.input<typeof queryTrackingEventsSchema>;
export type CreateTrackingEventDto = z.input<typeof createTrackingEventSchema>;
