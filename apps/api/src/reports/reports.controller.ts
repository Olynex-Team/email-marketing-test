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
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('reports')
@UseGuards(AuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  getDashboard(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryDashboardReportsSchema))
    query: QueryDashboardReportsDto,
  ) {
    return this.reportsService.getDashboardOverview(user.id, query);
  }

  @Get('campaigns')
  getCampaigns(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryCampaignReportsSchema))
    query: QueryCampaignReportsDto,
  ) {
    return this.reportsService.getCampaignsReport(user.id, query);
  }

  @Get('delivery-stats')
  getDeliveryStats(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryDeliveryStatsSchema))
    query: QueryDeliveryStatsDto,
  ) {
    return this.reportsService.getDeliveryStatistics(user.id, query);
  }

  @Get('campaigns/:id')
  getCampaign(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.reportsService.getCampaignReport(user.id, id);
  }

  @Get('campaigns/:id/recipients')
  getRecipients(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryRecipientActivitySchema))
    query: QueryRecipientActivityDto,
  ) {
    return this.reportsService.getCampaignRecipientsActivity(
      user.id,
      id,
      query,
    );
  }

  @Get('campaigns/:id/activity')
  getActivity(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryRecipientActivitySchema))
    query: QueryRecipientActivityDto,
  ) {
    return this.reportsService.getCampaignRecipientsActivity(
      user.id,
      id,
      query,
    );
  }

  @Get('campaigns/:id/recipients/:recipientId/timeline')
  getRecipientTimeline(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Param('recipientId') recipientId: string,
  ) {
    return this.reportsService.getRecipientTimeline(user.id, id, recipientId);
  }

  @Get('campaigns/:id/links')
  getLinks(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.reportsService.getLinkAnalytics(user.id, id);
  }

  @Get('campaigns/:id/progress')
  getProgress(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.reportsService.getLiveProgress(user.id, id);
  }

  @Get('campaigns/:id/export')
  async exportCampaign(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Query(new ZodValidationPipe(exportReportSchema))
    query: ExportReportDto,
    @Res() res: Response,
  ) {
    const file = await this.reportsService.exportCampaignReport(
      user.id,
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
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.reportsService.getFormAnalytics(user.id, id);
  }

  @Get('landing-pages/:id/analytics')
  getLandingPageAnalytics(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.reportsService.getLandingPageAnalytics(user.id, id);
  }
}
