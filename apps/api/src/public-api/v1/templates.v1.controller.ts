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
import { TemplatesService } from '../../templates/templates.service';
import {
  queryTemplatesSchema,
  type QueryTemplatesDto,
} from '@repo/validation';

@Throttle({ default: { limit: 120, ttl: 60000 } })
@Controller('v1/templates')
@UseGuards(ApiKeyGuard, ScopesGuard, PublicApiThrottlerGuard)
@UseInterceptors(
  PublicApiResponseInterceptor,
  ApiUsageInterceptor,
)
@UseFilters(PublicApiExceptionFilter)
export class TemplatesV1Controller {
  constructor(private readonly templatesService: TemplatesService) {}

  @Get()
  @RequireScopes('templates:read')
  @UsePipes(new ZodValidationPipe(queryTemplatesSchema))
  findAll(
    @CurrentAccountId() accountId: string,
    @Query() query: QueryTemplatesDto,
  ) {
    return this.templatesService.findAll(accountId, query);
  }

  @Get(':id')
  @RequireScopes('templates:read')
  findOne(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.templatesService.findOne(accountId, id);
  }
}
