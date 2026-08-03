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
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('segments')
@UseGuards(AuthGuard)
export class SegmentsController {
  constructor(private readonly segmentsService: SegmentsService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createSegmentSchema))
    createSegmentDto: CreateSegmentDto,
  ) {
    return this.segmentsService.create(user.id, createSegmentDto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(querySegmentsSchema))
    query: QuerySegmentsDto,
  ) {
    return this.segmentsService.findAll(user.id, query);
  }

  @Get('filter-options')
  getFilterOptions(@CurrentUser() user: { id: string }) {
    return this.segmentsService.getFilterOptions(user.id);
  }

  @Post('preview')
  previewRules(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(previewSegmentRulesSchema))
    previewDto: PreviewSegmentRulesDto,
  ) {
    return this.segmentsService.previewRules(user.id, previewDto);
  }

  @Get(':id')
  findOne(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.segmentsService.findOne(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateSegmentSchema))
    updateSegmentDto: UpdateSegmentDto,
  ) {
    return this.segmentsService.update(user.id, id, updateSegmentDto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.segmentsService.remove(user.id, id);
  }

  @Post(':id/preview')
  previewSegmentWithRules(
    @CurrentUser() user: { id: string },
    @Param('id') _id: string,
    @Body(new ZodValidationPipe(previewSegmentRulesSchema))
    previewDto: PreviewSegmentRulesDto,
  ) {
    return this.segmentsService.previewRules(user.id, previewDto);
  }

  @Get(':id/contacts')
  getSegmentContacts(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Query(new ZodValidationPipe(querySegmentContactsSchema))
    query: QuerySegmentContactsDto,
  ) {
    return this.segmentsService.getSegmentContacts(user.id, id, query);
  }
}
