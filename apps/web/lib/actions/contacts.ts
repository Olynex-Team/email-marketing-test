"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";

export async function createContact(data: {
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  company?: string;
  status?: string;
}) {
  try {
    const contact = await serverFetch("/contacts", {
      method: "POST",
      body: data,
    });

    revalidatePath("/audience/contacts");
    return { success: true, data: contact };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to create contact",
    };
  }
}

export async function updateContact(
  id: string,
  data: {
    email?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    company?: string;
    status?: string;
  },
) {
  try {
    const contact = await serverFetch(`/contacts/${id}`, {
      method: "PATCH",
      body: data,
    });

    revalidatePath("/audience/contacts");
    revalidatePath(`/audience/contacts/${id}`);
    return { success: true, data: contact };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to update contact",
    };
  }
}

export async function deleteContact(id: string) {
  try {
    await serverFetch(`/contacts/${id}`, {
      method: "DELETE",
    });

    revalidatePath("/audience/contacts");
    revalidatePath(`/audience/contacts/${id}`);
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to delete contact",
    };
  }
}

export async function bulkDeleteContacts(ids: string[]) {
  try {
    const response = await serverFetch<{ success: boolean; count: number }>(
      `/contacts/bulk-delete`,
      {
        method: "POST",
        body: { ids },
      },
    );

    revalidatePath("/audience/contacts");
    return { success: true, count: response.count };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to delete contacts",
    };
  }
}

export async function uploadContactsCsv(formData: FormData) {
  try {
    const response = await serverFetch<{
      success: boolean;
      jobId: string;
      message: string;
    }>(`/contacts/import`, {
      method: "POST",
      body: formData,
    });

    return { success: true, jobId: response.jobId, message: response.message };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to start import",
    };
  }
}

export async function getImportJobStatus(jobId: string) {
  try {
    const response = await serverFetch<{
      id: string;
      status: string;
      processed: number;
      totalRows: number;
      valid: number;
      invalid: number;
      errors: Array<{ row: number; error: string }>;
    }>(`/contacts/import/${jobId}`, {
      cache: "no-store", // Always fetch fresh status during polling
    });
    return { success: true, data: response };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch import status",
    };
  }
}

export async function exportContacts(ids?: string[]) {
  try {
    const response = await serverFetch<{
      success: boolean;
      jobId: string;
      message: string;
    }>(`/contacts/export`, {
      method: "POST",
      body: { ids },
    });
    return { success: true, jobId: response.jobId, message: response.message };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to start export",
    };
  }
}

export async function getExportJobStatus(jobId: string) {
  try {
    const response = await serverFetch<{
      id: string;
      status: string;
      processed: number;
      totalRows: number;
      fileUrl?: string;
    }>(`/contacts/export/${jobId}`, {
      cache: "no-store",
    });
    return { success: true, data: response };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch export status",
    };
  }
}

export async function revalidateContacts() {
  revalidatePath("/audience/contacts");
}
