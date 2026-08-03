import {
  createFormSchema,
  updateFormSchema,
  queryFormsSchema,
  formFieldSchema,
  type CreateFormInput,
  type UpdateFormInput,
  type QueryFormsInput,
  type FormField,
  type FormFieldKey,
} from '@repo/validation';

export {
  createFormSchema,
  updateFormSchema,
  queryFormsSchema,
  formFieldSchema,
};

export type CreateFormDto = CreateFormInput;
export type UpdateFormDto = UpdateFormInput;
export type QueryFormsDto = QueryFormsInput;
export type FormFieldDto = FormField;
export type FormFieldKeyDto = FormFieldKey;
