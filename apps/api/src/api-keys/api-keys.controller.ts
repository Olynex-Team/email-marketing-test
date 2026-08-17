import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentAccountId } from '../auth/decorators/current-account-id.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  createApiKeySchema,
  rotateApiKeySchema,
  queryApiKeysSchema,
} from '@repo/validation';
import { ApiKeysService } from './api-keys.service';
import type {
  CreateApiKeyDto,
  RotateApiKeyDto,
  QueryApiKeysDto,
} from './dto/api-keys.dto';

@Controller('api-keys')
@UseGuards(AuthGuard, WorkspaceGuard)
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Get('scopes')
  getScopes() {
    return this.apiKeysService.getAvailableScopes();
  }

  @Post()
  @UsePipes(new ZodValidationPipe(createApiKeySchema))
  create(@CurrentAccountId() accountId: string, @CurrentUser() user: any, @Body() dto: CreateApiKeyDto) {
    return this.apiKeysService.createKey(
      accountId,
      user?.id || null,
      dto,
    );
  }

  @Get()
  @UsePipes(new ZodValidationPipe(queryApiKeysSchema))
  findAll(@CurrentAccountId() accountId: string, @Query() query: QueryApiKeysDto) {
    return this.apiKeysService.listKeys(accountId, query);
  }

  @Get(':id')
  findOne(@CurrentAccountId() accountId: string, @Param('id') id: string) {
    return this.apiKeysService.getKeyById(accountId, id);
  }

  @Delete(':id')
  revoke(@CurrentAccountId() accountId: string, @CurrentUser() user: any, @Param('id') id: string) {
    return this.apiKeysService.revokeKey(
      accountId,
      id,
      user?.id || null,
    );
  }

  @Post(':id/revoke')
  revokePost(@CurrentAccountId() accountId: string, @CurrentUser() user: any, @Param('id') id: string) {
    return this.apiKeysService.revokeKey(
      accountId,
      id,
      user?.id || null,
    );
  }

  @Post(':id/rotate')
  @UsePipes(new ZodValidationPipe(rotateApiKeySchema))
  rotate(
    @CurrentAccountId() accountId: string,
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: RotateApiKeyDto,
  ) {
    return this.apiKeysService.rotateKey(
      accountId,
      id,
      user?.id || null,
      dto,
    );
  }
}
