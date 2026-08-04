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
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('sender-identities')
@UseGuards(AuthGuard)
export class SenderIdentitiesController {
  constructor(
    private readonly senderIdentitiesService: SenderIdentitiesService,
  ) {}

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createSenderIdentitySchema))
    dto: CreateSenderIdentityDto,
  ) {
    return this.senderIdentitiesService.create(user.id, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(querySenderIdentitiesSchema))
    query: QuerySenderIdentitiesDto,
  ) {
    return this.senderIdentitiesService.findAll(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.senderIdentitiesService.findOne(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateSenderIdentitySchema))
    dto: UpdateSenderIdentityDto,
  ) {
    return this.senderIdentitiesService.update(user.id, id, dto);
  }

  @Delete(':id')
  delete(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.senderIdentitiesService.delete(user.id, id);
  }

  @Post(':id/verify')
  verify(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.senderIdentitiesService.verify(user.id, id);
  }

  @Post(':id/default')
  setDefault(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.senderIdentitiesService.setDefault(user.id, id);
  }

  @Post(':id/test')
  test(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(testSenderIdentitySchema))
    dto: TestSenderIdentityDto,
  ) {
    return this.senderIdentitiesService.test(user.id, id, dto);
  }
}
