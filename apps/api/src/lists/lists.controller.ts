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
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('lists')
@UseGuards(AuthGuard)
export class ListsController {
  constructor(private readonly listsService: ListsService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createListSchema))
    createListDto: CreateListDto,
  ) {
    return this.listsService.create(user.id, createListDto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryListsSchema))
    query: QueryListsDto,
  ) {
    return this.listsService.findAll(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.listsService.findOne(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateListSchema))
    updateListDto: UpdateListDto,
  ) {
    return this.listsService.update(user.id, id, updateListDto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.listsService.remove(user.id, id);
  }

  @Get(':id/contacts')
  findListContacts(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryListContactsSchema))
    query: QueryListContactsDto,
  ) {
    return this.listsService.findListContacts(user.id, id, query);
  }

  @Get(':id/available-contacts')
  findAvailableContacts(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryListContactsSchema))
    query: QueryListContactsDto,
  ) {
    return this.listsService.findAvailableContacts(user.id, id, query);
  }

  @Post(':id/contacts')
  addContacts(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(addContactsToListSchema))
    addContactsDto: AddContactsToListDto,
  ) {
    return this.listsService.addContacts(
      user.id,
      id,
      addContactsDto.contactIds,
    );
  }

  @Delete(':id/contacts/:contactId')
  removeContact(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Param('contactId') contactId: string,
  ) {
    return this.listsService.removeContact(user.id, id, contactId);
  }
}
