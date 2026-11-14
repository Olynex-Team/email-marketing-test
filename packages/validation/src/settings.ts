import { z } from "zod";

export const notificationChannelEnum = z.enum(["EMAIL", "IN_APP", "BOTH"]);
export type NotificationChannelType = z.infer<typeof notificationChannelEnum>;

export const passwordPolicyEnum = z.enum(["STANDARD", "STRONG", "STRICT"]);
export type PasswordPolicyType = z.infer<typeof passwordPolicyEnum>;

export const timeFormatEnum = z.enum(["H12", "H24"]);
export type TimeFormatType = z.infer<typeof timeFormatEnum>;

export const dateFormatEnum = z.enum([
  "YYYY_MM_DD",
  "MM_DD_YYYY",
  "DD_MM_YYYY",
]);
export type DateFormatType = z.infer<typeof dateFormatEnum>;

export const dashboardViewEnum = z.enum([
  "OVERVIEW",
  "CAMPAIGNS",
  "AUDIENCE",
  "REPORTS",
]);
export type DashboardViewType = z.infer<typeof dashboardViewEnum>;

export const campaignViewEnum = z.enum(["LIST", "GRID"]);
export type CampaignViewType = z.infer<typeof campaignViewEnum>;

// Account Info Schema (Billing & Identity)
export const updateAccountInfoSchema = z.object({
  accountName: z
    .string()
    .min(1, "Account name is required")
    .max(100)
    .optional(),
  billingEmail: z
    .string()
    .email("Invalid email address")
    .optional()
    .nullable()
    .or(z.literal("")),
});
export type UpdateAccountInfoDto = z.infer<typeof updateAccountInfoSchema>;

// Organization Settings Schema
export const updateOrganizationSettingsSchema = z.object({
  organizationName: z.string().min(1, "Organization name is required").max(100),
  logoUrl: z
    .string()
    .url("Invalid URL")
    .optional()
    .nullable()
    .or(z.literal("")),
  websiteUrl: z
    .string()
    .url("Invalid website URL")
    .optional()
    .nullable()
    .or(z.literal("")),
  supportEmail: z
    .string()
    .email("Invalid email address")
    .optional()
    .nullable()
    .or(z.literal("")),
  address: z.string().max(255).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  state: z.string().max(100).optional().nullable(),
  postalCode: z.string().max(20).optional().nullable(),
  country: z.string().max(100).optional().nullable(),
  industry: z.string().max(100).optional().nullable(),
});
export type UpdateOrganizationSettingsDto = z.infer<
  typeof updateOrganizationSettingsSchema
>;

// Branding Settings Schema
export const updateBrandingSettingsSchema = z.object({
  primaryColor: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Invalid HEX color")
    .optional()
    .nullable(),
  secondaryColor: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Invalid HEX color")
    .optional()
    .nullable(),
  faviconUrl: z
    .string()
    .url("Invalid URL")
    .optional()
    .nullable()
    .or(z.literal("")),
  emailFooterText: z.string().max(1000).optional().nullable(),
  emailFooterHtml: z.string().max(5000).optional().nullable(),
  showPoweredBy: z.boolean().optional(),
});
export type UpdateBrandingSettingsDto = z.infer<
  typeof updateBrandingSettingsSchema
>;

// Localization Settings Schema
export const updateLocalizationSettingsSchema = z.object({
  timezone: z.string().min(1, "Timezone is required"),
  language: z.string().min(2).max(10),
  dateFormat: dateFormatEnum,
  timeFormat: timeFormatEnum,
  currency: z.string().min(3).max(5),
});
export type UpdateLocalizationSettingsDto = z.infer<
  typeof updateLocalizationSettingsSchema
>;

// Notification Settings Schema
export const updateNotificationSettingsSchema = z.object({
  notifyCampaignCompleted: z.boolean().optional(),
  notifyCampaignFailed: z.boolean().optional(),
  notifyImportFinished: z.boolean().optional(),
  notifyExportFinished: z.boolean().optional(),
  notifyAutomationFailed: z.boolean().optional(),
  notifyDomainVerification: z.boolean().optional(),
  notifySecurityAlerts: z.boolean().optional(),
  notificationEmail: z
    .string()
    .email("Invalid notification email")
    .optional()
    .nullable()
    .or(z.literal("")),
  notificationChannel: notificationChannelEnum.optional(),
});
export type UpdateNotificationSettingsDto = z.infer<
  typeof updateNotificationSettingsSchema
>;

// Tracking Settings Schema
export const updateTrackingSettingsSchema = z.object({
  trackOpens: z.boolean().optional(),
  trackClicks: z.boolean().optional(),
  trackReplies: z.boolean().optional(),
  trackBounces: z.boolean().optional(),
  trackComplaints: z.boolean().optional(),
  trackUnsubscribes: z.boolean().optional(),
  trackingDomainId: z.string().optional().nullable(),
  customTrackingDomain: z.string().max(255).optional().nullable(),
  reactivateSuppressedContactsOnOptIn: z.boolean().optional(),
});
export type UpdateTrackingSettingsDto = z.infer<
  typeof updateTrackingSettingsSchema
>;

// Security Settings Schema
export const updateSecuritySettingsSchema = z.object({
  twoFactorRequired: z.boolean().optional(),
  sessionTimeoutMinutes: z.number().int().min(15).max(10080).optional(),
  passwordPolicy: passwordPolicyEnum.optional(),
  allowedIpRanges: z.string().max(500).optional().nullable(),
});
export type UpdateSecuritySettingsDto = z.infer<
  typeof updateSecuritySettingsSchema
>;

// Delivery Settings Schema
export const updateDeliverySettingsSchema = z.object({
  defaultSenderIdentityId: z.string().optional().nullable(),
  defaultEmailProviderId: z.string().optional().nullable(),
  defaultSendingDomain: z.string().max(255).optional().nullable(),
  warmupEnabled: z.boolean().optional(),
  dailySendLimit: z.number().int().min(1).max(10_000_000).optional().nullable(),
  bounceRatePauseThreshold: z.number().min(0.5).max(50).optional(),
  complaintRatePauseThreshold: z.number().min(0.01).max(10).optional(),
});
export type UpdateDeliverySettingsDto = z.infer<
  typeof updateDeliverySettingsSchema
>;

// Team Settings Schema
export const updateTeamSettingsSchema = z.object({
  defaultDashboardView: dashboardViewEnum.optional(),
  defaultCampaignView: campaignViewEnum.optional(),
  defaultPageSize: z.number().int().min(5).max(100).optional(),
  allowMemberInvites: z.boolean().optional(),
});
export type UpdateTeamSettingsDto = z.infer<typeof updateTeamSettingsSchema>;

// Feature Flags Schema
export const updateFeatureFlagsSchema = z.object({
  featureFlags: z.record(z.string(), z.any()),
});
export type UpdateFeatureFlagsDto = z.infer<typeof updateFeatureFlagsSchema>;

// Preferences Schema (UI Preferences)
export const updatePreferencesSchema = z.object({
  preferences: z.record(z.string(), z.any()),
});
export type UpdatePreferencesDto = z.infer<typeof updatePreferencesSchema>;

// Response Shape
export interface AccountSettingsResponse {
  id: string;
  accountId: string;

  // Account info
  accountName: string;
  billingEmail: string | null;

  // Organization
  organizationName: string;
  logoUrl: string | null;
  websiteUrl: string | null;
  supportEmail: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  industry: string | null;

  // Branding
  primaryColor: string | null;
  secondaryColor: string | null;
  faviconUrl: string | null;
  emailFooterText: string | null;
  emailFooterHtml: string | null;
  showPoweredBy: boolean;

  // Localization
  timezone: string;
  language: string;
  dateFormat: DateFormatType;
  timeFormat: TimeFormatType;
  currency: string;

  // Notifications
  notifyCampaignCompleted: boolean;
  notifyCampaignFailed: boolean;
  notifyImportFinished: boolean;
  notifyExportFinished: boolean;
  notifyAutomationFailed: boolean;
  notifyDomainVerification: boolean;
  notifySecurityAlerts: boolean;
  notificationEmail: string | null;
  notificationChannel: NotificationChannelType;

  // Tracking Defaults
  trackOpens: boolean;
  trackClicks: boolean;
  trackReplies: boolean;
  trackBounces: boolean;
  trackComplaints: boolean;
  trackUnsubscribes: boolean;
  trackingDomainId: string | null;
  customTrackingDomain: string | null;
  reactivateSuppressedContactsOnOptIn: boolean;

  // Security
  twoFactorRequired: boolean;
  sessionTimeoutMinutes: number;
  passwordPolicy: PasswordPolicyType;
  allowedIpRanges: string | null;

  // Delivery Defaults
  defaultSenderIdentityId: string | null;
  defaultEmailProviderId: string | null;
  defaultSendingDomain: string | null;
  warmupEnabled: boolean;
  dailySendLimit: number | null;
  bounceRatePauseThreshold: number;
  complaintRatePauseThreshold: number;
  defaultSenderIdentity?: {
    id: string;
    name: string;
    email: string;
    status: string;
  } | null;
  defaultEmailProvider?: {
    id: string;
    name: string;
    type: string;
    status: string;
  } | null;

  // Team
  defaultDashboardView: DashboardViewType;
  defaultCampaignView: CampaignViewType;
  defaultPageSize: number;
  allowMemberInvites: boolean;

  // Features & Preferences
  featureFlags: Record<string, any>;
  preferences: Record<string, any>;

  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface SettingsAuditLogResponse {
  id: string;
  accountId: string;
  section: string;
  action: string;
  previousValue: any;
  newValue: any;
  changedBy: string | null;
  ipAddress: string | null;
  createdAt: string | Date;
}
