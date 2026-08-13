import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SegmentsService } from './segments.service';
import type {
  CreateSegmentDto,
  UpdateSegmentDto,
  QuerySegmentsDto,
  PreviewSegmentRulesDto,
  QuerySegmentContactsDto,
} from './dto/segments.dto';
import {
  createSegmentSchema,
  updateSegmentSchema,
  querySegmentsSchema,
  previewSegmentRulesSchema,
  querySegmentContactsSchema,
} from './dto/segments.dto';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('segments')
@UseGuards(AuthGuard, WorkspaceGuard)
export class SegmentsController {
  constructor(private readonly segmentsService: SegmentsService) {}

  @Post()
  create(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createSegmentSchema))
    createSegmentDto: CreateSegmentDto,
  ) {
    return this.segmentsService.create(accountId, createSegmentDto);
  }

  @Get()
  findAll(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(querySegmentsSchema))
    query: QuerySegmentsDto,
  ) {
    return this.segmentsService.findAll(accountId, query);
  }

  @Get('filter-options')
  getFilterOptions(@CurrentWorkspaceId() accountId: string) {
    return this.segmentsService.getFilterOptions(accountId);
  }

  @Post('preview')
  previewRules(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(previewSegmentRulesSchema))
    previewDto: PreviewSegmentRulesDto,
  ) {
    return this.segmentsService.previewRules(accountId, previewDto);
  }

  @Get(':id')
  findOne(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.segmentsService.findOne(accountId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateSegmentSchema))
    updateSegmentDto: UpdateSegmentDto,
  ) {
    return this.segmentsService.update(accountId, id, updateSegmentDto);
  }

  @Delete(':id')
  remove(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.segmentsService.remove(accountId, id);
  }

  @Post(':id/preview')
  previewSegmentWithRules(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') _id: string,
    @Body(new ZodValidationPipe(previewSegmentRulesSchema))
    previewDto: PreviewSegmentRulesDto,
  ) {
    return this.segmentsService.previewRules(accountId, previewDto);
  }

  @Get(':id/contacts')
  getSegmentContacts(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Query(new ZodValidationPipe(querySegmentContactsSchema))
    query: QuerySegmentContactsDto,
  ) {
    return this.segmentsService.getSegmentContacts(accountId, id, query);
  }
}
