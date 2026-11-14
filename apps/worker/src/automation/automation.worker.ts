import { Processor, WorkerHost, InjectQueue } from "@nestjs/bullmq";
import { Job, Queue } from "bullmq";
import { Logger } from "@nestjs/common";
import {
  prisma,
  WorkflowExecutionStatus,
  WorkflowStepStatus,
} from "@repo/database";
import {
  AUTOMATION_QUEUE_NAME,
  CAMPAIGN_QUEUE_NAME,
  EMAIL_QUEUE_NAME,
  CampaignJobActions,
  AutomationJobActions,
  EmailJobActions,
  type EnrollContactJobPayload,
  type ExecuteStepJobPayload,
  type ResumeDelayedStepJobPayload,
  type InitiateCampaignSendPayload,
  type SendAutomationEmailPayload,
} from "@repo/queue";

const MAX_EXECUTION_STEPS = 50;

@Processor(AUTOMATION_QUEUE_NAME)
export class AutomationWorker extends WorkerHost {
  private readonly logger = new Logger(AutomationWorker.name);

  constructor(
    @InjectQueue(AUTOMATION_QUEUE_NAME) private readonly automationQueue: Queue,
    @InjectQueue(CAMPAIGN_QUEUE_NAME) private readonly campaignQueue: Queue,
    @InjectQueue(EMAIL_QUEUE_NAME) private readonly emailQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(
      `Processing automation job ${job.id} of action ${job.name}`,
    );

    try {
      switch (job.name) {
        case AutomationJobActions.ENROLL_CONTACT:
          return await this.handleEnrollContact(
            job.data as EnrollContactJobPayload,
          );
        case AutomationJobActions.EXECUTE_STEP:
          return await this.handleExecuteStep(
            job.data as ExecuteStepJobPayload,
          );
        case AutomationJobActions.RESUME_DELAYED_STEP:
          return await this.handleResumeDelayedStep(
            job.data as ResumeDelayedStepJobPayload,
          );
        default:
          this.logger.warn(`Unknown automation job action: ${job.name}`);
          return { status: "ignored" };
      }
    } catch (err: any) {
      this.logger.error(
        `Error processing job ${job.id}: ${err.message}`,
        err.stack,
      );
      throw err;
    }
  }

  /**
   * Enroll a contact into a workflow
   */
  private async handleEnrollContact(payload: EnrollContactJobPayload) {
    const { workflowId, accountId, contactId, triggerEvent, idempotencyKey } =
      payload;

    // 1. Fetch workflow and verify status
    const workflow = await prisma.workflow.findFirst({
      where: { id: workflowId, accountId, deletedAt: null },
      include: {
        versions: {
          where: { status: "ACTIVE" },
          orderBy: { version: "desc" },
          take: 1,
          include: {
            nodes: true,
            edges: true,
          },
        },
      },
    });

    if (!workflow) {
      this.logger.warn(
        `Workflow ${workflowId} not found for account ${accountId}`,
      );
      return { status: "skipped", reason: "workflow_not_found" };
    }

    // Refinement 5: Pausing a workflow blocks new enrollments
    if (workflow.status !== "ACTIVE") {
      this.logger.log(
        `Workflow ${workflowId} is ${workflow.status}, blocking new enrollment.`,
      );
      return { status: "skipped", reason: "workflow_not_active" };
    }

    const activeVersion = workflow.versions[0];
    if (!activeVersion) {
      this.logger.warn(`Workflow ${workflowId} has no active version`);
      return { status: "skipped", reason: "no_active_version" };
    }

    // 2. Check Idempotency Key (Refinement 2)
    const effectiveIdempotencyKey =
      idempotencyKey ||
      `${workflowId}_${activeVersion.id}_${contactId}_${triggerEvent?.type || "manual"}_${Date.now()}`;

    if (idempotencyKey) {
      const existing = await prisma.workflowExecution.findFirst({
        where: { accountId, idempotencyKey },
      });
      if (existing) {
        this.logger.log(
          `Execution with idempotency key ${idempotencyKey} already exists. Skipping.`,
        );
        return { status: "skipped", reason: "duplicate_idempotency_key" };
      }
    }

    // 3. Locate Trigger Node
    const triggerNode = activeVersion.nodes.find((n) => n.type === "TRIGGER");
    if (!triggerNode) {
      this.logger.warn(
        `Workflow version ${activeVersion.id} has no trigger node`,
      );
      return { status: "failed", reason: "no_trigger_node" };
    }

    // 4. Create WorkflowExecution
    const execution = await prisma.workflowExecution.create({
      data: {
        accountId,
        workflowId: workflow.id,
        workflowVersionId: activeVersion.id,
        contactId,
        status: WorkflowExecutionStatus.RUNNING,
        currentNodeId: triggerNode.nodeId,
        idempotencyKey: effectiveIdempotencyKey,
        startedAt: new Date(),
        metadata: triggerEvent ? (triggerEvent as any) : undefined,
      },
    });

    // 5. Record Trigger Step
    await prisma.workflowExecutionStep.create({
      data: {
        accountId,
        executionId: execution.id,
        nodeId: triggerNode.nodeId,
        nodeType: triggerNode.type,
        subType: triggerNode.subType,
        status: WorkflowStepStatus.SUCCESS,
        input: triggerEvent ? (triggerEvent as any) : undefined,
        output: { enrolledAt: new Date().toISOString() },
        completedAt: new Date(),
      },
    });

    // 6. Find next outgoing edges from trigger node
    const outgoingEdges = activeVersion.edges.filter(
      (e) =>
        e.sourceNodeId === triggerNode.id ||
        e.sourceNodeId === triggerNode.nodeId,
    );

    for (const edge of outgoingEdges) {
      const nextNode = activeVersion.nodes.find(
        (n) => n.id === edge.targetNodeId || n.nodeId === edge.targetNodeId,
      );
      if (nextNode) {
        await this.automationQueue.add(
          AutomationJobActions.EXECUTE_STEP,
          {
            executionId: execution.id,
            accountId,
            nodeId: nextNode.nodeId,
          } as ExecuteStepJobPayload,
          { removeOnComplete: true },
        );
      }
    }

    return { status: "enrolled", executionId: execution.id };
  }

  /**
   * Execute a single step in a workflow execution
   */
  private async handleExecuteStep(payload: ExecuteStepJobPayload) {
    const { executionId, accountId, nodeId } = payload;

    // 1. Fetch execution and version snapshot
    const execution = await prisma.workflowExecution.findFirst({
      where: { id: executionId, accountId },
      include: {
        workflow: true,
        workflowVersion: {
          include: {
            nodes: true,
            edges: true,
          },
        },
        contact: {
          include: {
            tags: { include: { tag: true } },
            lists: { include: { list: true } },
          },
        },
        steps: true,
      },
    });

    if (!execution) {
      this.logger.warn(`Execution ${executionId} not found`);
      return { status: "not_found" };
    }

    // If cancelled or already completed/failed, abort
    if (
      execution.status === WorkflowExecutionStatus.COMPLETED ||
      execution.status === WorkflowExecutionStatus.FAILED ||
      execution.status === WorkflowExecutionStatus.CANCELLED
    ) {
      return { status: "ignored", currentStatus: execution.status };
    }

    // Refinement 3: Loop Protection - Maximum Execution Depth Check
    if (execution.steps.length >= MAX_EXECUTION_STEPS) {
      this.logger.error(
        `Execution ${executionId} exceeded maximum steps limit of ${MAX_EXECUTION_STEPS}`,
      );
      await prisma.workflowExecution.update({
        where: { id: execution.id },
        data: {
          status: WorkflowExecutionStatus.FAILED,
          error: `Execution terminated: exceeded maximum loop depth of ${MAX_EXECUTION_STEPS} steps.`,
          completedAt: new Date(),
        },
      });
      return { status: "max_depth_exceeded" };
    }

    // 2. Find target node in the version snapshot
    const node = execution.workflowVersion.nodes.find(
      (n) => n.nodeId === nodeId || n.id === nodeId,
    );
    if (!node) {
      this.logger.error(
        `Node ${nodeId} not found in version ${execution.workflowVersionId}`,
      );
      await this.markExecutionFailed(
        execution.id,
        `Node ${nodeId} not found in workflow definition.`,
      );
      return { status: "node_not_found" };
    }

    // Update current node on execution
    await prisma.workflowExecution.update({
      where: { id: execution.id },
      data: { currentNodeId: node.nodeId },
    });

    // 3. Process Node by Type
    const config = (node.config as Record<string, any>) || {};

    if (node.type === "CONDITION") {
      await this.processConditionNode(execution, node, config);
    } else if (node.type === "ACTION") {
      await this.processActionNode(execution, node, config);
    } else if (node.type === "DELAY" || node.type === "WAIT") {
      await this.processDelayNode(execution, node, config);
    } else {
      // Default / Pass-through
      await this.advanceToNextNodes(execution, node, "default");
    }

    return { status: "step_processed", nodeId: node.nodeId };
  }

  /**
   * Process Condition Node
   */
  private async resolveTagId(
    accountId: string,
    config: Record<string, any>,
  ): Promise<string | null> {
    if (config.tagId) return String(config.tagId);
    const name = config.tagName || config.value;
    if (!name) return null;
    const tag = await prisma.tag.findFirst({
      where: { accountId, name: String(name).trim() },
      select: { id: true },
    });
    return tag?.id || null;
  }

  private async resolveListId(
    accountId: string,
    config: Record<string, any>,
  ): Promise<string | null> {
    if (config.listId) return String(config.listId);
    const name = config.listName || config.value;
    if (!name) return null;
    const list = await prisma.list.findFirst({
      where: { accountId, name: String(name).trim(), deletedAt: null },
      select: { id: true },
    });
    return list?.id || null;
  }

  private async processConditionNode(
    execution: any,
    node: any,
    config: Record<string, any>,
  ) {
    const contact = execution.contact;
    let branchResult = false;
    const subType = node.subType;

    try {
      if (subType === "HAS_TAG") {
        const tagId = await this.resolveTagId(execution.accountId, config);
        branchResult = Boolean(
          tagId && contact.tags.some((t: any) => t.tagId === tagId),
        );
      } else if (subType === "IN_LIST") {
        const listId = await this.resolveListId(execution.accountId, config);
        branchResult = Boolean(
          listId && contact.lists.some((l: any) => l.listId === listId),
        );
      } else if (subType === "EMAIL_OPENED" || subType === "EMAIL_CLICKED") {
        const eventType = subType === "EMAIL_CLICKED" ? "CLICKED" : "OPENED";
        const lookbackHours = Number(config.withinHours || 0);
        const event = await prisma.trackingEvent.findFirst({
          where: {
            accountId: execution.accountId,
            contactId: contact.id,
            type: eventType,
            ...(config.campaignId ? { campaignId: String(config.campaignId) } : {}),
            ...(lookbackHours > 0
              ? {
                  occurredAt: {
                    gte: new Date(Date.now() - lookbackHours * 60 * 60 * 1000),
                  },
                }
              : {}),
          },
          select: { id: true },
        });
        branchResult = Boolean(event);
      } else if (subType === "CONTACT_FIELD") {
        const { field, operator, value } = config;
        const customFields =
          contact.customFields &&
          typeof contact.customFields === "object" &&
          !Array.isArray(contact.customFields)
            ? (contact.customFields as Record<string, unknown>)
            : {};
        const fieldValue =
          (field ? contact[field] ?? customFields[field] : undefined) ?? "";
        if (operator === "equals")
          branchResult =
            String(fieldValue).toLowerCase() === String(value ?? "").toLowerCase();
        else if (operator === "not_equals")
          branchResult =
            String(fieldValue).toLowerCase() !== String(value ?? "").toLowerCase();
        else if (operator === "contains")
          branchResult = String(fieldValue)
            .toLowerCase()
            .includes(String(value ?? "").toLowerCase());
        else if (operator === "is_empty") branchResult = !fieldValue;
        else if (operator === "is_not_empty") branchResult = !!fieldValue;
      } else if (subType === "CAMPAIGN_STATUS") {
        const campaignId = config.campaignId;
        const recipient = await prisma.campaignRecipient.findFirst({
          where: { campaignId, contactId: contact.id },
        });
        branchResult =
          recipient?.deliveryStatus === (config.expectedStatus || "SENT");
      }

      const branch = branchResult ? "yes" : "no";

      // Record step audit
      await prisma.workflowExecutionStep.create({
        data: {
          accountId: execution.accountId,
          executionId: execution.id,
          nodeId: node.nodeId,
          nodeType: node.type,
          subType: node.subType,
          status: WorkflowStepStatus.SUCCESS,
          input: config,
          output: { branch, evaluatedCondition: subType, result: branchResult },
          completedAt: new Date(),
        },
      });

      await this.advanceToNextNodes(execution, node, branch);
    } catch (err: any) {
      await this.recordStepError(execution, node, config, err.message);
      await this.markExecutionFailed(execution.id, err.message);
    }
  }

  /**
   * Process Action Node
   */
  private async processActionNode(
    execution: any,
    node: any,
    config: Record<string, any>,
  ) {
    const contact = execution.contact;
    const accountId = execution.accountId;
    const subType = node.subType;
    const structuredOutput: Record<string, any> = {};

    try {
      if (subType === "ADD_TAG") {
        const tagId = await this.resolveTagId(accountId, config);
        if (tagId) {
          await prisma.contactTag.upsert({
            where: {
              contactId_tagId: {
                contactId: contact.id,
                tagId,
              },
            },
            update: {},
            create: {
              contactId: contact.id,
              tagId,
            },
          });
          structuredOutput.tagId = tagId;
          structuredOutput.action = "TAG_ADDED";
        }
      } else if (subType === "REMOVE_TAG") {
        const tagId = await this.resolveTagId(accountId, config);
        if (tagId) {
          await prisma.contactTag.deleteMany({
            where: {
              contactId: contact.id,
              tagId,
            },
          });
          structuredOutput.tagId = tagId;
          structuredOutput.action = "TAG_REMOVED";
        }
      } else if (subType === "ADD_TO_LIST") {
        const listId = await this.resolveListId(accountId, config);
        if (listId) {
          await prisma.contactList.upsert({
            where: {
              contactId_listId: {
                contactId: contact.id,
                listId,
              },
            },
            update: {},
            create: {
              contactId: contact.id,
              listId,
            },
          });
          structuredOutput.listId = listId;
          structuredOutput.action = "LIST_JOINED";
        }
      } else if (subType === "REMOVE_FROM_LIST") {
        const listId = await this.resolveListId(accountId, config);
        if (listId) {
          await prisma.contactList.deleteMany({
            where: {
              contactId: contact.id,
              listId,
            },
          });
          structuredOutput.listId = listId;
          structuredOutput.action = "LIST_LEFT";
        }
      } else if (subType === "SEND_EMAIL") {
        const emailPayload: SendAutomationEmailPayload = {
          executionId: execution.id,
          nodeId: node.nodeId,
          accountId,
          contactId: contact.id,
          templateId: config.templateId || undefined,
          subject: config.subject || undefined,
          html: config.html || config.body || undefined,
          senderIdentityId: config.senderIdentityId || undefined,
        };
        await this.emailQueue.add(
          EmailJobActions.SEND_AUTOMATION_EMAIL,
          emailPayload,
          { removeOnComplete: true, attempts: 3, backoff: { type: "exponential", delay: 5000 } },
        );
        structuredOutput.templateId = config.templateId || null;
        structuredOutput.action = "AUTOMATION_EMAIL_QUEUED";
      } else if (subType === "SEND_CAMPAIGN" && config.campaignId) {
        // Enqueue campaign send through existing campaign orchestration
        await this.campaignQueue.add(
          CampaignJobActions.INITIATE_SEND,
          {
            campaignId: config.campaignId,
            accountId,
          } as InitiateCampaignSendPayload,
          { removeOnComplete: true },
        );
        structuredOutput.campaignId = config.campaignId;
        structuredOutput.action = "CAMPAIGN_TRIGGERED";
      }

      // Record step audit with structured output (Refinement 6)
      await prisma.workflowExecutionStep.create({
        data: {
          accountId,
          executionId: execution.id,
          nodeId: node.nodeId,
          nodeType: node.type,
          subType: node.subType,
          status: WorkflowStepStatus.SUCCESS,
          input: config,
          output: structuredOutput,
          completedAt: new Date(),
        },
      });

      await this.advanceToNextNodes(execution, node, "default");
    } catch (err: any) {
      await this.recordStepError(execution, node, config, err.message);
      await this.markExecutionFailed(execution.id, err.message);
    }
  }

  /**
   * Process Delay / Wait Node (Refinement 4: snapshot config based)
   */
  private async processDelayNode(
    execution: any,
    node: any,
    config: Record<string, any>,
  ) {
    let delayMs = 0;
    const now = Date.now();

    if (node.type === "WAIT" && config.waitUntil) {
      const targetTime = new Date(config.waitUntil).getTime();
      delayMs = Math.max(0, targetTime - now);
    } else {
      // Relative Delay — supports both (delayValue/delayUnit) and (duration/unit)
      const unit = String(config.delayUnit || config.unit || "minutes")
        .toLowerCase()
        .trim();
      const val = Math.max(0, Number(config.delayValue ?? config.duration ?? 1));

      if (unit === "seconds" || unit === "second") delayMs = val * 1000;
      else if (unit === "minutes" || unit === "minute") delayMs = val * 60 * 1000;
      else if (unit === "hours" || unit === "hour") delayMs = val * 60 * 60 * 1000;
      else if (unit === "days" || unit === "day") delayMs = val * 24 * 60 * 60 * 1000;
      else delayMs = val * 60 * 1000;
    }

    const resumeAt = new Date(now + delayMs);

    // Find outgoing edge
    const outgoingEdges = execution.workflowVersion.edges.filter(
      (e: any) => e.sourceNodeId === node.id || e.sourceNodeId === node.nodeId,
    );
    const nextEdge = outgoingEdges[0];
    const nextNodeId = nextEdge?.targetNodeId || "";

    // 1. Transition execution to WAITING
    await prisma.workflowExecution.update({
      where: { id: execution.id },
      data: {
        status: WorkflowExecutionStatus.WAITING,
        currentNodeId: node.nodeId,
      },
    });

    // 2. Record step as waiting with resume timestamp
    await prisma.workflowExecutionStep.create({
      data: {
        accountId: execution.accountId,
        executionId: execution.id,
        nodeId: node.nodeId,
        nodeType: node.type,
        subType: node.subType,
        status: WorkflowStepStatus.SUCCESS,
        input: config,
        output: {
          delayMs,
          resumeAt: resumeAt.toISOString(),
          nextNodeId,
        },
        completedAt: new Date(),
      },
    });

    // 3. Schedule BullMQ delayed resume job
    if (nextNodeId) {
      await this.automationQueue.add(
        AutomationJobActions.RESUME_DELAYED_STEP,
        {
          executionId: execution.id,
          accountId: execution.accountId,
          nodeId: node.nodeId,
          nextNodeId,
        } as ResumeDelayedStepJobPayload,
        {
          delay: delayMs,
          removeOnComplete: true,
        },
      );
    } else {
      // End of workflow reached after delay
      await prisma.workflowExecution.update({
        where: { id: execution.id },
        data: {
          status: WorkflowExecutionStatus.COMPLETED,
          completedAt: resumeAt,
        },
      });
    }
  }

  /**
   * Resume after delay expires
   */
  private async handleResumeDelayedStep(payload: ResumeDelayedStepJobPayload) {
    const { executionId, accountId, nextNodeId } = payload;

    const execution = await prisma.workflowExecution.findFirst({
      where: { id: executionId, accountId },
      include: { workflow: true },
    });

    if (!execution) return { status: "not_found" };

    // If cancelled or archived, abort
    if (
      execution.status === WorkflowExecutionStatus.CANCELLED ||
      execution.workflow.status === "ARCHIVED"
    ) {
      return { status: "cancelled_or_archived" };
    }

    // Transition back to RUNNING
    await prisma.workflowExecution.update({
      where: { id: execution.id },
      data: { status: WorkflowExecutionStatus.RUNNING },
    });

    // Execute next node
    await this.automationQueue.add(
      AutomationJobActions.EXECUTE_STEP,
      {
        executionId: execution.id,
        accountId,
        nodeId: nextNodeId,
      } as ExecuteStepJobPayload,
      { removeOnComplete: true },
    );

    return { status: "resumed", nextNodeId };
  }

  /**
   * Advance to outgoing connected nodes
   */
  private async advanceToNextNodes(
    execution: any,
    currentNode: any,
    handle: string,
  ) {
    const normalizedHandle = handle.toLowerCase();
    const matchingHandles =
      normalizedHandle === "true" || normalizedHandle === "yes"
        ? new Set(["true", "yes"])
        : normalizedHandle === "false" || normalizedHandle === "no"
          ? new Set(["false", "no"])
          : new Set([normalizedHandle]);

    const edges = execution.workflowVersion.edges.filter((e: any) => {
      const isSourceMatch =
        e.sourceNodeId === currentNode.id ||
        e.sourceNodeId === currentNode.nodeId;
      if (!isSourceMatch) return false;
      if (!e.sourceHandle || normalizedHandle === "default") return true;
      return matchingHandles.has(String(e.sourceHandle).toLowerCase());
    });

    if (edges.length === 0) {
      // No further steps -> mark execution COMPLETED
      await prisma.workflowExecution.update({
        where: { id: execution.id },
        data: {
          status: WorkflowExecutionStatus.COMPLETED,
          completedAt: new Date(),
        },
      });
      return;
    }

    for (const edge of edges) {
      await this.automationQueue.add(
        AutomationJobActions.EXECUTE_STEP,
        {
          executionId: execution.id,
          accountId: execution.accountId,
          nodeId: edge.targetNodeId,
        } as ExecuteStepJobPayload,
        { removeOnComplete: true },
      );
    }
  }

  private async markExecutionFailed(executionId: string, error: string) {
    await prisma.workflowExecution.update({
      where: { id: executionId },
      data: {
        status: WorkflowExecutionStatus.FAILED,
        error,
        completedAt: new Date(),
      },
    });
  }

  private async recordStepError(
    execution: any,
    node: any,
    config: Record<string, any>,
    error: string,
  ) {
    await prisma.workflowExecutionStep.create({
      data: {
        accountId: execution.accountId,
        executionId: execution.id,
        nodeId: node.nodeId,
        nodeType: node.type,
        subType: node.subType,
        status: WorkflowStepStatus.FAILED,
        input: config,
        error,
        completedAt: new Date(),
      },
    });
  }
}
