export {
  createListSchema,
  updateListSchema,
  queryListsSchema,
  addContactsToListSchema,
  queryListContactsSchema,
} from '@repo/validation';

export type {
  CreateListInput as CreateListDto,
  UpdateListInput as UpdateListDto,
  QueryListsInput as QueryListsDto,
  AddContactsToListInput as AddContactsToListDto,
  QueryListContactsInput as QueryListContactsDto,
} from '@repo/validation';
