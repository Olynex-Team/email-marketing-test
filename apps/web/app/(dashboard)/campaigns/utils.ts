import type { CampaignStatus } from './types';

export const CAMPAIGN_STATUS_COLORS: Record<CampaignStatus, string> = {
  DRAFT: 'bg-muted text-muted-foreground border-muted-foreground/20',
  READY: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  SCHEDULED: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  QUEUED: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  SENDING: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  SENT: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  COMPLETED: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  FAILED: 'bg-destructive/10 text-destructive border-destructive/20',
  CANCELLED: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
  ARCHIVED: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20',
};

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  DRAFT: 'Draft',
  READY: 'Ready',
  SCHEDULED: 'Scheduled',
  QUEUED: 'Queued',
  SENDING: 'Sending',
  SENT: 'Sent',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
  ARCHIVED: 'Archived',
};
