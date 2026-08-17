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
import { TagsService } from './tags.service';
import type {
  CreateTagDto,
  UpdateTagDto,
  QueryTagsDto,
  AddContactsToTagDto,
  QueryTagContactsDto,
} from './dto/tags.dto';
import {
  createTagSchema,
  updateTagSchema,
  queryTagsSchema,
  addContactsToTagSchema,
  queryTagContactsSchema,
} from './dto/tags.dto';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('tags')
@UseGuards(AuthGuard, WorkspaceGuard)
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Post()
  create(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createTagSchema))
    createTagDto: CreateTagDto,
  ) {
    return this.tagsService.create(accountId, createTagDto);
  }

  @Get()
  findAll(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryTagsSchema))
    query: QueryTagsDto,
  ) {
    return this.tagsService.findAll(accountId, query);
  }

  @Get(':id')
  findOne(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.tagsService.findOne(accountId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateTagSchema))
    updateTagDto: UpdateTagDto,
  ) {
    return this.tagsService.update(accountId, id, updateTagDto);
  }

  @Delete(':id')
  remove(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.tagsService.remove(accountId, id);
  }

  @Get(':id/contacts')
  findTagContacts(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryTagContactsSchema))
    query: QueryTagContactsDto,
  ) {
    return this.tagsService.findTagContacts(accountId, id, query);
  }

  @Get(':id/available-contacts')
  findAvailableContacts(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryTagContactsSchema))
    query: QueryTagContactsDto,
  ) {
    return this.tagsService.findAvailableContacts(accountId, id, query);
  }

  @Post(':id/contacts')
  addContacts(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(addContactsToTagSchema))
    addContactsDto: AddContactsToTagDto,
  ) {
    return this.tagsService.addContacts(accountId, id, addContactsDto.contactIds);
  }

  @Delete(':id/contacts/:contactId')
  removeContact(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Param('contactId') contactId: string,
  ) {
    return this.tagsService.removeContact(accountId, id, contactId);
  }
}
