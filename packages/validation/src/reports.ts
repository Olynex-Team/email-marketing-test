import { z } from "zod";

export const dateRangePresetSchema = z.enum([
  "today",
  "7d",
  "30d",
  "90d",
  "12m",
  "all",
  "custom",
]);

export type DateRangePreset = z.infer<typeof dateRangePresetSchema>;

export const queryDashboardReportsSchema = z.object({
  dateRange: dateRangePresetSchema.optional().default("30d"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  providerId: z.string().uuid().optional(),
  senderIdentityId: z.string().uuid().optional(),
  formId: z.string().optional(),
});

export type QueryDashboardReportsDto = z.input<
  typeof queryDashboardReportsSchema
>;

export const queryCampaignReportsSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  search: z.string().trim().optional(),
  status: z.string().optional(),
  dateRange: dateRangePresetSchema.optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  providerId: z.string().uuid().optional(),
  senderIdentityId: z.string().uuid().optional(),
  sortBy: z
    .enum([
      "sentAt",
      "totalRecipients",
      "deliveredCount",
      "deliveryRate",
      "createdAt",
      "name",
    ])
    .optional()
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export type QueryCampaignReportsDto = z.input<
  typeof queryCampaignReportsSchema
>;

export const queryRecipientActivitySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  search: z.string().trim().optional(),
  deliveryStatus: z.enum(["PENDING", "QUEUED", "SENT", "FAILED"]).optional(),
  eventType: z.string().optional(),
  formId: z.string().optional(),
});

export type QueryRecipientActivityDto = z.input<
  typeof queryRecipientActivitySchema
>;
export type RecipientActivityQuery = QueryRecipientActivityDto;

export const queryDeliveryStatsSchema = z.object({
  groupBy: z
    .enum(["campaign", "provider", "sender", "date", "status"])
    .optional()
    .default("date"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type QueryDeliveryStatsDto = z.input<typeof queryDeliveryStatsSchema>;

export const exportReportSchema = z.object({
  format: z.enum(["csv", "xlsx"]).optional().default("csv"),
  status: z.string().optional(),
  search: z.string().trim().optional(),
});

export type ExportReportDto = z.input<typeof exportReportSchema>;

// Response Type Interfaces

export interface DashboardMetrics {
  totalCampaignsSent: number;
  totalRecipients: number;
  deliveredCount: number;
  failedCount: number;
  bouncedCount: number;
  complainedCount: number;
  unsubscribedCount: number;
  openedCount: number;
  clickedCount: number;
  deliveryRate: number; // Percentage (0-100)
  openRate: number;
  clickRate: number;
  bounceRate: number;
  complaintRate: number;
  unsubscribeRate: number;
}

export interface TimeSeriesPoint {
  date: string; // ISO date or 'YYYY-MM-DD'
  deliveries: number;
  failures: number;
  opens: number;
  clicks: number;
  bounces: number;
}

export interface DashboardOverviewResponse {
  metrics: DashboardMetrics;
  timeseries: TimeSeriesPoint[];
  recentCampaigns: Array<{
    id: string;
    name: string;
    status: string;
    totalRecipients: number;
    deliveredCount: number;
    failedCount: number;
    deliveryRate: number;
    sentAt: string | null;
  }>;
}

export interface CampaignReportSummary {
  id: string;
  name: string;
  subject: string;
  status: string;
  totalRecipients: number;
  deliveredCount: number;
  failedCount: number;
  pendingCount: number;
  queuedCount: number;
  openedCount: number;
  clickedCount: number;
  bouncedCount: number;
  complainedCount: number;
  unsubscribedCount: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
  bounceRate: number;
  complaintRate: number;
  unsubscribeRate: number;
  sentAt: string | null;
  createdAt: string;
  senderIdentity?: {
    id: string;
    name: string;
    email: string;
  } | null;
  provider?: {
    id: string;
    name: string;
    type: string;
  } | null;
}

export interface CampaignReportsListResponse {
  items: CampaignReportSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CampaignReportDetailResponse {
  campaign: CampaignReportSummary;
  timeseries: TimeSeriesPoint[];
  statusBreakdown: {
    delivered: number;
    failed: number;
    queued: number;
    pending: number;
  };
}

export interface RecipientActivityItem {
  id: string;
  campaignId: string;
  contactId: string;
  email: string;
  name: string | null;
  deliveryStatus: string;
  failureReason: string | null;
  sentAt: string | null;
  failedAt: string | null;
  queuedAt: string | null;
  lastEventAt: string | null;
  eventsCount: number;
}

export interface RecipientActivityResponse {
  items: RecipientActivityItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RecipientTimelineEvent {
  id: string;
  type: string;
  source: string;
  providerMessageId: string | null;
  metadata: Record<string, unknown> | null;
  occurredAt: string;
}

export interface RecipientTimelineResponse {
  recipient: {
    id: string;
    email: string;
    name: string | null;
    deliveryStatus: string;
    failureReason: string | null;
    sentAt: string | null;
    failedAt: string | null;
  };
  events: RecipientTimelineEvent[];
}

export interface LinkAnalyticsItem {
  url: string;
  totalClicks: number;
  uniqueClicks: number;
  clickThroughRate: number; // percentage
}

export interface LinkAnalyticsResponse {
  items: LinkAnalyticsItem[];
  totalClicks: number;
  uniqueClicks: number;
}

export interface LiveCampaignProgressResponse {
  campaignId: string;
  status: string;
  totalRecipients: number;
  processedCount: number;
  deliveredCount: number;
  failedCount: number;
  queuedCount: number;
  pendingCount: number;
  progressPercentage: number;
  isComplete: boolean;
  sentAt: string | null;
}

export interface DeliveryStatsResponse {
  breakdown: Array<{
    type: string;
    count: number;
  }>;
}
