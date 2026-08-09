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
import { CurrentAccountId } from '../../auth/decorators/current-account-id.decorator';
import { PublicApiResponseInterceptor } from '../../common/interceptors/public-api-response.interceptor';
import { IdempotencyInterceptor } from '../../common/interceptors/idempotency.interceptor';
import { ApiUsageInterceptor } from '../../common/interceptors/api-usage.interceptor';
import { PublicApiExceptionFilter } from '../../common/filters/public-api-exception.filter';
import { PublicApiThrottlerGuard } from '../../common/guards/public-api-throttler.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { LandingPagesService } from '../../landing-pages/landing-pages.service';
import {
  createLandingPageSchema,
  updateLandingPageSchema,
  queryLandingPagesSchema,
  type CreateLandingPageDto,
  type UpdateLandingPageDto,
  type QueryLandingPagesDto,
} from '@repo/validation';

@Throttle({ default: { limit: 120, ttl: 60000 } })
@Controller('v1/landing-pages')
@UseGuards(ApiKeyGuard, ScopesGuard, PublicApiThrottlerGuard)
@UseInterceptors(
  PublicApiResponseInterceptor,
  IdempotencyInterceptor,
  ApiUsageInterceptor,
)
@UseFilters(PublicApiExceptionFilter)
export class LandingPagesV1Controller {
  constructor(private readonly landingPagesService: LandingPagesService) {}

  @Get()
  @RequireScopes('landing_pages:read')
  @UsePipes(new ZodValidationPipe(queryLandingPagesSchema))
  findAll(
    @CurrentAccountId() accountId: string,
    @Query() query: QueryLandingPagesDto,
  ) {
    return this.landingPagesService.findAll(accountId, query);
  }

  @Get(':id')
  @RequireScopes('landing_pages:read')
  findOne(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.landingPagesService.findOne(accountId, id);
  }

  @Post()
  @RequireScopes('landing_pages:write')
  @UsePipes(new ZodValidationPipe(createLandingPageSchema))
  create(
    @CurrentAccountId() accountId: string,
    @Body() dto: CreateLandingPageDto,
  ) {
    return this.landingPagesService.create(accountId, dto);
  }

  @Patch(':id')
  @RequireScopes('landing_pages:write')
  @UsePipes(new ZodValidationPipe(updateLandingPageSchema))
  update(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
    @Body() dto: UpdateLandingPageDto,
  ) {
    return this.landingPagesService.update(accountId, id, dto);
  }

  @Post(':id/publish')
  @RequireScopes('landing_pages:write')
  publish(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.landingPagesService.publish(accountId, id);
  }
}
