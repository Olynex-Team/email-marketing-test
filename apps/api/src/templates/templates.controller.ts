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
import { TemplatesService } from './templates.service';
import type {
  CreateTemplateDto,
  UpdateTemplateDto,
  QueryTemplatesDto,
  UpdateTemplateBuilderDto,
} from './dto/templates.dto';
import {
  createTemplateSchema,
  updateTemplateSchema,
  queryTemplatesSchema,
  updateTemplateBuilderSchema,
} from './dto/templates.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('templates')
@UseGuards(AuthGuard)
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createTemplateSchema))
    createTemplateDto: CreateTemplateDto,
  ) {
    return this.templatesService.create(user.id, createTemplateDto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryTemplatesSchema))
    query: QueryTemplatesDto,
  ) {
    return this.templatesService.findAll(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.templatesService.findOne(user.id, id);
  }

  @Get(':id/preview')
  preview(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.templatesService.getPreview(user.id, id);
  }

  @Get(':id/builder')
  getBuilder(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.templatesService.getBuilder(user.id, id);
  }

  @Patch(':id/builder')
  updateBuilder(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateTemplateBuilderSchema))
    dto: UpdateTemplateBuilderDto,
  ) {
    return this.templatesService.updateBuilder(user.id, id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateTemplateSchema))
    updateTemplateDto: UpdateTemplateDto,
  ) {
    return this.templatesService.update(user.id, id, updateTemplateDto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.templatesService.remove(user.id, id);
  }

  @Post(':id/duplicate')
  duplicate(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.templatesService.duplicate(user.id, id);
  }
}
