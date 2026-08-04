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
  UpdateCampaignAudienceDto,
  PreviewCampaignAudienceDto,
  UpdateCampaignContentDto,
  SelectCampaignTemplateDto,
  SendTestEmailDto,
  ScheduleCampaignDto,
} from './dto/campaigns.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('campaigns')
@UseGuards(AuthGuard)
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createCampaignSchema))
    createCampaignDto: CreateCampaignDto,
  ) {
    return this.campaignsService.create(user.id, createCampaignDto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryCampaignsSchema))
    query: QueryCampaignsDto,
  ) {
    return this.campaignsService.findAll(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.campaignsService.findOne(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCampaignSchema))
    updateCampaignDto: UpdateCampaignDto,
  ) {
    return this.campaignsService.update(user.id, id, updateCampaignDto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.campaignsService.remove(user.id, id);
  }

  @Post(':id/duplicate')
  duplicate(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.campaignsService.duplicate(user.id, id);
  }

  @Post(':id/archive')
  archive(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.campaignsService.archive(user.id, id);
  }

  @Get(':id/audience')
  getAudience(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.campaignsService.getAudience(user.id, id);
  }

  @Patch(':id/audience')
  updateAudience(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCampaignAudienceSchema))
    dto: UpdateCampaignAudienceDto,
  ) {
    return this.campaignsService.updateAudience(user.id, id, dto);
  }

  @Post(':id/audience/preview')
  previewAudience(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(previewCampaignAudienceSchema))
    dto: PreviewCampaignAudienceDto,
  ) {
    return this.campaignsService.previewAudience(user.id, id, dto);
  }

  @Post(':id/audience/refresh')
  refreshAudience(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.campaignsService.refreshAudience(user.id, id);
  }

  @Get(':id/content')
  getContent(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.campaignsService.getContent(user.id, id);
  }

  @Patch(':id/content')
  updateContent(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCampaignContentSchema))
    dto: UpdateCampaignContentDto,
  ) {
    return this.campaignsService.updateContent(user.id, id, dto);
  }

  @Post(':id/content/template')
  selectTemplate(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(selectCampaignTemplateSchema))
    dto: SelectCampaignTemplateDto,
  ) {
    return this.campaignsService.selectTemplate(user.id, id, dto);
  }

  @Post(':id/content/reset')
  resetContent(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.campaignsService.resetContent(user.id, id);
  }

  @Post(':id/test')
  sendTestEmail(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(sendTestEmailSchema)) dto: SendTestEmailDto,
  ) {
    return this.campaignsService.sendTestEmail(user.id, id, dto);
  }

  @Post(':id/send')
  sendCampaign(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.campaignsService.sendCampaign(user.id, id);
  }

  @Post(':id/schedule')
  scheduleCampaign(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(scheduleCampaignSchema))
    dto: ScheduleCampaignDto,
  ) {
    return this.campaignsService.scheduleCampaign(user.id, id, dto);
  }

  @Post(':id/cancel')
  cancelCampaign(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.campaignsService.cancelCampaign(user.id, id);
  }

  @Get(':id/progress')
  getCampaignProgress(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.campaignsService.getCampaignProgress(user.id, id);
  }
}
