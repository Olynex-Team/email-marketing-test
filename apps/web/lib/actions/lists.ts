"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";

export async function createList(data: {
  name: string;
  description?: string;
  status?: "ACTIVE" | "ARCHIVED";
}) {
  try {
    const list = await serverFetch("/lists", {
      method: "POST",
      body: data,
    });

    revalidatePath("/audience/lists");
    return { success: true, data: list };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create list",
    };
  }
}

export async function updateList(
  id: string,
  data: {
    name?: string;
    description?: string | null;
    status?: "ACTIVE" | "ARCHIVED";
  },
) {
  try {
    const list = await serverFetch(`/lists/${id}`, {
      method: "PATCH",
      body: data,
    });

    revalidatePath("/audience/lists");
    revalidatePath(`/audience/lists/${id}`);
    return { success: true, data: list };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update list",
    };
  }
}

export async function deleteList(id: string) {
  try {
    await serverFetch(`/lists/${id}`, {
      method: "DELETE",
    });

    revalidatePath("/audience/lists");
    revalidatePath(`/audience/lists/${id}`);
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete list",
    };
  }
}

export async function addContactsToList(listId: string, contactIds: string[]) {
  try {
    const response = await serverFetch<{ success: boolean; count: number }>(
      `/lists/${listId}/contacts`,
      {
        method: "POST",
        body: { contactIds },
      },
    );

    revalidatePath(`/audience/lists/${listId}`);
    revalidatePath("/audience/lists");
    return { success: true, count: response.count };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to add contacts to list",
    };
  }
}

export async function removeContactFromList(listId: string, contactId: string) {
  try {
    await serverFetch(`/lists/${listId}/contacts/${contactId}`, {
      method: "DELETE",
    });

    revalidatePath(`/audience/lists/${listId}`);
    revalidatePath("/audience/lists");
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to remove contact from list",
    };
  }
}

export async function getAvailableContacts(
  listId: string,
  search?: string,
  page: number = 1,
  limit: number = 50,
) {
  try {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      ...(search ? { search } : {}),
    });

    const response = await serverFetch<{
      data: Array<{
        id: string;
        firstName?: string | null;
        lastName?: string | null;
        email: string;
        phone?: string | null;
        company?: string | null;
        status: string;
      }>;
      meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    }>(`/lists/${listId}/available-contacts?${query.toString()}`, {
      cache: "no-store",
    });

    return { success: true, data: response.data || [], meta: response.meta };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch available contacts",
      data: [],
      meta: { total: 0, page: 1, limit: 50, totalPages: 1 },
    };
  }
}
