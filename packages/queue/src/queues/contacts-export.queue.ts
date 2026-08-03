export const CONTACTS_EXPORT_QUEUE_NAME = 'contacts-export';

export interface ContactsExportJobData {
  jobId: string;
  accountId: string;
  contactIds?: string[];
}
