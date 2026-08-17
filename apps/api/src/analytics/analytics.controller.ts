import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentAccountId } from '../auth/decorators/current-account-id.decorator';

@Controller('analytics')
@UseGuards(AuthGuard, WorkspaceGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('transactional')
  async getTransactionalMetrics(
    @CurrentAccountId() accountId: string,
    @Query('startDate') startDateQuery?: string,
    @Query('endDate') endDateQuery?: string,
  ) {
    const endDate = endDateQuery ? new Date(endDateQuery) : new Date();
    const startDate = startDateQuery
      ? new Date(startDateQuery)
      : new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000); // Default to 30 days

    return this.analyticsService.getTransactionalMetrics(
      accountId,
      startDate,
      endDate,
    );
  }
}
