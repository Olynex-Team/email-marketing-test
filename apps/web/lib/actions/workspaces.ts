"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { serverFetch } from "../api/server";

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  memberCount: number;
  plan: string;
  billingStatus: string;
  logoUrl: string | null;
  createdAt: string;
}

export interface WorkspaceMemberItem {
  id: string;
  userId: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  createdAt: string;
  user: {
    id: string;
    email: string;
    fullName: string;
  };
}

export interface WorkspaceInviteItem {
  id: string;
  email: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  expiresAt: string;
  createdAt: string;
}

export async function getWorkspaces(): Promise<{
  success: boolean;
  data: WorkspaceSummary[];
}> {
  try {
    const data = await serverFetch<WorkspaceSummary[]>("/workspaces", {
      cache: "no-store",
    });
    return { success: true, data: Array.isArray(data) ? data : [] };
  } catch (error: unknown) {
    return {
      success: false,
      data: [],
    };
  }
}

export async function switchWorkspace(workspaceId: string) {
  const cookieStore = await cookies();
  cookieStore.set("active_workspace_id", workspaceId, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/", "layout");
  return { success: true };
}

export async function createWorkspace(name: string) {
  try {
    const data = await serverFetch<{
      id: string;
      name: string;
      slug: string;
      role: string;
    }>("/workspaces", {
      method: "POST",
      body: { name },
    });
    const cookieStore = await cookies();
    cookieStore.set("active_workspace_id", data.id, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
    revalidatePath("/", "layout");
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to create workspace",
    };
  }
}

export async function getWorkspaceMembers(workspaceId: string): Promise<{
  success: boolean;
  data?: {
    workspaceId: string;
    currentUserRole: "OWNER" | "ADMIN" | "MEMBER";
    members: WorkspaceMemberItem[];
    invites: WorkspaceInviteItem[];
  };
  error?: string;
}> {
  try {
    const data = await serverFetch<{
      workspaceId: string;
      currentUserRole: "OWNER" | "ADMIN" | "MEMBER";
      members: WorkspaceMemberItem[];
      invites: WorkspaceInviteItem[];
    }>(`/workspaces/${workspaceId}/members`, {
      cache: "no-store",
    });
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to load workspace members",
    };
  }
}

export async function inviteWorkspaceMember(
  workspaceId: string,
  payload: { email: string; role: "ADMIN" | "MEMBER" },
) {
  try {
    const data = await serverFetch<{
      id: string;
      email: string;
      role: string;
      expiresAt: string;
      inviteUrl: string;
    }>(`/workspaces/${workspaceId}/invites`, {
      method: "POST",
      body: payload,
    });
    revalidatePath("/settings/team");
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to send invitation",
    };
  }
}

export async function revokeWorkspaceInvite(
  workspaceId: string,
  inviteId: string,
) {
  try {
    await serverFetch(`/workspaces/${workspaceId}/invites/${inviteId}`, {
      method: "DELETE",
    });
    revalidatePath("/settings/team");
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to revoke invitation",
    };
  }
}

export async function updateWorkspaceMemberRole(
  workspaceId: string,
  userId: string,
  role: "ADMIN" | "MEMBER",
) {
  try {
    const data = await serverFetch(
      `/workspaces/${workspaceId}/members/${userId}`,
      {
        method: "PATCH",
        body: { role },
      },
    );
    revalidatePath("/settings/team");
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to update member role",
    };
  }
}

export async function removeWorkspaceMember(
  workspaceId: string,
  userId: string,
) {
  try {
    await serverFetch(`/workspaces/${workspaceId}/members/${userId}`, {
      method: "DELETE",
    });
    revalidatePath("/settings/team");
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to remove member",
    };
  }
}

export async function acceptWorkspaceInvite(token: string) {
  try {
    const data = await serverFetch<{
      success: boolean;
      workspaceId: string;
      workspaceName: string;
      role: string;
    }>("/workspaces/invites/accept", {
      method: "POST",
      body: { token },
    });
    const cookieStore = await cookies();
    cookieStore.set("active_workspace_id", data.workspaceId, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
    revalidatePath("/", "layout");
    return { success: true, data };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to accept workspace invitation",
    };
  }
}
