"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";
import type {
  SenderIdentityT,
  SenderIdentitiesResponseT,
  VerifySenderResultT,
} from "../../types/sender-identities";
import type {
  CreateSenderIdentityDto,
  UpdateSenderIdentityDto,
  QuerySenderIdentitiesDto,
  TestSenderIdentityDto,
} from "@repo/validation";

export async function getSenderIdentities(
  query?: Partial<QuerySenderIdentitiesDto>,
) {
  try {
    const params = new URLSearchParams();
    if (query?.page) params.append("page", String(query.page));
    if (query?.limit) params.append("limit", String(query.limit));
    if (query?.search) params.append("search", query.search);
    if (query?.status) params.append("status", query.status);
    if (query?.providerId) params.append("providerId", query.providerId);

    const queryString = params.toString();
    const endpoint = queryString
      ? `/sender-identities?${queryString}`
      : "/sender-identities";

    const result = await serverFetch<SenderIdentitiesResponseT>(endpoint, {
      cache: "no-store",
    });
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch sender identities";
    return { success: false, error: message };
  }
}

export async function getSenderIdentity(id: string) {
  try {
    const result = await serverFetch<SenderIdentityT>(
      `/sender-identities/${id}`,
      {
        cache: "no-store",
      },
    );
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch sender identity";
    return { success: false, error: message };
  }
}

export async function createSenderIdentity(data: CreateSenderIdentityDto) {
  try {
    const result = await serverFetch<SenderIdentityT>("/sender-identities", {
      method: "POST",
      body: data,
    });
    revalidatePath("/settings/sender-identities");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to create sender identity";
    return { success: false, error: message };
  }
}

export async function updateSenderIdentity(
  id: string,
  data: UpdateSenderIdentityDto,
) {
  try {
    const result = await serverFetch<SenderIdentityT>(
      `/sender-identities/${id}`,
      {
        method: "PATCH",
        body: data,
      },
    );
    revalidatePath("/settings/sender-identities");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update sender identity";
    return { success: false, error: message };
  }
}

export async function deleteSenderIdentity(id: string) {
  try {
    const result = await serverFetch<{ success: boolean; message: string }>(
      `/sender-identities/${id}`,
      {
        method: "DELETE",
      },
    );
    revalidatePath("/settings/sender-identities");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to delete sender identity";
    return { success: false, error: message };
  }
}

export async function verifySenderIdentity(id: string) {
  try {
    const result = await serverFetch<VerifySenderResultT>(
      `/sender-identities/${id}/verify`,
      {
        method: "POST",
      },
    );
    revalidatePath("/settings/sender-identities");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to verify sender identity";
    return { success: false, error: message };
  }
}

export async function setDefaultSenderIdentity(id: string) {
  try {
    const result = await serverFetch<SenderIdentityT>(
      `/sender-identities/${id}/default`,
      {
        method: "POST",
      },
    );
    revalidatePath("/settings/sender-identities");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to set default sender identity";
    return { success: false, error: message };
  }
}

export async function testSenderIdentity(
  id: string,
  data: TestSenderIdentityDto,
) {
  try {
    const result = await serverFetch<{
      success: boolean;
      messageId?: string;
      message: string;
    }>(`/sender-identities/${id}/test`, {
      method: "POST",
      body: data,
    });
    revalidatePath("/settings/sender-identities");
    return { success: true, data: result };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to send test email";
    return { success: false, error: message };
  }
}
