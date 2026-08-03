import {
  createTemplateSchema,
  updateTemplateSchema,
  queryTemplatesSchema,
  type CreateTemplateInput,
  type UpdateTemplateInput,
  type QueryTemplatesInput,
} from '@repo/validation';

export { createTemplateSchema, updateTemplateSchema, queryTemplatesSchema };

export type CreateTemplateDto = CreateTemplateInput;
export type UpdateTemplateDto = UpdateTemplateInput;
export type QueryTemplatesDto = QueryTemplatesInput;
