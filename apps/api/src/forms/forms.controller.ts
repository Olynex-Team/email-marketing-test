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
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('forms')
@UseGuards(AuthGuard)
export class FormsController {
  constructor(private readonly formsService: FormsService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createFormSchema))
    createFormDto: CreateFormDto,
  ) {
    return this.formsService.create(user.id, createFormDto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryFormsSchema))
    query: QueryFormsDto,
  ) {
    return this.formsService.findAll(user.id, query);
  }

  @Get('options')
  getOptions(@CurrentUser() user: { id: string }) {
    return this.formsService.getOptions(user.id);
  }

  @Get(':id')
  findOne(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.formsService.findOne(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateFormSchema))
    updateFormDto: UpdateFormDto,
  ) {
    return this.formsService.update(user.id, id, updateFormDto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.formsService.remove(user.id, id);
  }
}
