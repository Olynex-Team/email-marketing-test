export const CONTACTS_IMPORT_QUEUE_NAME = 'contacts-import';

export interface ContactsImportJobData {
  jobId: string;
  accountId: string;
  filePath: string;
  mappings: Record<string, string>;
}
