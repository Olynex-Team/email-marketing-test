"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";

export async function createLandingPage(data: any) {
  try {
    const result = await serverFetch<any>("/landing-pages", {
      method: "POST",
      body: data,
    });
    revalidatePath("/landing-pages");
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateLandingPage(id: string, data: any) {
  try {
    const result = await serverFetch<any>(`/landing-pages/${id}`, {
      method: "PATCH",
      body: data,
    });
    revalidatePath("/landing-pages");
    revalidatePath(`/landing-pages/${id}`);
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateLandingPageBuilder(id: string, data: any) {
  try {
    const result = await serverFetch<any>(`/landing-pages/${id}/builder`, {
      method: "PATCH",
      body: data,
    });
    revalidatePath(`/landing-pages/${id}/builder`);
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function publishLandingPage(id: string) {
  try {
    const result = await serverFetch<any>(`/landing-pages/${id}/publish`, {
      method: "POST",
    });
    revalidatePath("/landing-pages");
    revalidatePath(`/landing-pages/${id}`);
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function archiveLandingPage(id: string) {
  try {
    const result = await serverFetch<any>(`/landing-pages/${id}/archive`, {
      method: "POST",
    });
    revalidatePath("/landing-pages");
    revalidatePath(`/landing-pages/${id}`);
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function duplicateLandingPage(id: string) {
  try {
    const result = await serverFetch<any>(`/landing-pages/${id}/duplicate`, {
      method: "POST",
    });
    revalidatePath("/landing-pages");
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteLandingPage(id: string) {
  try {
    const result = await serverFetch<any>(`/landing-pages/${id}`, {
      method: "DELETE",
    });
    revalidatePath("/landing-pages");
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function submitLandingPageFormAction(
  slug: string,
  formId: string,
  payload: any,
) {
  try {
    const data = await serverFetch<{
      success: boolean;
      message: string;
      doubleOptInPending?: boolean;
      redirectUrl?: string | null;
    }>(
      `/public/pages/${slug}/forms/${formId}/submit`,
      {
        method: "POST",
        body: payload,
      },
    );
    return {
      success: true,
      message: data.message || "Thank you for subscribing!",
      doubleOptInPending: data.doubleOptInPending,
      redirectUrl: data.redirectUrl ?? null,
    };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to submit form";
    return { success: false, error: message };
  }
}
