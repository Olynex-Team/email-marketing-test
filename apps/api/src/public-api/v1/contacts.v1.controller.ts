import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  UseFilters,
  UsePipes,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiKeyGuard } from '../../auth/guards/api-key.guard';
import { ScopesGuard } from '../../auth/guards/scopes.guard';
import { RequireScopes } from '../../auth/decorators/require-scopes.decorator';
import { CurrentAccountId } from '../../auth/decorators/current-account-id.decorator';
import { PublicApiResponseInterceptor } from '../../common/interceptors/public-api-response.interceptor';
import { IdempotencyInterceptor } from '../../common/interceptors/idempotency.interceptor';
import { ApiUsageInterceptor } from '../../common/interceptors/api-usage.interceptor';
import { PublicApiExceptionFilter } from '../../common/filters/public-api-exception.filter';
import { PublicApiThrottlerGuard } from '../../common/guards/public-api-throttler.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ContactsService } from '../../contacts/contacts.service';
import { ListsService } from '../../lists/lists.service';
import { TagsService } from '../../tags/tags.service';
import {
  createContactSchema,
  updateContactSchema,
  queryContactsSchema,
  type CreateContactDto,
  type UpdateContactDto,
  type QueryContactsDto,
} from '@repo/validation';

@Throttle({ default: { limit: 120, ttl: 60000 } })
@Controller('v1/contacts')
@UseGuards(ApiKeyGuard, ScopesGuard, PublicApiThrottlerGuard)
@UseInterceptors(
  PublicApiResponseInterceptor,
  IdempotencyInterceptor,
  ApiUsageInterceptor,
)
@UseFilters(PublicApiExceptionFilter)
export class ContactsV1Controller {
  constructor(
    private readonly contactsService: ContactsService,
    private readonly listsService: ListsService,
    private readonly tagsService: TagsService,
  ) {}

  @Get()
  @RequireScopes('contacts:read')
  @UsePipes(new ZodValidationPipe(queryContactsSchema))
  findAll(
    @CurrentAccountId() accountId: string,
    @Query() query: QueryContactsDto,
  ) {
    return this.contactsService.findAll(accountId, query);
  }

  @Get(':id')
  @RequireScopes('contacts:read')
  findOne(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.contactsService.findOne(accountId, id);
  }

  @Post()
  @RequireScopes('contacts:write')
  @UsePipes(new ZodValidationPipe(createContactSchema))
  create(
    @CurrentAccountId() accountId: string,
    @Body() dto: CreateContactDto,
  ) {
    return this.contactsService.create(accountId, dto);
  }

  @Patch(':id')
  @RequireScopes('contacts:write')
  @UsePipes(new ZodValidationPipe(updateContactSchema))
  update(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
    @Body() dto: UpdateContactDto,
  ) {
    return this.contactsService.update(accountId, id, dto);
  }

  @Delete(':id')
  @RequireScopes('contacts:write')
  remove(
    @CurrentAccountId() accountId: string,
    @Param('id') id: string,
  ) {
    return this.contactsService.remove(accountId, id);
  }

  // Dual-scope relationship mutations: contacts:write AND lists:write
  @Post(':contactId/lists/:listId')
  @RequireScopes('contacts:write', 'lists:write')
  async addToList(
    @CurrentAccountId() accountId: string,
    @Param('contactId') contactId: string,
    @Param('listId') listId: string,
  ) {
    // Verify contact exists in tenant
    await this.contactsService.findOne(accountId, contactId);
    return this.listsService.addContacts(accountId, listId, [contactId]);
  }

  @Delete(':contactId/lists/:listId')
  @RequireScopes('contacts:write', 'lists:write')
  async removeFromList(
    @CurrentAccountId() accountId: string,
    @Param('contactId') contactId: string,
    @Param('listId') listId: string,
  ) {
    await this.contactsService.findOne(accountId, contactId);
    return this.listsService.removeContact(accountId, listId, contactId);
  }

  // Dual-scope relationship mutations: contacts:write AND tags:write
  @Post(':contactId/tags/:tagId')
  @RequireScopes('contacts:write', 'tags:write')
  async addTag(
    @CurrentAccountId() accountId: string,
    @Param('contactId') contactId: string,
    @Param('tagId') tagId: string,
  ) {
    await this.contactsService.findOne(accountId, contactId);
    return this.tagsService.addContacts(accountId, tagId, [contactId]);
  }

  @Delete(':contactId/tags/:tagId')
  @RequireScopes('contacts:write', 'tags:write')
  async removeTag(
    @CurrentAccountId() accountId: string,
    @Param('contactId') contactId: string,
    @Param('tagId') tagId: string,
  ) {
    await this.contactsService.findOne(accountId, contactId);
    return this.tagsService.removeContact(accountId, tagId, contactId);
  }
}
