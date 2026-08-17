import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  UsePipes,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { InternalThrottlerGuard } from '../common/guards/internal-throttler.guard';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { createWebhookSchema, updateWebhookSchema } from '@repo/validation';
import { OutboundWebhooksService } from './outbound-webhooks.service';
import type {
  CreateOutboundWebhookDto,
  UpdateOutboundWebhookDto,
} from './dto/outbound-webhooks.dto';

@Controller('outbound-webhooks')
@UseGuards(AuthGuard, WorkspaceGuard)
export class OutboundWebhooksController {
  constructor(
    private readonly outboundWebhooksService: OutboundWebhooksService,
  ) {}

  @Post()
  @UsePipes(new ZodValidationPipe(createWebhookSchema))
  create(@CurrentWorkspaceId() accountId: string, @Body() dto: CreateOutboundWebhookDto) {
    return this.outboundWebhooksService.createWebhook(
      accountId,
      dto,
    );
  }

  @Get()
  findAll(@CurrentWorkspaceId() accountId: string) {
    return this.outboundWebhooksService.listWebhooks(accountId);
  }

  @Get(':id')
  findOne(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.outboundWebhooksService.getWebhookById(
      accountId,
      id,
    );
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(updateWebhookSchema))
  update(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body() dto: UpdateOutboundWebhookDto,
  ) {
    return this.outboundWebhooksService.updateWebhook(
      accountId,
      id,
      dto,
    );
  }

  @Delete(':id')
  remove(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.outboundWebhooksService.deleteWebhook(
      accountId,
      id,
    );
  }

  @Post(':id/secret/regenerate')
  regenerateSecret(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.outboundWebhooksService.regenerateSecret(
      accountId,
      id,
    );
  }

  @Get(':id/deliveries')
  listDeliveries(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 10;
    return this.outboundWebhooksService.listDeliveries(
      accountId,
      id,
      pageNum,
      limitNum,
    );
  }

  @Get(':id/deliveries/:deliveryId')
  getDeliveryDetail(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Param('deliveryId') deliveryId: string,
  ) {
    return this.outboundWebhooksService.getDeliveryDetail(
      accountId,
      id,
      deliveryId,
    );
  }

  @Post(':id/test')
  @UseGuards(InternalThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 requests per minute
  triggerTestWebhook(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.outboundWebhooksService.triggerTestWebhook(
      accountId,
      id,
    );
  }
}
