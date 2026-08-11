export const SUPPRESSION_IMPORT_QUEUE_NAME = "suppression_import";
export const SUPPRESSION_EXPORT_QUEUE_NAME = "suppression_export";

export enum SuppressionJobActions {
  PROCESS_IMPORT = "process_import",
  PROCESS_EXPORT = "process_export",
}

export interface SuppressionImportPayload {
  accountId: string;
  fileUrl: string; // the S3/storage path of the uploaded CSV
  mapping: Record<string, string>;
  source: "MANUAL" | "IMPORT";
}

export interface SuppressionExportPayload {
  accountId: string;
  filters?: {
    reason?: string;
    active?: boolean;
  };
  exportId: string;
}
