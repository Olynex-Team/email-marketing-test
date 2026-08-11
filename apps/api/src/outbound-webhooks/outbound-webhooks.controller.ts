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
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { createWebhookSchema, updateWebhookSchema } from '@repo/validation';
import { OutboundWebhooksService } from './outbound-webhooks.service';
import type {
  CreateOutboundWebhookDto,
  UpdateOutboundWebhookDto,
} from './dto/outbound-webhooks.dto';

@Controller('outbound-webhooks')
@UseGuards(AuthGuard)
export class OutboundWebhooksController {
  constructor(
    private readonly outboundWebhooksService: OutboundWebhooksService,
  ) {}

  @Post()
  @UsePipes(new ZodValidationPipe(createWebhookSchema))
  create(@CurrentUser() user: any, @Body() dto: CreateOutboundWebhookDto) {
    return this.outboundWebhooksService.createWebhook(
      user.accountId || user.id,
      dto,
    );
  }

  @Get()
  findAll(@CurrentUser() user: any) {
    return this.outboundWebhooksService.listWebhooks(user.accountId || user.id);
  }

  @Get(':id')
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.outboundWebhooksService.getWebhookById(
      user.accountId || user.id,
      id,
    );
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(updateWebhookSchema))
  update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateOutboundWebhookDto,
  ) {
    return this.outboundWebhooksService.updateWebhook(
      user.accountId || user.id,
      id,
      dto,
    );
  }

  @Delete(':id')
  remove(@CurrentUser() user: any, @Param('id') id: string) {
    return this.outboundWebhooksService.deleteWebhook(
      user.accountId || user.id,
      id,
    );
  }

  @Post(':id/secret/regenerate')
  regenerateSecret(@CurrentUser() user: any, @Param('id') id: string) {
    return this.outboundWebhooksService.regenerateSecret(
      user.accountId || user.id,
      id,
    );
  }

  @Get(':id/deliveries')
  listDeliveries(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 10;
    return this.outboundWebhooksService.listDeliveries(
      user.accountId || user.id,
      id,
      pageNum,
      limitNum,
    );
  }

  @Get(':id/deliveries/:deliveryId')
  getDeliveryDetail(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Param('deliveryId') deliveryId: string,
  ) {
    return this.outboundWebhooksService.getDeliveryDetail(
      user.accountId || user.id,
      id,
      deliveryId,
    );
  }

  @Post(':id/test')
  @UseGuards(InternalThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 requests per minute
  triggerTestWebhook(@CurrentUser() user: any, @Param('id') id: string) {
    return this.outboundWebhooksService.triggerTestWebhook(
      user.accountId || user.id,
      id,
    );
  }
}
