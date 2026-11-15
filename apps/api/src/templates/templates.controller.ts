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
import type { TemplatePresetCategory } from '@repo/validation';
import { TemplatesService } from './templates.service';
import type {
  CreateTemplateDto,
  UpdateTemplateDto,
  QueryTemplatesDto,
  UpdateTemplateBuilderDto,
  CreateTemplateFromPresetDto,
  SendTemplateTestEmailDto,
} from './dto/templates.dto';
import {
  createTemplateSchema,
  updateTemplateSchema,
  queryTemplatesSchema,
  updateTemplateBuilderSchema,
  createTemplateFromPresetSchema,
  sendTemplateTestEmailSchema,
} from './dto/templates.dto';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('templates')
@UseGuards(AuthGuard, WorkspaceGuard)
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  @Post()
  create(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createTemplateSchema))
    createTemplateDto: CreateTemplateDto,
  ) {
    return this.templatesService.create(accountId, createTemplateDto);
  }

  @Get('presets')
  getPresets(
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.templatesService.getPresets({
      category: category as TemplatePresetCategory | 'all' | undefined,
      search,
    });
  }

  @Post('from-preset')
  createFromPreset(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createTemplateFromPresetSchema))
    dto: CreateTemplateFromPresetDto,
  ) {
    return this.templatesService.createFromPreset(accountId, dto);
  }

  @Get()
  findAll(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryTemplatesSchema))
    query: QueryTemplatesDto,
  ) {
    return this.templatesService.findAll(accountId, query);
  }

  @Get(':id')
  findOne(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.templatesService.findOne(accountId, id);
  }

  @Get(':id/preview')
  preview(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.templatesService.getPreview(accountId, id);
  }

  @Get(':id/builder')
  getBuilder(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.templatesService.getBuilder(accountId, id);
  }

  @Patch(':id/builder')
  updateBuilder(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateTemplateBuilderSchema))
    dto: UpdateTemplateBuilderDto,
  ) {
    return this.templatesService.updateBuilder(accountId, id, dto);
  }

  @Patch(':id')
  update(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateTemplateSchema))
    updateTemplateDto: UpdateTemplateDto,
  ) {
    return this.templatesService.update(accountId, id, updateTemplateDto);
  }

  @Delete(':id')
  remove(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.templatesService.remove(accountId, id);
  }

  @Post(':id/duplicate')
  duplicate(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.templatesService.duplicate(accountId, id);
  }

  @Post(':id/test-send')
  sendTestEmail(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(sendTemplateTestEmailSchema))
    dto: SendTemplateTestEmailDto,
  ) {
    return this.templatesService.sendTestEmail(accountId, id, dto);
  }
}
