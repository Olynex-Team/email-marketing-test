import {
  createCampaignSchema,
  updateCampaignSchema,
  queryCampaignsSchema,
  queryCampaignRecipientsSchema,
  retryCampaignSchema,
  campaignStatusSchema,
  deliveryStatusSchema,
  audienceDefinitionSchema,
  updateCampaignAudienceSchema,
  previewCampaignAudienceSchema,
  updateCampaignContentSchema,
  selectCampaignTemplateSchema,
  type CreateCampaignInput,
  type UpdateCampaignInput,
  type QueryCampaignsInput,
  type QueryCampaignRecipientsInput,
  type RetryCampaignInput,
  type CampaignStatus,
  type DeliveryStatus,
  type AudienceDefinition,
  type UpdateCampaignAudienceInput,
  type PreviewCampaignAudienceInput,
  type AudienceSnapshot,
  type UpdateCampaignContentInput,
  type SelectCampaignTemplateInput,
  type SendTestEmailInput,
  type ScheduleCampaignInput,
  sendTestEmailSchema,
  scheduleCampaignSchema,
} from '@repo/validation';

export {
  createCampaignSchema,
  updateCampaignSchema,
  queryCampaignsSchema,
  queryCampaignRecipientsSchema,
  retryCampaignSchema,
  campaignStatusSchema,
  deliveryStatusSchema,
  audienceDefinitionSchema,
  updateCampaignAudienceSchema,
  previewCampaignAudienceSchema,
  updateCampaignContentSchema,
  selectCampaignTemplateSchema,
  sendTestEmailSchema,
  scheduleCampaignSchema,
};

export type CreateCampaignDto = CreateCampaignInput;
export type UpdateCampaignDto = UpdateCampaignInput;
export type QueryCampaignsDto = QueryCampaignsInput;
export type QueryCampaignRecipientsDto = QueryCampaignRecipientsInput;
export type RetryCampaignDto = RetryCampaignInput;
export type CampaignStatusDto = CampaignStatus;
export type DeliveryStatusDto = DeliveryStatus;
export type AudienceDefinitionDto = AudienceDefinition;
export type UpdateCampaignAudienceDto = UpdateCampaignAudienceInput;
export type PreviewCampaignAudienceDto = PreviewCampaignAudienceInput;
export type AudienceSnapshotDto = AudienceSnapshot;
export type UpdateCampaignContentDto = UpdateCampaignContentInput;
export type SelectCampaignTemplateDto = SelectCampaignTemplateInput;
export type SendTestEmailDto = SendTestEmailInput;
export type ScheduleCampaignDto = ScheduleCampaignInput;
