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
import { ListsService } from './lists.service';
import type {
  CreateListDto,
  UpdateListDto,
  QueryListsDto,
  AddContactsToListDto,
  QueryListContactsDto,
} from './dto/lists.dto';
import {
  createListSchema,
  updateListSchema,
  queryListsSchema,
  addContactsToListSchema,
  queryListContactsSchema,
} from './dto/lists.dto';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('lists')
@UseGuards(AuthGuard, WorkspaceGuard)
export class ListsController {
  constructor(private readonly listsService: ListsService) {}

  @Post()
  create(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(createListSchema))
    createListDto: CreateListDto,
  ) {
    return this.listsService.create(accountId, createListDto);
  }

  @Get()
  findAll(
    @CurrentWorkspaceId() accountId: string,
    @Query(new ZodValidationPipe(queryListsSchema))
    query: QueryListsDto,
  ) {
    return this.listsService.findAll(accountId, query);
  }

  @Get(':id')
  findOne(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.listsService.findOne(accountId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateListSchema))
    updateListDto: UpdateListDto,
  ) {
    return this.listsService.update(accountId, id, updateListDto);
  }

  @Delete(':id')
  remove(@CurrentWorkspaceId() accountId: string, @Param('id') id: string) {
    return this.listsService.remove(accountId, id);
  }

  @Get(':id/contacts')
  findListContacts(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryListContactsSchema))
    query: QueryListContactsDto,
  ) {
    return this.listsService.findListContacts(accountId, id, query);
  }

  @Get(':id/available-contacts')
  findAvailableContacts(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryListContactsSchema))
    query: QueryListContactsDto,
  ) {
    return this.listsService.findAvailableContacts(accountId, id, query);
  }

  @Post(':id/contacts')
  addContacts(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(addContactsToListSchema))
    addContactsDto: AddContactsToListDto,
  ) {
    return this.listsService.addContacts(
      accountId,
      id,
      addContactsDto.contactIds,
    );
  }

  @Delete(':id/contacts/:contactId')
  removeContact(
    @CurrentWorkspaceId() accountId: string,
    @Param('id') id: string,
    @Param('contactId') contactId: string,
  ) {
    return this.listsService.removeContact(accountId, id, contactId);
  }
}
