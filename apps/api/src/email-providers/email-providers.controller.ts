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
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('email-providers')
@UseGuards(AuthGuard, WorkspaceGuard)
export class EmailProvidersController {
  constructor(private readonly emailProvidersService: EmailProvidersService) {}

  @Post()
  create(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createEmailProviderSchema))
    dto: CreateEmailProviderDto,
  ) {
    return this.emailProvidersService.create(accountId, dto);
  }

  @Get()
  findAll(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryEmailProvidersSchema))
    query: QueryEmailProvidersDto,
  ) {
    return this.emailProvidersService.findAll(accountId, query);
  }

  @Get(':id')
  findOne(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.emailProvidersService.findOne(accountId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateEmailProviderSchema))
    dto: UpdateEmailProviderDto,
  ) {
    return this.emailProvidersService.update(accountId, id, dto);
  }

  @Delete(':id')
  delete(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.emailProvidersService.delete(accountId, id);
  }

  @Post(':id/test')
  testConnection(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(testEmailProviderSchema))
    dto: TestEmailProviderDto,
  ) {
    return this.emailProvidersService.testConnection(accountId, id, dto);
  }

  @Post(':id/default')
  setDefault(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.emailProvidersService.setDefault(accountId, id);
  }

  @Post(':id/enable')
  enable(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.emailProvidersService.enable(accountId, id);
  }

  @Post(':id/disable')
  disable(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.emailProvidersService.disable(accountId, id);
  }
}
