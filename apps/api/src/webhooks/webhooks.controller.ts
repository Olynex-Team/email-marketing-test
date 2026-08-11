// apps/api/src/webhooks/webhooks.controller.ts
import {
  Controller,
  Post,
  Get,
  Req,
  Param,
  Body,
  Headers,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request } from 'express';
import { WebhooksService } from './webhooks.service';
import { WebhookRequestContext } from './interfaces/provider-webhook-handler.interface';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  /**
   * Amazon SES / SNS Inbound Webhook
   */
  @Post('aws-ses')
  @HttpCode(HttpStatus.OK)
  async handleAwsSes(
    @Req() req: Request,
    @Body() body: any,
    @Headers() headers: Record<string, string>,
    @Query() query: Record<string, any>,
  ) {
    const context: WebhookRequestContext = {
      headers,
      body,
      query,
      rawBody: (req as any).rawBody,
    };
    return this.webhooksService.handleIncomingWebhook('AWS_SES', context);
  }

  /**
   * Amazon SES / SNS Account-Scoped Webhook
   */
  @Post('aws-ses/:accountId')
  @HttpCode(HttpStatus.OK)
  async handleAwsSesScoped(
    @Req() req: Request,
    @Param('accountId') accountId: string,
    @Body() body: any,
    @Headers() headers: Record<string, string>,
    @Query() query: Record<string, any>,
  ) {
    const context: WebhookRequestContext = {
      headers,
      body,
      query,
      accountId,
      rawBody: (req as any).rawBody,
    };
    return this.webhooksService.handleIncomingWebhook('AWS_SES', context);
  }

  /**
   * Postmark Inbound Webhook
   */
  @Post('postmark')
  @HttpCode(HttpStatus.OK)
  async handlePostmark(
    @Req() req: Request,
    @Body() body: any,
    @Headers() headers: Record<string, string>,
    @Query() query: Record<string, any>,
  ) {
    const context: WebhookRequestContext = {
      headers,
      body,
      query,
      rawBody: (req as any).rawBody,
    };
    return this.webhooksService.handleIncomingWebhook('POSTMARK', context);
  }

  /**
   * Postmark Account-Scoped Webhook
   */
  @Post('postmark/:accountId')
  @HttpCode(HttpStatus.OK)
  async handlePostmarkScoped(
    @Req() req: Request,
    @Param('accountId') accountId: string,
    @Body() body: any,
    @Headers() headers: Record<string, string>,
    @Query() query: Record<string, any>,
  ) {
    const context: WebhookRequestContext = {
      headers,
      body,
      query,
      accountId,
      rawBody: (req as any).rawBody,
    };
    return this.webhooksService.handleIncomingWebhook('POSTMARK', context);
  }

  /**
   * Resend Inbound Webhook (Svix)
   */
  @Post('resend')
  @HttpCode(HttpStatus.OK)
  async handleResend(
    @Req() req: Request,
    @Body() body: any,
    @Headers() headers: Record<string, string>,
    @Query() query: Record<string, any>,
  ) {
    const context: WebhookRequestContext = {
      headers,
      body,
      query,
      rawBody: (req as any).rawBody,
    };
    return this.webhooksService.handleIncomingWebhook('RESEND', context);
  }

  /**
   * Resend Account-Scoped Webhook
   */
  @Post('resend/:accountId')
  @HttpCode(HttpStatus.OK)
  async handleResendScoped(
    @Req() req: Request,
    @Param('accountId') accountId: string,
    @Body() body: any,
    @Headers() headers: Record<string, string>,
    @Query() query: Record<string, any>,
  ) {
    const context: WebhookRequestContext = {
      headers,
      body,
      query,
      accountId,
      rawBody: (req as any).rawBody,
    };
    return this.webhooksService.handleIncomingWebhook('RESEND', context);
  }

  /**
   * Health Check Endpoint
   */
  @Get('health')
  getHealth() {
    return this.webhooksService.getHealth();
  }

  /**
   * Operational Diagnostics & Metrics Endpoint
   */
  @Get('metrics')
  getMetrics() {
    return this.webhooksService.getMetrics();
  }
}
