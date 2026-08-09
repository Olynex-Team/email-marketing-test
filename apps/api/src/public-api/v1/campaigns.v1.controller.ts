import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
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
import { RequireIdempotency } from '../../common/decorators/require-idempotency.decorator';
import { CurrentAccountId } from '../../auth/decorators/current-account-id.decorator';
import { CurrentApiKey } from '../../auth/decorators/current-api-key.decorator';
import { PublicApiResponseInterceptor } from '../../common/interceptors/public-api-response.interceptor';
import { IdempotencyInterceptor } from '../../common/interceptors/idempotency.interceptor';
import { ApiUsageInterceptor } from '../../common/interceptors/api-usage.interceptor';
import { PublicApiExceptionFilter } from '../../common/filters/public-api-exception.filter';
import { PublicApiThrottlerGuard } from '../../common/guards/public-api-throttler.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CampaignsService } from '../../campaigns/campaigns.service';
import {
  createCampaignSchema,
  updateCampaignSchema,
  queryCampaignsSchema,
  type CreateCampaignDto,
  type UpdateCampaignDto,
  type QueryCampaignsDto,
} from '@repo/validation';
import type { ApiKey } from '@repo/database';

@Throttle({ default: { limit: 120, ttl: 60000 } })
@Controller('v1/campaigns')
@UseGuards(ApiKeyGuard, ScopesGuard, PublicApiThrottlerGuard)
@UseInterceptors(
  PublicApiResponseInterceptor,
  IdempotencyInterceptor,
  ApiUsageInterceptor,
)
@UseFilters(PublicApiExceptionFilter)
export class CampaignsV1Controller {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Get()
  @RequireScopes('campaigns:read')
  @UsePipes(new ZodValidationPipe(queryCampaignsSchema))
  findAll(
    @CurrentAccountId() accountId: string,
    @Query() query: QueryCampaignsDto,
  ) {
    return this.campaignsService.findAll(accountId, query);
  }

  @Get(':id')
  @RequireScopes('campaigns:read')
  findOne(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.campaignsService.findOne(accountId, id);
  }

  @Post()
  @RequireScopes('campaigns:write')
  @UsePipes(new ZodValidationPipe(createCampaignSchema))
  create(
    @CurrentAccountId() accountId: string,
    @CurrentApiKey() apiKey: ApiKey,
    @Body() dto: CreateCampaignDto,
  ) {
    return this.campaignsService.create(accountId, dto, apiKey.createdById || undefined);
  }

  @Patch(':id')
  @RequireScopes('campaigns:write')
  @UsePipes(new ZodValidationPipe(updateCampaignSchema))
  update(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCampaignDto,
  ) {
    return this.campaignsService.update(accountId, id, dto);
  }

  /**
   * High-risk operation: Initiates campaign dispatch.
   * Strictly requires campaigns:write scope AND an Idempotency-Key header.
   * Fully delegates readiness validation, suppression, and queue dispatch to CampaignsService.
   */
  @Post(':id/send')
  @RequireScopes('campaigns:write')
  @RequireIdempotency()
  send(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.campaignsService.sendCampaign(accountId, id);
  }
}
