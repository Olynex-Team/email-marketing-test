import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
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
import { TagsService } from '../../tags/tags.service';
import {
  createTagSchema,
  updateTagSchema,
  queryTagsSchema,
  type CreateTagDto,
  type UpdateTagDto,
  type QueryTagsDto,
} from '@repo/validation';

@Throttle({ default: { limit: 120, ttl: 60000 } })
@Controller('v1/tags')
@UseGuards(ApiKeyGuard, ScopesGuard, PublicApiThrottlerGuard)
@UseInterceptors(
  PublicApiResponseInterceptor,
  IdempotencyInterceptor,
  ApiUsageInterceptor,
)
@UseFilters(PublicApiExceptionFilter)
export class TagsV1Controller {
  constructor(private readonly tagsService: TagsService) {}

  @Get()
  @RequireScopes('tags:read')
  @UsePipes(new ZodValidationPipe(queryTagsSchema))
  findAll(
    @CurrentAccountId() accountId: string,
    @Query() query: QueryTagsDto,
  ) {
    return this.tagsService.findAll(accountId, query);
  }

  @Post()
  @RequireScopes('tags:write')
  @UsePipes(new ZodValidationPipe(createTagSchema))
  create(
    @CurrentAccountId() accountId: string,
    @Body() dto: CreateTagDto,
  ) {
    return this.tagsService.create(accountId, dto);
  }

  @Patch(':id')
  @RequireScopes('tags:write')
  @UsePipes(new ZodValidationPipe(updateTagSchema))
  update(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
    @Body() dto: UpdateTagDto,
  ) {
    return this.tagsService.update(accountId, id, dto);
  }

  @Delete(':id')
  @RequireScopes('tags:write')
  remove(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.tagsService.remove(accountId, id);
  }
}
