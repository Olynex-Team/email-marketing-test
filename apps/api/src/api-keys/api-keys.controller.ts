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
import { AuthGuard } from '../auth/guards/auth.guard';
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
@UseGuards(AuthGuard)
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Get('scopes')
  getScopes() {
    return this.apiKeysService.getAvailableScopes();
  }

  @Post()
  @UsePipes(new ZodValidationPipe(createApiKeySchema))
  create(@CurrentUser() user: any, @Body() dto: CreateApiKeyDto) {
    return this.apiKeysService.createKey(
      user.accountId || user.id,
      user.id,
      dto,
    );
  }

  @Get()
  @UsePipes(new ZodValidationPipe(queryApiKeysSchema))
  findAll(@CurrentUser() user: any, @Query() query: QueryApiKeysDto) {
    return this.apiKeysService.listKeys(user.accountId || user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.apiKeysService.getKeyById(user.accountId || user.id, id);
  }

  @Delete(':id')
  revoke(@CurrentUser() user: any, @Param('id') id: string) {
    return this.apiKeysService.revokeKey(
      user.accountId || user.id,
      id,
      user.id,
    );
  }

  @Post(':id/revoke')
  revokePost(@CurrentUser() user: any, @Param('id') id: string) {
    return this.apiKeysService.revokeKey(
      user.accountId || user.id,
      id,
      user.id,
    );
  }

  @Post(':id/rotate')
  @UsePipes(new ZodValidationPipe(rotateApiKeySchema))
  rotate(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: RotateApiKeyDto,
  ) {
    return this.apiKeysService.rotateKey(
      user.accountId || user.id,
      id,
      user.id,
      dto,
    );
  }
}
