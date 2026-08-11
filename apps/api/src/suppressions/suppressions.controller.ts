import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SuppressionsService } from './services/suppressions.service';
import { SuppressionSource } from '@repo/database';

import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import {
  SUPPRESSION_IMPORT_QUEUE_NAME,
  SUPPRESSION_EXPORT_QUEUE_NAME,
  SuppressionJobActions,
} from '@repo/queue';
import {
  querySuppressionsSchema,
  createSuppressionSchema,
  exportSuppressionsSchema,
} from '@repo/validation';
import type {
  QuerySuppressionsDto,
  CreateSuppressionDto,
  ExportSuppressionsDto,
} from '@repo/validation';

@UseGuards(AuthGuard)
@Controller('suppressions')
export class SuppressionsController {
  constructor(
    private readonly suppressionsService: SuppressionsService,
    @InjectQueue(SUPPRESSION_IMPORT_QUEUE_NAME)
    private readonly importQueue: Queue,
    @InjectQueue(SUPPRESSION_EXPORT_QUEUE_NAME)
    private readonly exportQueue: Queue,
  ) {}

  @Get()
  async getSuppressions(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(querySuppressionsSchema))
    query: QuerySuppressionsDto,
  ) {
    return this.suppressionsService.getSuppressions(user.id, query);
  }

  @Get(':id')
  async getSuppression(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.suppressionsService.getSuppressionById(user.id, id);
  }

  @Post()
  async createSuppression(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createSuppressionSchema))
    body: CreateSuppressionDto,
  ) {
    return this.suppressionsService.createSuppression({
      accountId: user.id,
      email: body.email,
      reason: body.reason,
      source: SuppressionSource.MANUAL,
      notes: body.notes,
    });
  }

  @Post('import')
  async importSuppressions(
    @CurrentUser() user: { id: string },
    @Body() body: { fileUrl: string; mapping: Record<string, string> },
  ) {
    const job = await this.importQueue.add(
      SuppressionJobActions.PROCESS_IMPORT,
      {
        accountId: user.id,
        fileUrl: body.fileUrl,
        mapping: body.mapping || {},
        source: 'IMPORT',
      },
    );
    return { jobId: job.id };
  }

  @Post('export')
  async exportSuppressions(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(exportSuppressionsSchema))
    body: ExportSuppressionsDto,
  ) {
    const job = await this.exportQueue.add(
      SuppressionJobActions.PROCESS_EXPORT,
      {
        accountId: user.id,
        filters: {
          reason: body.reason,
          active: body.active,
        },
        exportId: `export_${Date.now()}`,
      },
    );
    return { jobId: job.id };
  }

  @Post(':id/restore')
  async restoreSuppression(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.suppressionsService.restoreSuppression(user.id, id, user.id);
  }

  @Delete(':id')
  async deleteSuppression(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    // Alias for restore to preserve audit log
    return this.suppressionsService.restoreSuppression(user.id, id, user.id);
  }
}
