export {
  createTagSchema,
  updateTagSchema,
  queryTagsSchema,
  addContactsToTagSchema,
  queryTagContactsSchema,
} from '@repo/validation';

export type {
  CreateTagInput as CreateTagDto,
  UpdateTagInput as UpdateTagDto,
  QueryTagsInput as QueryTagsDto,
  AddContactsToTagInput as AddContactsToTagDto,
  QueryTagContactsInput as QueryTagContactsDto,
} from '@repo/validation';
