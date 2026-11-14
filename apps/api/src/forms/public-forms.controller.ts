import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Res,
  Headers,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ThrottlerGuard } from '@nestjs/throttler';
import { FormsService } from './forms.service';
import type { SubmitFormDto } from './dto/forms.dto';
import { submitFormSchema } from './dto/forms.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('public/forms')
@UseGuards(ThrottlerGuard)
export class PublicFormsController {
  constructor(private readonly formsService: FormsService) {}

  @Get('confirm')
  async confirmDoubleOptIn(
    @Query('token') token: string,
    @Headers('accept') accept: string | undefined,
    @Res() res: Response,
  ) {
    const result = await this.formsService.confirmDoubleOptIn(token);
    if (accept?.includes('application/json')) {
      return res.json(result);
    }
    if (result.redirectUrl) {
      return res.redirect(302, result.redirectUrl);
    }
    return res
      .status(200)
      .type('html')
      .send(
        `<!doctype html><html><body style="font-family:sans-serif;max-width:520px;margin:64px auto;text-align:center;color:#0f172a;"><h2>Subscription Confirmed</h2><p>${result.message}</p></body></html>`,
      );
  }

  @Get(':publicId')
  getPublicForm(@Param('publicId') publicId: string) {
    return this.formsService.getPublicForm(publicId);
  }

  @Post(':publicId/submit')
  submit(
    @Param('publicId') publicId: string,
    @Body(new ZodValidationPipe(submitFormSchema))
    submitFormDto: SubmitFormDto,
    @Req() req: Request,
  ) {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
        : undefined) || req.ip;
    return this.formsService.submitPublicForm(
      publicId,
      submitFormDto,
      clientIp,
    );
  }
}
