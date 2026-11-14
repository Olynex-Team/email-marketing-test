import { z } from "zod";

export const formFieldKeySchema = z.enum([
  "email",
  "firstName",
  "lastName",
  "phone",
  "company",
]);

export const formFieldSchema = z.object({
  id: z.string().min(1),
  fieldKey: formFieldKeySchema,
  label: z
    .string()
    .trim()
    .min(1, "Label is required")
    .max(100, "Label must be less than 100 characters"),
  placeholder: z
    .string()
    .trim()
    .max(100, "Placeholder must be less than 100 characters")
    .optional()
    .default(""),
  helpText: z.string().optional(),
  width: z.string().optional(),
  rules: z.record(z.string(), z.any()).optional(),
  required: z.boolean().default(false),
  enabled: z.boolean().default(true),
  order: z.number().int().default(0),
});

export const defaultFormFields: FormField[] = [
  {
    id: "email",
    fieldKey: "email",
    label: "Email Address",
    placeholder: "name@example.com",
    required: true,
    enabled: true,
    order: 0,
  },
  {
    id: "firstName",
    fieldKey: "firstName",
    label: "First Name",
    placeholder: "Jane",
    required: false,
    enabled: true,
    order: 1,
  },
  {
    id: "lastName",
    fieldKey: "lastName",
    label: "Last Name",
    placeholder: "Doe",
    required: false,
    enabled: true,
    order: 2,
  },
  {
    id: "phone",
    fieldKey: "phone",
    label: "Phone Number",
    placeholder: "+1 (555) 000-0000",
    required: false,
    enabled: false,
    order: 3,
  },
  {
    id: "company",
    fieldKey: "company",
    label: "Company",
    placeholder: "Acme Inc.",
    required: false,
    enabled: false,
    order: 4,
  },
];

export const createFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Form name is required")
    .max(100, "Form name must be less than 100 characters"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be less than 500 characters")
    .optional()
    .nullable(),
  fields: z
    .array(formFieldSchema)
    .min(1, "At least one field is required")
    .refine((fields) => {
      const emailField = fields.find((f) => f.fieldKey === "email");
      return emailField && emailField.enabled && emailField.required;
    }, "Email field is required and must be enabled"),
  listId: z.string().optional().nullable(),
  tags: z.array(z.string()).default([]),
  doubleOptIn: z.boolean().optional(),
  behavior: z.record(z.string(), z.any()).optional(),
  branding: z.record(z.string(), z.any()).optional(),
  successSettings: z.record(z.string(), z.any()).optional(),
  embedSettings: z.record(z.string(), z.any()).optional(),
});

export const updateFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Form name is required")
    .max(100, "Form name must be less than 100 characters")
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description must be less than 500 characters")
    .optional()
    .nullable(),
  fields: z
    .array(formFieldSchema)
    .min(1, "At least one field is required")
    .refine((fields) => {
      const emailField = fields.find((f) => f.fieldKey === "email");
      return !emailField || (emailField.enabled && emailField.required);
    }, "Email field is required and must be enabled")
    .optional(),
  listId: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
  doubleOptIn: z.boolean().optional(),
  behavior: z.record(z.string(), z.any()).optional(),
  branding: z.record(z.string(), z.any()).optional(),
  successSettings: z.record(z.string(), z.any()).optional(),
  embedSettings: z.record(z.string(), z.any()).optional(),
});

export const queryFormsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
  status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
});

export const submitFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
  firstName: z
    .string()
    .trim()
    .max(100, "First name must be less than 100 characters")
    .optional()
    .nullable(),
  lastName: z
    .string()
    .trim()
    .max(100, "Last name must be less than 100 characters")
    .optional()
    .nullable(),
  phone: z
    .string()
    .trim()
    .max(50, "Phone number must be less than 50 characters")
    .optional()
    .nullable(),
  company: z
    .string()
    .trim()
    .max(100, "Company name must be less than 100 characters")
    .optional()
    .nullable(),
  customFields: z.record(z.string(), z.any()).optional(),
  honeypot: z.string().optional().nullable(),
});

export type FormFieldKey = z.infer<typeof formFieldKeySchema>;
export type FormField = z.infer<typeof formFieldSchema>;
export type CreateFormInput = z.infer<typeof createFormSchema>;
export type UpdateFormInput = z.infer<typeof updateFormSchema>;
export type QueryFormsInput = z.infer<typeof queryFormsSchema>;
export type SubmitFormInput = z.infer<typeof submitFormSchema>;

export type CreateFormDto = CreateFormInput;
export type UpdateFormDto = UpdateFormInput;
export type QueryFormsDto = QueryFormsInput;
export type SubmitFormDto = SubmitFormInput;
