import { z } from "zod";

export const API_KEY_SCOPES = [
  "contacts:read",
  "contacts:write",
  "lists:read",
  "lists:write",
  "tags:read",
  "tags:write",
  "segments:read",
  "campaigns:read",
  "campaigns:write",
  "templates:read",
  "forms:read",
  "forms:write",
  "landing_pages:read",
  "landing_pages:write",
  "reports:read",
  "tracking:read",
  "emails:send",
  "integrations:read",
  "integrations:write",
] as const;

export type ApiKeyScope = (typeof API_KEY_SCOPES)[number];

export const apiKeyScopeSchema = z.enum(API_KEY_SCOPES);

export const createApiKeySchema = z.object({
  name: z
    .string()
    .min(1, "API key name is required")
    .max(100, "Name cannot exceed 100 characters"),
  scopes: z
    .array(apiKeyScopeSchema)
    .min(1, "At least one valid scope is required"),
  expiresAt: z
    .string()
    .datetime({ offset: true })
    .optional()
    .nullable()
    .or(z.date().optional().nullable()),
});

export type CreateApiKeyDto = z.infer<typeof createApiKeySchema>;

export const rotateApiKeySchema = z.object({
  expiresInDays: z.number().int().min(1).max(365).optional().nullable(),
});

export type RotateApiKeyDto = z.infer<typeof rotateApiKeySchema>;

export const queryApiKeysSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(["ACTIVE", "REVOKED", "EXPIRED"]).optional(),
  search: z.string().optional(),
});

export type QueryApiKeysDto = z.infer<typeof queryApiKeysSchema>;
export type QueryApiKeysInput = z.input<typeof queryApiKeysSchema>;

export const publicApiPaginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(50),
});

export type PublicApiPaginationDto = z.infer<typeof publicApiPaginationSchema>;
export type PublicApiPaginationInput = z.input<
  typeof publicApiPaginationSchema
>;

export const queryTrackingEventsV1Schema = publicApiPaginationSchema.extend({
  type: z.string().optional(),
  campaignId: z.string().optional(),
  contactId: z.string().optional(),
  startDate: z.string().datetime({ offset: true }).optional(),
  endDate: z.string().datetime({ offset: true }).optional(),
});

export type QueryTrackingEventsV1Dto = z.infer<
  typeof queryTrackingEventsV1Schema
>;
