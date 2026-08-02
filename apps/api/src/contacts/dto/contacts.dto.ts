export {
  createContactSchema,
  updateContactSchema,
  queryContactsSchema,
  bulkDeleteSchema,
  importContactsSchema,
  exportContactsSchema,
} from '@repo/validation';

export type {
  CreateContactInput as CreateContactDto,
  UpdateContactInput as UpdateContactDto,
  QueryContactsInput as QueryContactsDto,
  BulkDeleteInput as BulkDeleteDto,
  ImportContactsInput as ImportContactsDto,
  ExportContactsInput as ExportContactsDto,
} from '@repo/validation';
