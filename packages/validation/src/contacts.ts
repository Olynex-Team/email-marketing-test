import { z } from "zod";

export const createContactSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z
    .string()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
  phone: z.string().optional(),
  company: z.string().optional(),
  customFields: z.record(z.string(), z.any()).optional(),
  listIds: z.array(z.string()).optional(),
  tagIds: z.array(z.string()).optional(),
  status: z
    .enum(["SUBSCRIBED", "UNSUBSCRIBED", "BOUNCED", "COMPLAINED", "PENDING"])
    .default("SUBSCRIBED"),
});

export type CreateContactInput = z.infer<typeof createContactSchema>;

export const updateContactSchema = createContactSchema.partial();
export type UpdateContactInput = z.infer<typeof updateContactSchema>;

export const queryContactsSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  search: z.string().optional(),
  status: z
    .enum(["SUBSCRIBED", "UNSUBSCRIBED", "BOUNCED", "COMPLAINED", "PENDING"])
    .optional(),
  listId: z.string().optional(),
  tagId: z.string().optional(),
});
export type QueryContactsInput = z.infer<typeof queryContactsSchema>;

export const bulkDeleteSchema = z.object({
  ids: z
    .array(z.string().cuid("Invalid ID format"))
    .min(1, "Select at least one contact to delete"),
});
export type BulkDeleteInput = z.infer<typeof bulkDeleteSchema>;

export const importContactsSchema = z.object({
  mappings: z.record(z.string(), z.string()).optional(), // CSV Header -> Contact Field
});
export type ImportContactsInput = z.infer<typeof importContactsSchema>;

export const exportContactsSchema = z.object({
  ids: z.array(z.string().cuid("Invalid ID format")).optional(),
});
export type ExportContactsInput = z.infer<typeof exportContactsSchema>;

export type CreateContactDto = CreateContactInput;
export type UpdateContactDto = UpdateContactInput;
export type QueryContactsDto = QueryContactsInput;
export type ImportContactsDto = ImportContactsInput;
export type ExportContactsDto = ExportContactsInput;
