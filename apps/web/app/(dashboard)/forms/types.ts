import type { FormField, FormFieldKey } from "@repo/validation";

export type { FormField, FormFieldKey };

export interface TagObject {
  id: string;
  name: string;
  color: string;
}

export interface ListObject {
  id: string;
  name: string;
}

export interface Form {
  id: string;
  publicId?: string | null;
  accountId: string;
  name: string;
  description: string | null;
  fields: FormField[];
  listId: string | null;
  tags: string[];
  status: "ACTIVE" | "ARCHIVED";
  doubleOptIn?: boolean;
  successSettings?: {
    message?: string;
    redirectUrl?: string;
  } | null;
  submissions: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  list?: ListObject | null;
  tagObjects?: TagObject[];
}

export interface FormsResponse {
  data: Form[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface FormOptionsResponse {
  lists: ListObject[];
  tags: TagObject[];
}
