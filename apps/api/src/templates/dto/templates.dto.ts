import {
  createTemplateSchema,
  updateTemplateSchema,
  queryTemplatesSchema,
  updateTemplateBuilderSchema,
  createTemplateFromPresetSchema,
  sendTemplateTestEmailSchema,
  type CreateTemplateInput,
  type UpdateTemplateInput,
  type QueryTemplatesInput,
  type UpdateTemplateBuilderInput,
  type CreateTemplateFromPresetInput,
  type SendTemplateTestEmailInput,
} from '@repo/validation';

export {
  createTemplateSchema,
  updateTemplateSchema,
  queryTemplatesSchema,
  updateTemplateBuilderSchema,
  createTemplateFromPresetSchema,
  sendTemplateTestEmailSchema,
};

export type CreateTemplateDto = CreateTemplateInput;
export type UpdateTemplateDto = UpdateTemplateInput;
export type QueryTemplatesDto = QueryTemplatesInput;
export type UpdateTemplateBuilderDto = UpdateTemplateBuilderInput;
export type CreateTemplateFromPresetDto = CreateTemplateFromPresetInput;
export type SendTemplateTestEmailDto = SendTemplateTestEmailInput;
