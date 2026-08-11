import { z } from "zod";

export const createListSchema = z.object({
  name: z
    .string()
    .min(1, "List name is required")
    .max(100, "List name must not exceed 100 characters"),
  description: z
    .string()
    .max(500, "Description must not exceed 500 characters")
    .optional(),
  status: z.enum(["ACTIVE", "ARCHIVED"]).default("ACTIVE"),
});

export type CreateListInput = z.infer<typeof createListSchema>;

export const updateListSchema = z.object({
  name: z
    .string()
    .min(1, "List name is required")
    .max(100, "List name must not exceed 100 characters")
    .optional(),
  description: z
    .string()
    .max(500, "Description must not exceed 500 characters")
    .optional()
    .nullable(),
  status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
});

export type UpdateListInput = z.infer<typeof updateListSchema>;

export const queryListsSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  search: z.string().optional(),
  status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
});

export type QueryListsInput = z.infer<typeof queryListsSchema>;

export const addContactsToListSchema = z.object({
  contactIds: z
    .array(z.string().cuid("Invalid contact ID"))
    .min(1, "Select at least one contact to add"),
});

export type AddContactsToListInput = z.infer<typeof addContactsToListSchema>;

export const queryListContactsSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  search: z.string().optional(),
});

export type QueryListContactsInput = z.infer<typeof queryListContactsSchema>;

export type CreateListDto = CreateListInput;
export type UpdateListDto = UpdateListInput;
export type QueryListsDto = QueryListsInput;
export type AddContactsToListDto = AddContactsToListInput;
export type QueryListContactsDto = QueryListContactsInput;
