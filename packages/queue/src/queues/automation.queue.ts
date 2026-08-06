export const AUTOMATION_QUEUE_NAME = 'automation';

export enum AutomationJobActions {
  /** Enrolls a contact into a workflow */
  ENROLL_CONTACT = 'automation-enroll-contact',
  /** Executes a specific node in a workflow execution */
  EXECUTE_STEP = 'automation-execute-step',
  /** Resumes execution after delay or wait timer expires */
  RESUME_DELAYED_STEP = 'automation-resume-delayed-step',
}

/** Payload for enrolling a contact into a workflow */
export interface EnrollContactJobPayload {
  workflowId: string;
  workflowVersionId?: string;
  accountId: string;
  contactId: string;
  triggerEvent?: Record<string, any>;
  idempotencyKey?: string;
}

/** Payload for executing a workflow step */
export interface ExecuteStepJobPayload {
  executionId: string;
  accountId: string;
  nodeId: string;
}

/** Payload for resuming after a delay timer */
export interface ResumeDelayedStepJobPayload {
  executionId: string;
  accountId: string;
  nodeId: string;
  nextNodeId: string;
}
