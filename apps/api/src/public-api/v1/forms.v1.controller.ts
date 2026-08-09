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
import { FormsService } from '../../forms/forms.service';
import {
  createFormSchema,
  updateFormSchema,
  queryFormsSchema,
  type CreateFormDto,
  type UpdateFormDto,
  type QueryFormsDto,
} from '@repo/validation';

@Throttle({ default: { limit: 120, ttl: 60000 } })
@Controller('v1/forms')
@UseGuards(ApiKeyGuard, ScopesGuard, PublicApiThrottlerGuard)
@UseInterceptors(
  PublicApiResponseInterceptor,
  IdempotencyInterceptor,
  ApiUsageInterceptor,
)
@UseFilters(PublicApiExceptionFilter)
export class FormsV1Controller {
  constructor(private readonly formsService: FormsService) {}

  @Get()
  @RequireScopes('forms:read')
  @UsePipes(new ZodValidationPipe(queryFormsSchema))
  findAll(
    @CurrentAccountId() accountId: string,
    @Query() query: QueryFormsDto,
  ) {
    return this.formsService.findAll(accountId, query);
  }

  @Get(':id')
  @RequireScopes('forms:read')
  findOne(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.formsService.findOne(accountId, id);
  }

  @Post()
  @RequireScopes('forms:write')
  @UsePipes(new ZodValidationPipe(createFormSchema))
  create(
    @CurrentAccountId() accountId: string,
    @Body() dto: CreateFormDto,
  ) {
    return this.formsService.create(accountId, dto);
  }

  @Patch(':id')
  @RequireScopes('forms:write')
  @UsePipes(new ZodValidationPipe(updateFormSchema))
  update(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
    @Body() dto: UpdateFormDto,
  ) {
    return this.formsService.update(accountId, id, dto);
  }
}
