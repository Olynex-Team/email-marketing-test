import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UseFilters,
  UsePipes,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiKeyGuard } from '../../auth/guards/api-key.guard';
import { ScopesGuard } from '../../auth/guards/scopes.guard';
import { RequireScopes } from '../../auth/decorators/require-scopes.decorator';
import { CurrentAccountId } from '../../auth/decorators/current-account-id.decorator';
import { PublicApiResponseInterceptor } from '../../common/interceptors/public-api-response.interceptor';
import { ApiUsageInterceptor } from '../../common/interceptors/api-usage.interceptor';
import { PublicApiExceptionFilter } from '../../common/filters/public-api-exception.filter';
import { PublicApiThrottlerGuard } from '../../common/guards/public-api-throttler.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ReportsService } from '../../reports/reports.service';
import {
  queryDashboardReportsSchema,
  type QueryDashboardReportsDto,
} from '../../reports/dto/reports.dto';

@Throttle({ default: { limit: 120, ttl: 60000 } })
@Controller('v1/reports')
@UseGuards(ApiKeyGuard, ScopesGuard, PublicApiThrottlerGuard)
@UseInterceptors(
  PublicApiResponseInterceptor,
  ApiUsageInterceptor,
)
@UseFilters(PublicApiExceptionFilter)
export class ReportsV1Controller {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  @RequireScopes('reports:read')
  @UsePipes(new ZodValidationPipe(queryDashboardReportsSchema))
  getAccountAnalytics(
    @CurrentAccountId() accountId: string,
    @Query() query: QueryDashboardReportsDto,
  ) {
    return this.reportsService.getDashboardOverview(accountId, query);
  }

  @Get('campaigns/:campaignId')
  @RequireScopes('reports:read')
  getCampaignAnalytics(
    @CurrentAccountId() accountId: string,
    @Param('campaignId') campaignId: string,
  ) {
    return this.reportsService.getCampaignReport(accountId, campaignId);
  }
}
