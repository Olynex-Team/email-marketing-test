import { Controller, Get, Param, Query, UseGuards, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ReportsService } from './reports.service';
import {
  queryDashboardReportsSchema,
  queryCampaignReportsSchema,
  queryRecipientActivitySchema,
  queryDeliveryStatsSchema,
  exportReportSchema,
} from './dto/reports.dto';
import type {
  QueryDashboardReportsDto,
  QueryCampaignReportsDto,
  QueryRecipientActivityDto,
  QueryDeliveryStatsDto,
  ExportReportDto,
} from './dto/reports.dto';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('reports')
@UseGuards(AuthGuard, WorkspaceGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  getDashboard(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryDashboardReportsSchema))
    query: QueryDashboardReportsDto,
  ) {
    return this.reportsService.getDashboardOverview(accountId, query);
  }

  @Get('campaigns')
  getCampaigns(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryCampaignReportsSchema))
    query: QueryCampaignReportsDto,
  ) {
    return this.reportsService.getCampaignsReport(accountId, query);
  }

  @Get('delivery-stats')
  getDeliveryStats(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryDeliveryStatsSchema))
    query: QueryDeliveryStatsDto,
  ) {
    return this.reportsService.getDeliveryStatistics(accountId, query);
  }

  @Get('campaigns/:id')
  getCampaign(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.reportsService.getCampaignReport(accountId, id);
  }

  @Get('campaigns/:id/recipients')
  getRecipients(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryRecipientActivitySchema))
    query: QueryRecipientActivityDto,
  ) {
    return this.reportsService.getCampaignRecipientsActivity(
      accountId,
      id,
      query,
    );
  }

  @Get('campaigns/:id/activity')
  getActivity(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryRecipientActivitySchema))
    query: QueryRecipientActivityDto,
  ) {
    return this.reportsService.getCampaignRecipientsActivity(
      accountId,
      id,
      query,
    );
  }

  @Get('campaigns/:id/recipients/:recipientId/timeline')
  getRecipientTimeline(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Param('recipientId') recipientId: string,
  ) {
    return this.reportsService.getRecipientTimeline(accountId, id, recipientId);
  }

  @Get('campaigns/:id/links')
  getLinks(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.reportsService.getLinkAnalytics(accountId, id);
  }

  @Get('campaigns/:id/progress')
  getProgress(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.reportsService.getLiveProgress(accountId, id);
  }

  @Get('campaigns/:id/export')
  async exportCampaign(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Query(new ZodValidationPipe(exportReportSchema))
    query: ExportReportDto,
    @Res() res: Response,
  ) {
    const file = await this.reportsService.exportCampaignReport(
      accountId,
      id,
      query,
    );
    res.setHeader('Content-Type', file.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${file.filename}"`,
    );
    res.send(file.content);
  }

  @Get('forms/:id/analytics')
  getFormAnalytics(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.reportsService.getFormAnalytics(accountId, id);
  }

  @Get('landing-pages/:id/analytics')
  getLandingPageAnalytics(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.reportsService.getLandingPageAnalytics(accountId, id);
  }
}
