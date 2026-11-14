import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import {
  createCampaignSchema,
  updateCampaignSchema,
  queryCampaignsSchema,
  queryCampaignRecipientsSchema,
  retryCampaignSchema,
  updateCampaignAudienceSchema,
  previewCampaignAudienceSchema,
  updateCampaignContentSchema,
  selectCampaignTemplateSchema,
  sendTestEmailSchema,
  scheduleCampaignSchema,
} from './dto/campaigns.dto';
import type {
  CreateCampaignDto,
  UpdateCampaignDto,
  QueryCampaignsDto,
  QueryCampaignRecipientsDto,
  RetryCampaignDto,
  UpdateCampaignAudienceDto,
  PreviewCampaignAudienceDto,
  UpdateCampaignContentDto,
  SelectCampaignTemplateDto,
  SendTestEmailDto,
  ScheduleCampaignDto,
} from './dto/campaigns.dto';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('campaigns')
@UseGuards(AuthGuard, WorkspaceGuard)
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Post()
  create(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createCampaignSchema))
    createCampaignDto: CreateCampaignDto,
  ) {
    return this.campaignsService.create(accountId, createCampaignDto, accountId);
  }

  @Get()
  findAll(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryCampaignsSchema))
    query: QueryCampaignsDto,
  ) {
    return this.campaignsService.findAll(accountId, query);
  }

  @Get(':id')
  findOne(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.findOne(accountId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCampaignSchema))
    updateCampaignDto: UpdateCampaignDto,
  ) {
    return this.campaignsService.update(accountId, id, updateCampaignDto);
  }

  @Delete(':id')
  remove(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.remove(accountId, id);
  }

  @Post(':id/duplicate')
  duplicate(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.duplicate(accountId, id);
  }

  @Post(':id/resend-unopened')
  resendUnopened(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body() body?: { subject?: string; name?: string },
  ) {
    return this.campaignsService.resendToUnopened(accountId, id, body);
  }

  @Post(':id/archive')
  archive(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.archive(accountId, id);
  }

  @Get(':id/audience')
  getAudience(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.getAudience(accountId, id);
  }

  @Patch(':id/audience')
  updateAudience(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCampaignAudienceSchema))
    dto: UpdateCampaignAudienceDto,
  ) {
    return this.campaignsService.updateAudience(accountId, id, dto, accountId);
  }

  @Post(':id/audience/preview')
  previewAudience(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(previewCampaignAudienceSchema))
    dto: PreviewCampaignAudienceDto,
  ) {
    return this.campaignsService.previewAudience(accountId, id, dto);
  }

  @Post(':id/audience/refresh')
  refreshAudience(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.campaignsService.refreshAudience(accountId, id);
  }

  @Get(':id/content')
  getContent(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.getContent(accountId, id);
  }

  @Patch(':id/content')
  updateContent(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCampaignContentSchema))
    dto: UpdateCampaignContentDto,
  ) {
    return this.campaignsService.updateContent(accountId, id, dto, accountId);
  }

  @Post(':id/content/template')
  selectTemplate(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(selectCampaignTemplateSchema))
    dto: SelectCampaignTemplateDto,
  ) {
    return this.campaignsService.selectTemplate(accountId, id, dto, accountId);
  }

  @Post(':id/content/reset')
  resetContent(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.resetContent(accountId, id);
  }

  @Post(':id/test')
  sendTestEmail(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(sendTestEmailSchema)) dto: SendTestEmailDto,
  ) {
    return this.campaignsService.sendTestEmail(accountId, id, dto);
  }

  @Get(':id/readiness')
  getReadiness(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.checkReadiness(accountId, id);
  }

  @Post(':id/prepare')
  prepareForDelivery(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.campaignsService.prepareForDelivery(accountId, id, accountId);
  }

  @Post(':id/send')
  sendCampaign(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.sendCampaign(accountId, id);
  }

  @Post(':id/schedule')
  scheduleCampaign(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(scheduleCampaignSchema))
    dto: ScheduleCampaignDto,
  ) {
    return this.campaignsService.scheduleCampaign(accountId, id, dto, accountId);
  }

  @Post(':id/cancel')
  cancelCampaign(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.cancelCampaign(accountId, id, accountId);
  }

  @Get(':id/progress')
  getCampaignProgress(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.campaignsService.getCampaignProgress(accountId, id);
  }

  @Get(':id/overview')
  getOverview(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.getOverview(accountId, id);
  }

  @Get(':id/recipients')
  getRecipients(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryCampaignRecipientsSchema))
    query: QueryCampaignRecipientsDto,
  ) {
    return this.campaignsService.getRecipients(accountId, id, query);
  }

  @Get(':id/events')
  getEvents(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.getEvents(accountId, id);
  }

  @Post(':id/retry')
  retryFailed(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(retryCampaignSchema))
    dto: RetryCampaignDto,
  ) {
    return this.campaignsService.retryFailed(accountId, id, accountId, dto);
  }

  @Post(':id/pause')
  pauseCampaign(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.pauseCampaign(accountId, id, accountId);
  }

  @Post(':id/resume')
  resumeCampaign(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.resumeCampaign(accountId, id, accountId);
  }

  @Post(':id/recover')
  recoverFailedRecipients(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.campaignsService.recoverFailedRecipients(accountId, id);
  }
}
