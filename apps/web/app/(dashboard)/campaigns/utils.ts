import type {
  CampaignStatus,
  DeliveryStatus,
  CampaignEventType,
  CampaignEventActorType,
} from "./types";

export const CAMPAIGN_STATUS_COLORS: Record<CampaignStatus, string> = {
  DRAFT: "bg-muted text-muted-foreground border-muted-foreground/20",
  READY: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  SCHEDULED:
    "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
  QUEUED:
    "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  SENDING: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  PAUSED:
    "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  SENT: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  COMPLETED:
    "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  FAILED: "bg-destructive/10 text-destructive border-destructive/20",
  CANCELLED:
    "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  ARCHIVED:
    "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20",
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
  PENDING: "bg-muted text-muted-foreground border-muted-foreground/20",
  QUEUED:
    "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  SENDING: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  SENT: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  DELIVERED:
    "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  FAILED: "bg-destructive/10 text-destructive border-destructive/20",
  BOUNCED: "bg-destructive/10 text-destructive border-destructive/20",
  COMPLAINED: "bg-destructive/10 text-destructive border-destructive/20",
  UNSUBSCRIBED:
    "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20",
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
  CREATED: "text-blue-500 bg-blue-500/10 border-blue-500/20",
  AUDIENCE_UPDATED: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20",
  CONTENT_UPDATED: "text-purple-500 bg-purple-500/10 border-purple-500/20",
  READY_FOR_DELIVERY:
    "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  SCHEDULED: "text-amber-500 bg-amber-500/10 border-amber-500/20",
  STARTED: "text-sky-500 bg-sky-500/10 border-sky-500/20",
  COMPLETED: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  FAILED: "text-destructive bg-destructive/10 border-destructive/20",
  CANCELLED: "text-orange-500 bg-orange-500/10 border-orange-500/20",
  PAUSED: "text-amber-500 bg-amber-500/10 border-amber-500/20",
  RESUMED: "text-sky-500 bg-sky-500/10 border-sky-500/20",
  RETRIED: "text-teal-500 bg-teal-500/10 border-teal-500/20",
};

export const ACTOR_TYPE_LABELS: Record<CampaignEventActorType, string> = {
  USER: "User",
  SYSTEM: "System",
  WORKER: "Background Worker",
};
