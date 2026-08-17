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
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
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

@UseGuards(AuthGuard, WorkspaceGuard)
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
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(querySuppressionsSchema))
    query: QuerySuppressionsDto,
  ) {
    return this.suppressionsService.getSuppressions(accountId, query);
  }

  @Get(':id')
  async getSuppression(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.suppressionsService.getSuppressionById(accountId, id);
  }

  @Post()
  async createSuppression(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createSuppressionSchema))
    body: CreateSuppressionDto,
  ) {
    return this.suppressionsService.createSuppression({
      accountId: accountId,
      email: body.email,
      reason: body.reason,
      source: SuppressionSource.MANUAL,
      notes: body.notes,
    });
  }

  @Post('import')
  async importSuppressions(
    @CurrentWorkspaceId() accountId: string,
    @Body() body: { fileUrl: string; mapping: Record<string, string> },
  ) {
    const job = await this.importQueue.add(
      SuppressionJobActions.PROCESS_IMPORT,
      {
        accountId: accountId,
        fileUrl: body.fileUrl,
        mapping: body.mapping || {},
        source: 'IMPORT',
      },
    );
    return { jobId: job.id };
  }

  @Post('export')
  async exportSuppressions(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(exportSuppressionsSchema))
    body: ExportSuppressionsDto,
  ) {
    const job = await this.exportQueue.add(
      SuppressionJobActions.PROCESS_EXPORT,
      {
        accountId: accountId,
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
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.suppressionsService.restoreSuppression(accountId, id, accountId);
  }

  @Delete(':id')
  async deleteSuppression(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
  ) {
    // Alias for restore to preserve audit log
    return this.suppressionsService.restoreSuppression(accountId, id, accountId);
  }
}
