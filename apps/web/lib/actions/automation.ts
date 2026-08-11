"use server";

import { serverFetch } from "../api/server";
import { revalidatePath } from "next/cache";
import type {
  QueryWorkflowsDto,
  CreateWorkflowDto,
  UpdateWorkflowDto,
  SaveWorkflowGraphDto,
  EnrollContactDto,
  QueryWorkflowExecutionsDto,
  WorkflowListResponse,
  WorkflowDetailResponse,
  WorkflowExecutionsListResponse,
  WorkflowExecutionDetailResponse,
  WorkflowStatsResponse,
} from "@repo/validation";

export async function getWorkflows(query: Partial<QueryWorkflowsDto> = {}) {
  try {
    const params = new URLSearchParams();
    if (query.page) params.append("page", String(query.page));
    if (query.limit) params.append("limit", String(query.limit));
    if (query.search) params.append("search", query.search);
    if (query.status) params.append("status", query.status);
    if (query.sortBy) params.append("sortBy", query.sortBy);
    if (query.sortOrder) params.append("sortOrder", query.sortOrder);

    const queryString = params.toString() ? `?${params.toString()}` : "";
    const data = await serverFetch<WorkflowListResponse>(
      `/automation/workflows${queryString}`,
      {
        revalidate: 10,
        tags: ["workflows-list"],
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch workflows";
    return { success: false, error: message };
  }
}

export async function getWorkflow(id: string) {
  try {
    const data = await serverFetch<WorkflowDetailResponse>(
      `/automation/workflows/${id}`,
      {
        revalidate: 5,
        tags: [`workflow-${id}`],
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch workflow";
    return { success: false, error: message };
  }
}

export async function createWorkflow(dto: CreateWorkflowDto) {
  try {
    const data = await serverFetch<any>("/automation/workflows", {
      method: "POST",
      body: dto,
    });

    revalidatePath("/automation");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to create workflow";
    return { success: false, error: message };
  }
}

export async function updateWorkflow(id: string, dto: UpdateWorkflowDto) {
  try {
    const data = await serverFetch<any>(`/automation/workflows/${id}`, {
      method: "PUT",
      body: dto,
    });

    revalidatePath("/automation");
    revalidatePath(`/automation/${id}`);
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to update workflow";
    return { success: false, error: message };
  }
}

export async function saveWorkflowGraph(id: string, dto: SaveWorkflowGraphDto) {
  try {
    const data = await serverFetch<WorkflowDetailResponse>(
      `/automation/workflows/${id}/graph`,
      {
        method: "PUT",
        body: dto,
      },
    );

    revalidatePath(`/automation/${id}`);
    revalidatePath(`/automation/${id}/builder`);
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to save workflow graph";
    return { success: false, error: message };
  }
}

export async function publishWorkflow(id: string) {
  try {
    const data = await serverFetch<WorkflowDetailResponse>(
      `/automation/workflows/${id}/publish`,
      {
        method: "POST",
      },
    );

    revalidatePath("/automation");
    revalidatePath(`/automation/${id}`);
    revalidatePath(`/automation/${id}/builder`);
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to publish workflow";
    return { success: false, error: message };
  }
}

export async function pauseWorkflow(id: string) {
  try {
    const data = await serverFetch<any>(`/automation/workflows/${id}/pause`, {
      method: "POST",
    });

    revalidatePath("/automation");
    revalidatePath(`/automation/${id}`);
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to pause workflow";
    return { success: false, error: message };
  }
}

export async function resumeWorkflow(id: string) {
  try {
    const data = await serverFetch<any>(`/automation/workflows/${id}/resume`, {
      method: "POST",
    });

    revalidatePath("/automation");
    revalidatePath(`/automation/${id}`);
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to resume workflow";
    return { success: false, error: message };
  }
}

export async function deleteWorkflow(id: string) {
  try {
    const data = await serverFetch<any>(`/automation/workflows/${id}`, {
      method: "DELETE",
    });

    revalidatePath("/automation");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to delete workflow";
    return { success: false, error: message };
  }
}

export async function duplicateWorkflow(id: string) {
  try {
    const data = await serverFetch<any>(
      `/automation/workflows/${id}/duplicate`,
      {
        method: "POST",
      },
    );

    revalidatePath("/automation");
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to duplicate workflow";
    return { success: false, error: message };
  }
}

export async function enrollContact(id: string, dto: EnrollContactDto) {
  try {
    const data = await serverFetch<any>(`/automation/workflows/${id}/enroll`, {
      method: "POST",
      body: dto,
    });

    revalidatePath(`/automation/${id}`);
    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to enroll contact";
    return { success: false, error: message };
  }
}

export async function getWorkflowExecutions(
  id: string,
  query: Partial<QueryWorkflowExecutionsDto> = {},
) {
  try {
    const params = new URLSearchParams();
    if (query.page) params.append("page", String(query.page));
    if (query.limit) params.append("limit", String(query.limit));
    if (query.status) params.append("status", query.status);
    if (query.search) params.append("search", query.search);
    if (query.contactId) params.append("contactId", query.contactId);

    const queryString = params.toString() ? `?${params.toString()}` : "";
    const data = await serverFetch<WorkflowExecutionsListResponse>(
      `/automation/workflows/${id}/executions${queryString}`,
      {
        revalidate: 5,
        tags: [`workflow-executions-${id}`],
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch executions";
    return { success: false, error: message };
  }
}

export async function getWorkflowExecutionDetail(
  id: string,
  executionId: string,
) {
  try {
    const data = await serverFetch<WorkflowExecutionDetailResponse>(
      `/automation/workflows/${id}/executions/${executionId}`,
      {
        revalidate: 5,
        tags: [`workflow-execution-${executionId}`],
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch execution detail";
    return { success: false, error: message };
  }
}

export async function getWorkflowStats(id: string) {
  try {
    const data = await serverFetch<WorkflowStatsResponse>(
      `/automation/workflows/${id}/stats`,
      {
        revalidate: 10,
        tags: [`workflow-stats-${id}`],
      },
    );

    return { success: true, data };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch workflow stats";
    return { success: false, error: message };
  }
}
