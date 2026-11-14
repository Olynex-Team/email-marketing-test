import type {
  CampaignStatus,
  DeliveryStatus,
  AudienceDefinition,
  AudienceSnapshot,
  BuilderContent,
  TemplateType,
  TemplateStatus,
  SendTestEmailInput,
  ScheduleCampaignInput,
  CampaignProgress,
  UpdateCampaignAudienceInput,
  PreviewCampaignAudienceInput,
  UpdateCampaignContentInput,
  SelectCampaignTemplateInput,
  CampaignEventType,
  CampaignEventActorType,
  QueryCampaignRecipientsInput,
  RetryCampaignInput,
  CampaignReadinessError,
  CampaignReadinessChecks,
  CampaignReadinessResponse,
} from "@repo/validation";

export type {
  CampaignStatus,
  DeliveryStatus,
  AudienceDefinition,
  UpdateCampaignAudienceInput,
  PreviewCampaignAudienceInput,
  AudienceSnapshot,
  UpdateCampaignContentInput,
  SelectCampaignTemplateInput,
  BuilderContent,
  TemplateType,
  TemplateStatus,
  SendTestEmailInput,
  ScheduleCampaignInput,
  CampaignProgress,
  CampaignEventType,
  CampaignEventActorType,
  QueryCampaignRecipientsInput,
  RetryCampaignInput,
  CampaignReadinessError,
  CampaignReadinessChecks,
  CampaignReadinessResponse,
};

export interface CampaignContent {
  id: string;
  templateId?: string | null;
  templateVersion?: number;
  subject?: string | null;
  previewText?: string | null;
  builderContent?: BuilderContent | null;
  htmlContent?: string | null;
  textContent?: string | null;
  editorMode: TemplateType;
  createdAt?: string;
  updatedAt?: string;
}

export interface AvailableTemplateOption {
  id: string;
  name: string;
  subject: string;
  previewText?: string | null;
  type: TemplateType;
  status: TemplateStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignContentData {
  campaignId: string;
  campaignName: string;
  status: CampaignStatus;
  content: CampaignContent | null;
  templates: AvailableTemplateOption[];
}

export interface Campaign {
  id: string;
  name: string;
  description?: string | null;
  senderIdentityId?: string | null;
  subject?: string | null;
  previewText?: string | null;
  templateId?: string | null;
  templateSnapshot?: Record<string, unknown> | null;
  builderContent?: Record<string, unknown> | null;
  content?: string | null;
  audience?: AudienceDefinition | null;
  audienceSnapshot?: AudienceSnapshot | null;
  campaignContent?: CampaignContent | null;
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

export interface AudienceListOption {
  id: string;
  name: string;
  description?: string | null;
  totalContacts: number;
}

export interface AudienceTagOption {
  id: string;
  name: string;
  color?: string | null;
  totalContacts: number;
}

export interface AudienceSegmentOption {
  id: string;
  name: string;
  description?: string | null;
  rules?: Record<string, unknown> | null;
  totalContacts: number;
}

export interface CampaignAudienceData {
  campaignId: string;
  status: CampaignStatus;
  audience: AudienceDefinition;
  audienceSnapshot: AudienceSnapshot | null;
  recipientCount: number;
  options: {
    lists: AudienceListOption[];
    tags: AudienceTagOption[];
    segments: AudienceSegmentOption[];
  };
}

export interface AudienceContactSource {
  type: "LIST" | "TAG" | "SEGMENT";
  name: string;
  color?: string | null;
}

export interface AudienceContact {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  company?: string | null;
  status: string;
  createdAt: string;
  sources: AudienceContactSource[];
}

export interface AudiencePreviewResponse {
  data: AudienceContact[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CampaignOverviewData {
  id: string;
  name: string;
  description?: string | null;
  status: CampaignStatus;
  scheduledAt?: string | null;
  sentAt?: string | null;
  createdAt: string;
  updatedAt: string;
  audience?: AudienceDefinition | null;
  audienceSnapshot?: AudienceSnapshot | null;
  content?: {
    subject?: string | null;
    previewText?: string | null;
    editorMode: TemplateType;
    templateId?: string | null;
    templateVersion?: number;
  } | null;
  stats: {
    total: number;
    sent: number;
    failed: number;
    pending: number;
    queued: number;
    sending: number;
    percentage: number;
    successRate: number;
  };
}

export interface CampaignRecipientItem {
  id: string;
  contactId: string;
  email: string;
  name?: string | null;
  company?: string | null;
  deliveryStatus: DeliveryStatus;
  failureReason?: string | null;
  retryCount: number;
  queuedAt?: string | null;
  sentAt?: string | null;
  failedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignRecipientsResponse {
  data: CampaignRecipientItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CampaignEventItem {
  id: string;
  campaignId: string;
  type: CampaignEventType;
  actorType: CampaignEventActorType;
  actorId?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface CampaignEventsResponse {
  data: CampaignEventItem[];
  total: number;
}
