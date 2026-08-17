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
import { SenderIdentitiesService } from './sender-identities.service';
import {
  createSenderIdentitySchema,
  updateSenderIdentitySchema,
  querySenderIdentitiesSchema,
  testSenderIdentitySchema,
  type CreateSenderIdentityDto,
  type UpdateSenderIdentityDto,
  type QuerySenderIdentitiesDto,
  type TestSenderIdentityDto,
} from './dto/sender-identities.dto';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('sender-identities')
@UseGuards(AuthGuard, WorkspaceGuard)
export class SenderIdentitiesController {
  constructor(
    private readonly senderIdentitiesService: SenderIdentitiesService,
  ) {}

  @Post()
  create(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createSenderIdentitySchema))
    dto: CreateSenderIdentityDto,
  ) {
    return this.senderIdentitiesService.create(accountId, dto);
  }

  @Get()
  findAll(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(querySenderIdentitiesSchema))
    query: QuerySenderIdentitiesDto,
  ) {
    return this.senderIdentitiesService.findAll(accountId, query);
  }

  @Get(':id')
  findOne(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.senderIdentitiesService.findOne(accountId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateSenderIdentitySchema))
    dto: UpdateSenderIdentityDto,
  ) {
    return this.senderIdentitiesService.update(accountId, id, dto);
  }

  @Delete(':id')
  delete(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.senderIdentitiesService.delete(accountId, id);
  }

  @Post(':id/verify')
  verify(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.senderIdentitiesService.verify(accountId, id);
  }

  @Post(':id/default')
  setDefault(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.senderIdentitiesService.setDefault(accountId, id);
  }

  @Post(':id/test')
  test(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(testSenderIdentitySchema))
    dto: TestSenderIdentityDto,
  ) {
    return this.senderIdentitiesService.test(accountId, id, dto);
  }
}
