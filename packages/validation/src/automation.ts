import { z } from "zod";

export const WorkflowStatusEnum = z.enum([
  "DRAFT",
  "ACTIVE",
  "PAUSED",
  "ARCHIVED",
]);
export type WorkflowStatus = z.infer<typeof WorkflowStatusEnum>;

export const WorkflowNodeTypeEnum = z.enum([
  "TRIGGER",
  "CONDITION",
  "ACTION",
  "DELAY",
  "WAIT",
]);
export type WorkflowNodeType = z.infer<typeof WorkflowNodeTypeEnum>;

export const WorkflowExecutionStatusEnum = z.enum([
  "PENDING",
  "RUNNING",
  "WAITING",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
]);
export type WorkflowExecutionStatus = z.infer<
  typeof WorkflowExecutionStatusEnum
>;

export const WorkflowStepStatusEnum = z.enum([
  "PENDING",
  "RUNNING",
  "SUCCESS",
  "FAILED",
  "SKIPPED",
]);
export type WorkflowStepStatus = z.infer<typeof WorkflowStepStatusEnum>;

export const TriggerTypeEnum = z.enum([
  "MANUAL",
  "CONTACT_ADDED",
  "TAG_ADDED",
  "TAG_REMOVED",
  "LIST_JOINED",
  "LIST_LEFT",
  "CAMPAIGN_COMPLETED",
]);
export type TriggerType = z.infer<typeof TriggerTypeEnum>;

export const ConditionTypeEnum = z.enum([
  "HAS_TAG",
  "IN_LIST",
  "CONTACT_FIELD",
  "CAMPAIGN_STATUS",
]);
export type ConditionType = z.infer<typeof ConditionTypeEnum>;

export const ActionTypeEnum = z.enum([
  "SEND_CAMPAIGN",
  "ADD_TAG",
  "REMOVE_TAG",
  "ADD_TO_LIST",
  "REMOVE_FROM_LIST",
  "DELAY",
  "WAIT",
]);
export type ActionType = z.infer<typeof ActionTypeEnum>;

// Node Config Schemas
export const triggerConfigSchema = z
  .object({
    tagId: z.string().optional(),
    listId: z.string().optional(),
    campaignId: z.string().optional(),
  })
  .passthrough();

export const conditionConfigSchema = z
  .object({
    tagId: z.string().optional(),
    listId: z.string().optional(),
    campaignId: z.string().optional(),
    field: z.string().optional(),
    operator: z
      .enum(["equals", "not_equals", "contains", "is_empty", "is_not_empty"])
      .optional(),
    value: z.string().optional(),
    expectedStatus: z.string().optional(),
  })
  .passthrough();

export const actionConfigSchema = z
  .object({
    campaignId: z.string().optional(),
    tagId: z.string().optional(),
    listId: z.string().optional(),
    delayUnit: z.enum(["minutes", "hours", "days"]).optional(),
    delayValue: z.number().min(1).optional(),
    waitUntil: z.string().datetime().optional(),
  })
  .passthrough();

// Node & Edge Schemas
export const workflowNodeSchema = z.object({
  nodeId: z.string().min(1),
  type: WorkflowNodeTypeEnum,
  subType: z.string().min(1),
  name: z.string().min(1).max(100),
  config: z.record(z.string(), z.any()).default({}),
  positionX: z.number().default(0),
  positionY: z.number().default(0),
});
export type WorkflowNodeDto = z.infer<typeof workflowNodeSchema>;

export const workflowEdgeSchema = z.object({
  edgeId: z.string().min(1),
  sourceNodeId: z.string().min(1),
  targetNodeId: z.string().min(1),
  sourceHandle: z.string().nullish(),
});
export type WorkflowEdgeDto = z.infer<typeof workflowEdgeSchema>;

// Workflow CRUD Schemas
export const createWorkflowSchema = z.object({
  name: z.string().min(1, "Workflow name is required").max(100),
  description: z.string().max(500).optional(),
});
export type CreateWorkflowDto = z.infer<typeof createWorkflowSchema>;

export const updateWorkflowSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).nullish(),
  status: WorkflowStatusEnum.optional(),
});
export type UpdateWorkflowDto = z.infer<typeof updateWorkflowSchema>;

export const saveWorkflowGraphSchema = z.object({
  nodes: z.array(workflowNodeSchema).min(1, "At least one node is required"),
  edges: z.array(workflowEdgeSchema).default([]),
});
export type SaveWorkflowGraphDto = z.infer<typeof saveWorkflowGraphSchema>;

export const enrollContactSchema = z.object({
  contactId: z.string().min(1, "Contact ID is required"),
  metadata: z.record(z.string(), z.any()).optional(),
});
export type EnrollContactDto = z.infer<typeof enrollContactSchema>;

export const queryWorkflowsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  status: WorkflowStatusEnum.optional(),
  sortBy: z
    .enum(["createdAt", "updatedAt", "name", "publishedAt"])
    .default("updatedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type QueryWorkflowsDto = z.infer<typeof queryWorkflowsSchema>;

export const queryWorkflowExecutionsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: WorkflowExecutionStatusEnum.optional(),
  contactId: z.string().optional(),
  search: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});
export type QueryWorkflowExecutionsDto = z.infer<
  typeof queryWorkflowExecutionsSchema
>;

// Response Models
export interface WorkflowSummaryItem {
  id: string;
  name: string;
  description: string | null;
  status: WorkflowStatus;
  currentVersion: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  stats: {
    totalEnrolled: number;
    activeExecutions: number;
    completedExecutions: number;
    failedExecutions: number;
  };
}

export interface WorkflowListResponse {
  items: WorkflowSummaryItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface WorkflowDetailResponse {
  id: string;
  name: string;
  description: string | null;
  status: WorkflowStatus;
  currentVersion: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  version: {
    id: string;
    version: number;
    status: WorkflowStatus;
    publishedAt: string | null;
    nodes: WorkflowNodeDto[];
    edges: WorkflowEdgeDto[];
  };
  stats: {
    totalEnrolled: number;
    activeExecutions: number;
    completedExecutions: number;
    failedExecutions: number;
  };
}

export interface WorkflowExecutionSummaryItem {
  id: string;
  workflowId: string;
  workflowVersionId: string;
  contactId: string;
  contactEmail: string;
  contactName: string | null;
  status: WorkflowExecutionStatus;
  currentNodeId: string | null;
  error: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  stepsCount: number;
}

export interface WorkflowExecutionsListResponse {
  items: WorkflowExecutionSummaryItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface WorkflowExecutionStepItem {
  id: string;
  nodeId: string;
  nodeType: WorkflowNodeType;
  subType: string | null;
  status: WorkflowStepStatus;
  input: Record<string, any> | null;
  output: Record<string, any> | null;
  error: string | null;
  startedAt: string;
  completedAt: string | null;
}

export interface WorkflowExecutionDetailResponse {
  execution: {
    id: string;
    workflowId: string;
    workflowName: string;
    workflowVersion: number;
    contactId: string;
    contactEmail: string;
    contactName: string | null;
    status: WorkflowExecutionStatus;
    currentNodeId: string | null;
    error: string | null;
    startedAt: string | null;
    completedAt: string | null;
    createdAt: string;
  };
  steps: WorkflowExecutionStepItem[];
}

export interface WorkflowStatsResponse {
  workflowId: string;
  totalEnrolled: number;
  activeExecutions: number;
  completedExecutions: number;
  failedExecutions: number;
  completionRate: number;
  nodeDropoffs: Array<{
    nodeId: string;
    nodeName: string;
    nodeType: WorkflowNodeType;
    enteredCount: number;
    completedCount: number;
    failedCount: number;
  }>;
}
