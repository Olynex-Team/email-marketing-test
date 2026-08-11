"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";
import type {
  AccountSettingsResponse,
  UpdateAccountInfoDto,
  UpdateOrganizationSettingsDto,
  UpdateBrandingSettingsDto,
  UpdateLocalizationSettingsDto,
  UpdateNotificationSettingsDto,
  UpdateTrackingSettingsDto,
  UpdateSecuritySettingsDto,
  UpdateDeliverySettingsDto,
  UpdateTeamSettingsDto,
  UpdateFeatureFlagsDto,
  UpdatePreferencesDto,
  SettingsAuditLogResponse,
} from "@repo/validation";

export async function getAccountSettings() {
  try {
    const data = await serverFetch<AccountSettingsResponse>("/settings", {
      revalidate: 5,
      tags: ["account-settings"],
    });

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch settings";
    return { success: false, error: message };
  }
}

export async function updateAccountInfo(dto: UpdateAccountInfoDto) {
  try {
    const data = await serverFetch<AccountSettingsResponse>(
      "/settings/account",
      {
        method: "PATCH",
        body: dto,
      },
    );

    revalidatePath("/settings");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update account information";
    return { success: false, error: message };
  }
}

export async function updateOrganizationSettings(
  dto: UpdateOrganizationSettingsDto,
) {
  try {
    const data = await serverFetch<AccountSettingsResponse>(
      "/settings/organization",
      {
        method: "PATCH",
        body: dto,
      },
    );

    revalidatePath("/settings");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update organization settings";
    return { success: false, error: message };
  }
}

export async function updateBrandingSettings(dto: UpdateBrandingSettingsDto) {
  try {
    const data = await serverFetch<AccountSettingsResponse>(
      "/settings/branding",
      {
        method: "PATCH",
        body: dto,
      },
    );

    revalidatePath("/settings");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update branding settings";
    return { success: false, error: message };
  }
}

export async function updateLocalizationSettings(
  dto: UpdateLocalizationSettingsDto,
) {
  try {
    const data = await serverFetch<AccountSettingsResponse>(
      "/settings/localization",
      {
        method: "PATCH",
        body: dto,
      },
    );

    revalidatePath("/settings");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update localization settings";
    return { success: false, error: message };
  }
}

export async function updateNotificationSettings(
  dto: UpdateNotificationSettingsDto,
) {
  try {
    const data = await serverFetch<AccountSettingsResponse>(
      "/settings/notifications",
      {
        method: "PATCH",
        body: dto,
      },
    );

    revalidatePath("/settings");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update notification settings";
    return { success: false, error: message };
  }
}

export async function updateTrackingSettings(dto: UpdateTrackingSettingsDto) {
  try {
    const data = await serverFetch<AccountSettingsResponse>(
      "/settings/tracking",
      {
        method: "PATCH",
        body: dto,
      },
    );

    revalidatePath("/settings");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update tracking settings";
    return { success: false, error: message };
  }
}

export async function updateSecuritySettings(dto: UpdateSecuritySettingsDto) {
  try {
    const data = await serverFetch<AccountSettingsResponse>(
      "/settings/security",
      {
        method: "PATCH",
        body: dto,
      },
    );

    revalidatePath("/settings");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update security settings";
    return { success: false, error: message };
  }
}

export async function updateDeliverySettings(dto: UpdateDeliverySettingsDto) {
  try {
    const data = await serverFetch<AccountSettingsResponse>(
      "/settings/delivery",
      {
        method: "PATCH",
        body: dto,
      },
    );

    revalidatePath("/settings");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update delivery settings";
    return { success: false, error: message };
  }
}

export async function updateTeamSettings(dto: UpdateTeamSettingsDto) {
  try {
    const data = await serverFetch<AccountSettingsResponse>("/settings/team", {
      method: "PATCH",
      body: dto,
    });

    revalidatePath("/settings");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to update team settings";
    return { success: false, error: message };
  }
}

export async function updateFeatureFlags(dto: UpdateFeatureFlagsDto) {
  try {
    const data = await serverFetch<AccountSettingsResponse>(
      "/settings/feature-flags",
      {
        method: "PATCH",
        body: dto,
      },
    );

    revalidatePath("/settings");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to update feature flags";
    return { success: false, error: message };
  }
}

export async function updatePreferences(dto: UpdatePreferencesDto) {
  try {
    const data = await serverFetch<AccountSettingsResponse>(
      "/settings/preferences",
      {
        method: "PATCH",
        body: dto,
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to update preferences";
    return { success: false, error: message };
  }
}

export async function getSettingsAuditLogs() {
  try {
    const data = await serverFetch<SettingsAuditLogResponse[]>(
      "/settings/audit-logs",
      {
        revalidate: 0,
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch audit logs";
    return { success: false, error: message };
  }
}
