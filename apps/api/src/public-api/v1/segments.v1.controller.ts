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
import { SegmentsService } from '../../segments/segments.service';
import {
  querySegmentsSchema,
  type QuerySegmentsDto,
} from '@repo/validation';

@Throttle({ default: { limit: 120, ttl: 60000 } })
@Controller('v1/segments')
@UseGuards(ApiKeyGuard, ScopesGuard, PublicApiThrottlerGuard)
@UseInterceptors(
  PublicApiResponseInterceptor,
  ApiUsageInterceptor,
)
@UseFilters(PublicApiExceptionFilter)
export class SegmentsV1Controller {
  constructor(private readonly segmentsService: SegmentsService) {}

  @Get()
  @RequireScopes('segments:read')
  @UsePipes(new ZodValidationPipe(querySegmentsSchema))
  findAll(
    @CurrentAccountId() accountId: string,
    @Query() query: QuerySegmentsDto,
  ) {
    return this.segmentsService.findAll(accountId, query);
  }

  @Get(':id')
  @RequireScopes('segments:read')
  findOne(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.segmentsService.findOne(accountId, id);
  }
}
