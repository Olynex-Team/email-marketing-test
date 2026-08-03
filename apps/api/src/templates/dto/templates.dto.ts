import {
  createTemplateSchema,
  updateTemplateSchema,
  queryTemplatesSchema,
  updateTemplateBuilderSchema,
  type CreateTemplateInput,
  type UpdateTemplateInput,
  type QueryTemplatesInput,
  type UpdateTemplateBuilderInput,
} from '@repo/validation';

export {
  createTemplateSchema,
  updateTemplateSchema,
  queryTemplatesSchema,
  updateTemplateBuilderSchema,
};

export type CreateTemplateDto = CreateTemplateInput;
export type UpdateTemplateDto = UpdateTemplateInput;
export type QueryTemplatesDto = QueryTemplatesInput;
export type UpdateTemplateBuilderDto = UpdateTemplateBuilderInput;
