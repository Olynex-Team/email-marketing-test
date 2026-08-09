import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { FormsService } from './forms.service';
import type { SubmitFormDto } from './dto/forms.dto';
import { submitFormSchema } from './dto/forms.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('public/forms')
@UseGuards(ThrottlerGuard)
export class PublicFormsController {
  constructor(private readonly formsService: FormsService) {}

  @Get(':publicId')
  getPublicForm(@Param('publicId') publicId: string) {
    return this.formsService.getPublicForm(publicId);
  }

  @Post(':publicId/submit')
  submit(
    @Param('publicId') publicId: string,
    @Body(new ZodValidationPipe(submitFormSchema))
    submitFormDto: SubmitFormDto,
  ) {
    return this.formsService.submitPublicForm(publicId, submitFormDto);
  }
}
