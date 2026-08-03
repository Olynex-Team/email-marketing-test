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
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('tags')
@UseGuards(AuthGuard)
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createTagSchema))
    createTagDto: CreateTagDto,
  ) {
    return this.tagsService.create(user.id, createTagDto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryTagsSchema))
    query: QueryTagsDto,
  ) {
    return this.tagsService.findAll(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.tagsService.findOne(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateTagSchema))
    updateTagDto: UpdateTagDto,
  ) {
    return this.tagsService.update(user.id, id, updateTagDto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.tagsService.remove(user.id, id);
  }

  @Get(':id/contacts')
  findTagContacts(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryTagContactsSchema))
    query: QueryTagContactsDto,
  ) {
    return this.tagsService.findTagContacts(user.id, id, query);
  }

  @Get(':id/available-contacts')
  findAvailableContacts(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Query(new ZodValidationPipe(queryTagContactsSchema))
    query: QueryTagContactsDto,
  ) {
    return this.tagsService.findAvailableContacts(user.id, id, query);
  }

  @Post(':id/contacts')
  addContacts(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(addContactsToTagSchema))
    addContactsDto: AddContactsToTagDto,
  ) {
    return this.tagsService.addContacts(user.id, id, addContactsDto.contactIds);
  }

  @Delete(':id/contacts/:contactId')
  removeContact(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Param('contactId') contactId: string,
  ) {
    return this.tagsService.removeContact(user.id, id, contactId);
  }
}
