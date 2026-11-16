import type {
  CampaignStatus,
  DeliveryStatus,
  CampaignEventType,
  CampaignEventActorType,
} from "./types";

export const CAMPAIGN_STATUS_COLORS: Record<CampaignStatus, string> = {
  DRAFT: "bg-muted text-muted-foreground border-border",
  READY: "bg-info-subtle text-info-text border-info/25",
  SCHEDULED: "bg-info-subtle text-info-text border-info/25",
  QUEUED: "bg-warning-subtle text-warning-text border-warning/25",
  SENDING: "bg-info-subtle text-info-text border-info/25",
  PAUSED: "bg-warning-subtle text-warning-text border-warning/25",
  SENT: "bg-success-subtle text-success-text border-success/25",
  COMPLETED: "bg-success-subtle text-success-text border-success/25",
  FAILED: "bg-destructive-subtle text-destructive-text border-destructive/20",
  CANCELLED: "bg-warning-subtle text-warning-text border-warning/25",
  ARCHIVED: "bg-muted text-muted-foreground border-border",
};

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  DRAFT: "Draft",
  READY: "Ready",
  SCHEDULED: "Scheduled",
  QUEUED: "Queued",
  SENDING: "Sending",
  PAUSED: "Paused",
  SENT: "Sent",
  COMPLETED: "Completed",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  ARCHIVED: "Archived",
};

export const DELIVERY_STATUS_COLORS: Record<DeliveryStatus, string> = {
  PENDING: "bg-muted text-muted-foreground border-border",
  QUEUED: "bg-warning-subtle text-warning-text border-warning/25",
  SENDING: "bg-info-subtle text-info-text border-info/25",
  SENT: "bg-success-subtle text-success-text border-success/25",
  DELIVERED: "bg-success-subtle text-success-text border-success/25",
  FAILED: "bg-destructive-subtle text-destructive-text border-destructive/20",
  BOUNCED: "bg-destructive-subtle text-destructive-text border-destructive/20",
  COMPLAINED: "bg-destructive-subtle text-destructive-text border-destructive/20",
  UNSUBSCRIBED: "bg-muted text-muted-foreground border-border",
};

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  PENDING: "Pending",
  QUEUED: "Queued",
  SENDING: "Sending",
  SENT: "Sent",
  DELIVERED: "Delivered",
  FAILED: "Failed",
  BOUNCED: "Bounced",
  COMPLAINED: "Complained",
  UNSUBSCRIBED: "Unsubscribed",
};

export const EVENT_TYPE_LABELS: Record<CampaignEventType, string> = {
  CREATED: "Campaign Created",
  AUDIENCE_UPDATED: "Audience Configured",
  CONTENT_UPDATED: "Content Updated",
  READY_FOR_DELIVERY: "Ready for Delivery",
  SCHEDULED: "Campaign Scheduled",
  STARTED: "Delivery Started",
  COMPLETED: "Delivery Completed",
  FAILED: "Delivery Failed",
  CANCELLED: "Campaign Cancelled",
  PAUSED: "Campaign Paused",
  RESUMED: "Campaign Resumed",
  RETRIED: "Failed Recipients Retried",
};

export const EVENT_TYPE_COLORS: Record<CampaignEventType, string> = {
  CREATED: "text-info-text bg-info-subtle border-info/25",
  AUDIENCE_UPDATED: "text-info-text bg-info-subtle border-info/25",
  CONTENT_UPDATED: "text-primary bg-primary/10 border-primary/25",
  READY_FOR_DELIVERY: "text-success-text bg-success-subtle border-success/25",
  SCHEDULED: "text-warning-text bg-warning-subtle border-warning/25",
  STARTED: "text-info-text bg-info-subtle border-info/25",
  COMPLETED: "text-success-text bg-success-subtle border-success/25",
  FAILED: "text-destructive-text bg-destructive-subtle border-destructive/20",
  CANCELLED: "text-warning-text bg-warning-subtle border-warning/25",
  PAUSED: "text-warning-text bg-warning-subtle border-warning/25",
  RESUMED: "text-info-text bg-info-subtle border-info/25",
  RETRIED: "text-success-text bg-success-subtle border-success/25",
};

export const ACTOR_TYPE_LABELS: Record<CampaignEventActorType, string> = {
  USER: "User",
  SYSTEM: "System",
  WORKER: "Background Worker",
};
