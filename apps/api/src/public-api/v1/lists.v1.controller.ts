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
import { ListsService } from '../../lists/lists.service';
import {
  createListSchema,
  updateListSchema,
  queryListsSchema,
  type CreateListDto,
  type UpdateListDto,
  type QueryListsDto,
} from '@repo/validation';

@Throttle({ default: { limit: 120, ttl: 60000 } })
@Controller('v1/lists')
@UseGuards(ApiKeyGuard, ScopesGuard, PublicApiThrottlerGuard)
@UseInterceptors(
  PublicApiResponseInterceptor,
  IdempotencyInterceptor,
  ApiUsageInterceptor,
)
@UseFilters(PublicApiExceptionFilter)
export class ListsV1Controller {
  constructor(private readonly listsService: ListsService) {}

  @Get()
  @RequireScopes('lists:read')
  @UsePipes(new ZodValidationPipe(queryListsSchema))
  findAll(
    @CurrentAccountId() accountId: string,
    @Query() query: QueryListsDto,
  ) {
    return this.listsService.findAll(accountId, query);
  }

  @Get(':id')
  @RequireScopes('lists:read')
  findOne(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.listsService.findOne(accountId, id);
  }

  @Post()
  @RequireScopes('lists:write')
  @UsePipes(new ZodValidationPipe(createListSchema))
  create(
    @CurrentAccountId() accountId: string,
    @Body() dto: CreateListDto,
  ) {
    return this.listsService.create(accountId, dto);
  }

  @Patch(':id')
  @RequireScopes('lists:write')
  @UsePipes(new ZodValidationPipe(updateListSchema))
  update(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
    @Body() dto: UpdateListDto,
  ) {
    return this.listsService.update(accountId, id, dto);
  }

  @Delete(':id')
  @RequireScopes('lists:write')
  remove(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.listsService.remove(accountId, id);
  }
}
