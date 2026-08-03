import {
  createCampaignSchema,
  updateCampaignSchema,
  queryCampaignsSchema,
  campaignStatusSchema,
  type CreateCampaignInput,
  type UpdateCampaignInput,
  type QueryCampaignsInput,
  type CampaignStatus,
} from '@repo/validation';

export {
  createCampaignSchema,
  updateCampaignSchema,
  queryCampaignsSchema,
  campaignStatusSchema,
};

export type CreateCampaignDto = CreateCampaignInput;
export type UpdateCampaignDto = UpdateCampaignInput;
export type QueryCampaignsDto = QueryCampaignsInput;
export type CampaignStatusDto = CampaignStatus;
