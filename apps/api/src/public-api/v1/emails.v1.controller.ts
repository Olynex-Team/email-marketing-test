import {
  Controller,
  Post,
  Body,
  UseGuards,
  UseInterceptors,
  UseFilters,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiKeyGuard } from '../../auth/guards/api-key.guard';
import { ScopesGuard } from '../../auth/guards/scopes.guard';
import { PublicApiThrottlerGuard } from '../../common/guards/public-api-throttler.guard';
import { IdempotencyInterceptor } from '../../common/interceptors/idempotency.interceptor';
import { ApiUsageInterceptor } from '../../common/interceptors/api-usage.interceptor';
import { PublicApiResponseInterceptor } from '../../common/interceptors/public-api-response.interceptor';
import { PublicApiExceptionFilter } from '../../common/filters/public-api-exception.filter';
import { RequireScopes } from '../../auth/decorators/require-scopes.decorator';
import { CurrentAccountId } from '../../auth/decorators/current-account-id.decorator';
import { RequireIdempotency } from '../../common/decorators/require-idempotency.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  sendTransactionalEmailSchema,
  type SendTransactionalEmailDto,
} from '@repo/validation';
import { TransactionalEmailsService } from '../../transactional-emails/transactional-emails.service';

@Throttle({ default: { limit: 120, ttl: 60000 } })
@Controller('v1/emails')
@UseGuards(ApiKeyGuard, ScopesGuard, PublicApiThrottlerGuard)
@UseInterceptors(
  PublicApiResponseInterceptor,
  IdempotencyInterceptor,
  ApiUsageInterceptor,
)
@UseFilters(PublicApiExceptionFilter)
export class EmailsV1Controller {
  constructor(
    private readonly transactionalEmailsService: TransactionalEmailsService,
  ) {}

  @Post()
  @RequireScopes('emails:send')
  @RequireIdempotency()
  async sendTransactionalEmail(
    @CurrentAccountId() accountId: string,
    @Body(new ZodValidationPipe(sendTransactionalEmailSchema))
    body: SendTransactionalEmailDto,
  ) {
    return this.transactionalEmailsService.sendEmail(accountId, body);
  }
}
