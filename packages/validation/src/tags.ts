import { z } from 'zod';

const hexColorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;

export const createTagSchema = z.object({
  name: z
    .string()
    .min(1, 'Tag name is required')
    .max(100, 'Tag name must not exceed 100 characters'),
  color: z
    .string()
    .regex(hexColorRegex, 'Invalid hex color format (e.g. #3B82F6)')
    .default('#3B82F6'),
  status: z.enum(['ACTIVE', 'ARCHIVED']).default('ACTIVE'),
});

export type CreateTagInput = z.infer<typeof createTagSchema>;

export const updateTagSchema = z.object({
  name: z
    .string()
    .min(1, 'Tag name is required')
    .max(100, 'Tag name must not exceed 100 characters')
    .optional(),
  color: z
    .string()
    .regex(hexColorRegex, 'Invalid hex color format (e.g. #3B82F6)')
    .optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
});

export type UpdateTagInput = z.infer<typeof updateTagSchema>;

export const queryTagsSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  search: z.string().optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
});

export type QueryTagsInput = z.infer<typeof queryTagsSchema>;

export const addContactsToTagSchema = z.object({
  contactIds: z
    .array(z.string().cuid('Invalid contact ID'))
    .min(1, 'Select at least one contact to add'),
});

export type AddContactsToTagInput = z.infer<typeof addContactsToTagSchema>;

export const queryTagContactsSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  search: z.string().optional(),
});

export type QueryTagContactsInput = z.infer<typeof queryTagContactsSchema>;

export type CreateTagDto = CreateTagInput;
export type UpdateTagDto = UpdateTagInput;
export type QueryTagsDto = QueryTagsInput;
export type AddContactsToTagDto = AddContactsToTagInput;
export type QueryTagContactsDto = QueryTagContactsInput;

