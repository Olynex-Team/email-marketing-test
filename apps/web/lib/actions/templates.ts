"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";
import type { Template } from "../../app/(dashboard)/templates/types";
import type { BuilderContent, TemplateStatus } from "@repo/validation";

export async function createTemplate(data: {
  name: string;
  subject: string;
  previewText?: string | null;
  content: string;
  textContent?: string | null;
  builderContent?: BuilderContent | null;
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

export async function createTemplateFromPreset(data: {
  presetId: string;
  name?: string;
  status?: TemplateStatus;
}) {
  try {
    const result = await serverFetch<Template>("/templates/from-preset", {
      method: "POST",
      body: data,
    });
    revalidatePath("/templates");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to create template from preset";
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
    builderContent?: BuilderContent | null;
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
    revalidatePath(`/templates/${id}/builder`);
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to update template";
    return { success: false, error: message };
  }
}

export async function getTemplatePreview(id: string) {
  try {
    const result = await serverFetch<{
      id: string;
      name: string;
      subject: string;
      previewText: string | null;
      content: string;
      type: "HTML" | "BUILDER";
      status: TemplateStatus;
    }>(`/templates/${id}/preview`, { cache: "no-store" });
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to load template preview";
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

export async function sendTemplateTestEmail(
  id: string,
  data: {
    email: string;
    subject?: string;
    previewText?: string | null;
    htmlContent?: string;
  },
) {
  try {
    const result = await serverFetch<{
      success: boolean;
      messageId?: string;
      recipient: string;
      sender: string;
    }>(`/templates/${id}/test-send`, {
      method: "POST",
      body: data,
    });
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to send test email";
    return { success: false, error: message };
  }
}
