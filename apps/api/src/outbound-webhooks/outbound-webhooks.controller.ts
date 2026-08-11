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
} from '@nestjs/common';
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
}
