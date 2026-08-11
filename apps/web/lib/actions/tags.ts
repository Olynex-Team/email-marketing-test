"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";

export async function createTag(data: {
  name: string;
  color?: string;
  status?: "ACTIVE" | "ARCHIVED";
}) {
  try {
    const tag = await serverFetch("/tags", {
      method: "POST",
      body: data,
    });

    revalidatePath("/audience/tags");
    return { success: true, data: tag };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create tag",
    };
  }
}

export async function updateTag(
  id: string,
  data: {
    name?: string;
    color?: string;
    status?: "ACTIVE" | "ARCHIVED";
  },
) {
  try {
    const tag = await serverFetch(`/tags/${id}`, {
      method: "PATCH",
      body: data,
    });

    revalidatePath("/audience/tags");
    revalidatePath(`/audience/tags/${id}`);
    return { success: true, data: tag };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update tag",
    };
  }
}

export async function deleteTag(id: string) {
  try {
    await serverFetch(`/tags/${id}`, {
      method: "DELETE",
    });

    revalidatePath("/audience/tags");
    revalidatePath(`/audience/tags/${id}`);
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete tag",
    };
  }
}

export async function addContactsToTag(tagId: string, contactIds: string[]) {
  try {
    const response = await serverFetch<{ success: boolean; count: number }>(
      `/tags/${tagId}/contacts`,
      {
        method: "POST",
        body: { contactIds },
      },
    );

    revalidatePath(`/audience/tags/${tagId}`);
    revalidatePath("/audience/tags");
    return { success: true, count: response.count };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to add contacts to tag",
    };
  }
}

export async function removeContactFromTag(tagId: string, contactId: string) {
  try {
    await serverFetch(`/tags/${tagId}/contacts/${contactId}`, {
      method: "DELETE",
    });

    revalidatePath(`/audience/tags/${tagId}`);
    revalidatePath("/audience/tags");
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to remove contact from tag",
    };
  }
}

export async function getAvailableContactsForTag(
  tagId: string,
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
    }>(`/tags/${tagId}/available-contacts?${query.toString()}`, {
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
