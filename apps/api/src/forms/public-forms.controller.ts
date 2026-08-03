import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { FormsService } from './forms.service';
import type { SubmitFormDto } from './dto/forms.dto';
import { submitFormSchema } from './dto/forms.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('public/forms')
export class PublicFormsController {
  constructor(private readonly formsService: FormsService) {}

  @Get(':formId')
  getPublicForm(@Param('formId') formId: string) {
    return this.formsService.getPublicForm(formId);
  }

  @Post(':formId/submit')
  submit(
    @Param('formId') formId: string,
    @Body(new ZodValidationPipe(submitFormSchema))
    submitFormDto: SubmitFormDto,
  ) {
    return this.formsService.submitPublicForm(formId, submitFormDto);
  }
}
