import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UseFilters,
} from '@nestjs/common';
import { ApiKeyGuard } from '../../auth/guards/api-key.guard';
import { ScopesGuard } from '../../auth/guards/scopes.guard';
import { PublicApiThrottlerGuard } from '../../common/guards/public-api-throttler.guard';
import { ApiUsageInterceptor } from '../../common/interceptors/api-usage.interceptor';
import { PublicApiResponseInterceptor } from '../../common/interceptors/public-api-response.interceptor';
import { PublicApiExceptionFilter } from '../../common/filters/public-api-exception.filter';
import { RequireScopes } from '../../auth/decorators/require-scopes.decorator';
import { CurrentAccountId } from '../../auth/decorators/current-account-id.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { createWebhookSchema, updateWebhookSchema } from '@repo/validation';
import { OutboundWebhooksService } from '../../outbound-webhooks/outbound-webhooks.service';
import type {
  CreateOutboundWebhookDto,
  UpdateOutboundWebhookDto,
} from '../../outbound-webhooks/dto/outbound-webhooks.dto';

@Controller('v1/webhooks')
@UseGuards(ApiKeyGuard, ScopesGuard, PublicApiThrottlerGuard)
@UseInterceptors(PublicApiResponseInterceptor, ApiUsageInterceptor)
@UseFilters(PublicApiExceptionFilter)
export class OutboundWebhooksV1Controller {
  constructor(
    private readonly outboundWebhooksService: OutboundWebhooksService,
  ) {}

  @Get()
  @RequireScopes('integrations:read')
  async listWebhooks(@CurrentAccountId() accountId: string) {
    return this.outboundWebhooksService.listWebhooks(accountId);
  }

  @Get(':id')
  @RequireScopes('integrations:read')
  async getWebhook(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.outboundWebhooksService.getWebhookById(accountId, id);
  }

  @Post()
  @RequireScopes('integrations:write')
  async createWebhook(
    @CurrentAccountId() accountId: string,
    @Body(new ZodValidationPipe(createWebhookSchema))
    dto: CreateOutboundWebhookDto,
  ) {
    return this.outboundWebhooksService.createWebhook(accountId, dto);
  }

  @Patch(':id')
  @RequireScopes('integrations:write')
  async updateWebhook(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateWebhookSchema))
    dto: UpdateOutboundWebhookDto,
  ) {
    return this.outboundWebhooksService.updateWebhook(accountId, id, dto);
  }

  @Delete(':id')
  @RequireScopes('integrations:write')
  async deleteWebhook(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.outboundWebhooksService.deleteWebhook(accountId, id);
  }

  @Post(':id/secret/regenerate')
  @RequireScopes('integrations:write')
  async regenerateSecret(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.outboundWebhooksService.regenerateSecret(accountId, id);
  }
}
