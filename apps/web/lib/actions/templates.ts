"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";
import type { Template } from "../../app/(dashboard)/templates/types";
import type { BuilderContent } from "@repo/validation";

export async function createTemplate(data: {
  name: string;
  subject: string;
  previewText?: string | null;
  content: string;
  textContent?: string | null;
  type?: "HTML" | "BUILDER";
}) {
  try {
    const result = await serverFetch<Template>("/templates", {
      method: "POST",
      body: data,
    });
    revalidatePath("/templates");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to create template";
    return { success: false, error: message };
  }
}

export async function updateTemplate(
  id: string,
  data: {
    name?: string;
    subject?: string;
    previewText?: string | null;
    content?: string;
    textContent?: string | null;
    status?: "DRAFT" | "ACTIVE" | "ARCHIVED";
  },
) {
  try {
    const result = await serverFetch<Template>(`/templates/${id}`, {
      method: "PATCH",
      body: data,
    });
    revalidatePath("/templates");
    revalidatePath(`/templates/${id}`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to update template";
    return { success: false, error: message };
  }
}

export async function deleteTemplate(id: string) {
  try {
    await serverFetch(`/templates/${id}`, { method: "DELETE" });
    revalidatePath("/templates");
    return { success: true };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to delete template";
    return { success: false, error: message };
  }
}

export async function duplicateTemplate(id: string) {
  try {
    const result = await serverFetch<Template>(`/templates/${id}/duplicate`, {
      method: "POST",
    });
    revalidatePath("/templates");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to duplicate template";
    return { success: false, error: message };
  }
}

export async function updateTemplateBuilder(
  id: string,
  builderContent: BuilderContent,
) {
  try {
    const result = await serverFetch<Template>(`/templates/${id}/builder`, {
      method: "PATCH",
      body: { builderContent },
    });
    revalidatePath("/templates");
    revalidatePath(`/templates/${id}`);
    revalidatePath(`/templates/${id}/builder`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to save builder template";
    return { success: false, error: message };
  }
}
