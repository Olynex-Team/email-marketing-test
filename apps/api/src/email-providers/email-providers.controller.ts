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
import { EmailProvidersService } from './email-providers.service';
import {
  createEmailProviderSchema,
  updateEmailProviderSchema,
  queryEmailProvidersSchema,
  testEmailProviderSchema,
  type CreateEmailProviderDto,
  type UpdateEmailProviderDto,
  type QueryEmailProvidersDto,
  type TestEmailProviderDto,
} from './dto/email-providers.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('email-providers')
@UseGuards(AuthGuard)
export class EmailProvidersController {
  constructor(private readonly emailProvidersService: EmailProvidersService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createEmailProviderSchema))
    dto: CreateEmailProviderDto,
  ) {
    return this.emailProvidersService.create(user.id, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryEmailProvidersSchema))
    query: QueryEmailProvidersDto,
  ) {
    return this.emailProvidersService.findAll(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.emailProvidersService.findOne(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateEmailProviderSchema))
    dto: UpdateEmailProviderDto,
  ) {
    return this.emailProvidersService.update(user.id, id, dto);
  }

  @Delete(':id')
  delete(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.emailProvidersService.delete(user.id, id);
  }

  @Post(':id/test')
  testConnection(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(testEmailProviderSchema))
    dto: TestEmailProviderDto,
  ) {
    return this.emailProvidersService.testConnection(user.id, id, dto);
  }

  @Post(':id/default')
  setDefault(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.emailProvidersService.setDefault(user.id, id);
  }

  @Post(':id/enable')
  enable(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.emailProvidersService.enable(user.id, id);
  }

  @Post(':id/disable')
  disable(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.emailProvidersService.disable(user.id, id);
  }
}
