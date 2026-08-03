import type { CampaignStatus } from '@repo/validation';

export type { CampaignStatus };

export interface Campaign {
  id: string;
  name: string;
  description?: string | null;
  subject?: string | null;
  previewText?: string | null;
  templateId?: string | null;
  templateSnapshot?: Record<string, unknown> | null;
  builderContent?: Record<string, unknown> | null;
  content?: string | null;
  audience?: Record<string, unknown> | null;
  status: CampaignStatus;
  scheduledAt?: string | null;
  sentAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignsResponse {
  data: Campaign[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
