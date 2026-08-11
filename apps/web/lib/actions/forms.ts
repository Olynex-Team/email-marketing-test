"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";
import type {
  Form,
  FormOptionsResponse,
  FormField,
} from "../../app/(dashboard)/forms/types";

export async function createForm(formData: {
  name: string;
  description?: string | null;
  fields: FormField[];
  listId?: string | null;
  tags?: string[];
}) {
  try {
    const data = await serverFetch<Form>("/forms", {
      method: "POST",
      body: formData,
    });

    revalidatePath("/forms");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to create form";
    return {
      success: false,
      error: message,
    };
  }
}

export async function updateForm(
  id: string,
  formData: {
    name?: string;
    description?: string | null;
    fields?: FormField[];
    listId?: string | null;
    tags?: string[];
    status?: "ACTIVE" | "ARCHIVED";
  },
) {
  try {
    const data = await serverFetch<Form>(`/forms/${id}`, {
      method: "PATCH",
      body: formData,
    });

    revalidatePath("/forms");
    revalidatePath(`/forms/${id}`);
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to update form";
    return {
      success: false,
      error: message,
    };
  }
}

export async function deleteForm(id: string) {
  try {
    await serverFetch(`/forms/${id}`, {
      method: "DELETE",
    });

    revalidatePath("/forms");
    return { success: true };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to delete form";
    return {
      success: false,
      error: message,
    };
  }
}

export async function getFormOptions() {
  try {
    const data = await serverFetch<FormOptionsResponse>("/forms/options", {
      cache: "no-store",
    });

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to load form options";
    return {
      success: false,
      error: message,
    };
  }
}

export interface PublicForm {
  id: string;
  name: string;
  description: string | null;
  fields: FormField[];
  status: "ACTIVE" | "ARCHIVED";
}

export async function getPublicForm(formId: string) {
  try {
    const data = await serverFetch<PublicForm>(`/public/forms/${formId}`, {
      cache: "no-store",
    });

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Form not found or inactive";
    return {
      success: false,
      error: message,
    };
  }
}

export async function submitPublicFormAction(
  formId: string,
  payload: {
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
    company?: string | null;
  },
) {
  try {
    const data = await serverFetch<{ success: boolean; message: string }>(
      `/public/forms/${formId}/submit`,
      {
        method: "POST",
        body: payload,
      },
    );

    return {
      success: true,
      message: data.message || "Thank you for subscribing!",
    };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to submit form";
    return {
      success: false,
      error: message,
    };
  }
}
