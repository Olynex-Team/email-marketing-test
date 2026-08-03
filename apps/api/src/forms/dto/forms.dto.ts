import {
  createFormSchema,
  updateFormSchema,
  queryFormsSchema,
  formFieldSchema,
  submitFormSchema,
  type CreateFormInput,
  type UpdateFormInput,
  type QueryFormsInput,
  type FormField,
  type FormFieldKey,
  type SubmitFormInput,
} from '@repo/validation';

export {
  createFormSchema,
  updateFormSchema,
  queryFormsSchema,
  formFieldSchema,
  submitFormSchema,
};

export type CreateFormDto = CreateFormInput;
export type UpdateFormDto = UpdateFormInput;
export type QueryFormsDto = QueryFormsInput;
export type FormFieldDto = FormField;
export type FormFieldKeyDto = FormFieldKey;
export type SubmitFormDto = SubmitFormInput;
