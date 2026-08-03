import {
  createCampaignSchema,
  updateCampaignSchema,
  queryCampaignsSchema,
  campaignStatusSchema,
  deliveryStatusSchema,
  audienceDefinitionSchema,
  updateCampaignAudienceSchema,
  previewCampaignAudienceSchema,
  type CreateCampaignInput,
  type UpdateCampaignInput,
  type QueryCampaignsInput,
  type CampaignStatus,
  type DeliveryStatus,
  type AudienceDefinition,
  type UpdateCampaignAudienceInput,
  type PreviewCampaignAudienceInput,
  type AudienceSnapshot,
} from '@repo/validation';

export {
  createCampaignSchema,
  updateCampaignSchema,
  queryCampaignsSchema,
  campaignStatusSchema,
  deliveryStatusSchema,
  audienceDefinitionSchema,
  updateCampaignAudienceSchema,
  previewCampaignAudienceSchema,
};

export type CreateCampaignDto = CreateCampaignInput;
export type UpdateCampaignDto = UpdateCampaignInput;
export type QueryCampaignsDto = QueryCampaignsInput;
export type CampaignStatusDto = CampaignStatus;
export type DeliveryStatusDto = DeliveryStatus;
export type AudienceDefinitionDto = AudienceDefinition;
export type UpdateCampaignAudienceDto = UpdateCampaignAudienceInput;
export type PreviewCampaignAudienceDto = PreviewCampaignAudienceInput;
export type AudienceSnapshotDto = AudienceSnapshot;
