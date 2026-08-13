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
import { FormsService } from './forms.service';
import type {
  CreateFormDto,
  UpdateFormDto,
  QueryFormsDto,
} from './dto/forms.dto';
import {
  createFormSchema,
  updateFormSchema,
  queryFormsSchema,
} from './dto/forms.dto';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('forms')
@UseGuards(AuthGuard, WorkspaceGuard)
export class FormsController {
  constructor(private readonly formsService: FormsService) {}

  @Post()
  create(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createFormSchema))
    createFormDto: CreateFormDto,
  ) {
    return this.formsService.create(accountId, createFormDto);
  }

  @Get()
  findAll(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryFormsSchema))
    query: QueryFormsDto,
  ) {
    return this.formsService.findAll(accountId, query);
  }

  @Get('options')
  getOptions(@CurrentWorkspaceId() accountId: string) {
    return this.formsService.getOptions(accountId);
  }

  @Get(':id')
  findOne(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.formsService.findOne(accountId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateFormSchema))
    updateFormDto: UpdateFormDto,
  ) {
    return this.formsService.update(accountId, id, updateFormDto);
  }

  @Delete(':id')
  remove(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.formsService.remove(accountId, id);
  }
}
