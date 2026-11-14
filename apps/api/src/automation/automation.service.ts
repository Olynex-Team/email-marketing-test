import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { prisma, WorkflowStatus } from '@repo/database';
import {
  CreateWorkflowDto,
  UpdateWorkflowDto,
  SaveWorkflowGraphDto,
  EnrollContactDto,
  QueryWorkflowsDto,
  QueryWorkflowExecutionsDto,
  WorkflowSummaryItem,
  WorkflowListResponse,
  WorkflowDetailResponse,
  WorkflowExecutionSummaryItem,
  WorkflowExecutionsListResponse,
  WorkflowExecutionDetailResponse,
  WorkflowStatsResponse,
} from './dto/automation.dto';
import { TriggerResolver } from './engine/trigger-resolver';

@Injectable()
export class AutomationService {
  private readonly logger = new Logger(AutomationService.name);

  constructor(private readonly triggerResolver: TriggerResolver) {}

  /**
   * Create a new workflow in DRAFT status
   */
  async createWorkflow(accountId: string, dto: CreateWorkflowDto) {
    const existing = await prisma.workflow.findFirst({
      where: { accountId, name: dto.name, deletedAt: null },
    });
    if (existing) {
      throw new BadRequestException(
        `Workflow with name "${dto.name}" already exists.`,
      );
    }

    const workflow = await prisma.workflow.create({
      data: {
        accountId,
        name: dto.name,
        description: dto.description,
        status: WorkflowStatus.DRAFT,
        currentVersion: 1,
        versions: {
          create: {
            version: 1,
            status: WorkflowStatus.DRAFT,
            nodes: {
              create: {
                nodeId: 'trigger_1',
                type: 'TRIGGER',
                subType: 'CONTACT_ADDED',
                name: 'Contact Added',
                config: {},
                positionX: 250,
                positionY: 50,
              },
            },
          },
        },
      },
      include: {
        versions: {
          include: {
            nodes: true,
            edges: true,
          },
        },
      },
    });

    return workflow;
  }

  /**
   * List workflows with search, filters, pagination, and stats
   */
  async findWorkflows(
    accountId: string,
    query: QueryWorkflowsDto,
  ): Promise<WorkflowListResponse> {
    const { page, limit, search, status, sortBy, sortOrder } = query;
    const skip = (page - 1) * limit;

    const whereClause: any = {
      accountId,
      deletedAt: null,
    };

    if (status) {
      whereClause.status = status;
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, workflows] = await Promise.all([
      prisma.workflow.count({ where: whereClause }),
      prisma.workflow.findMany({
        where: whereClause,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
        include: {
          executions: {
            select: {
              status: true,
            },
          },
        },
      }),
    ]);

    const items: WorkflowSummaryItem[] = workflows.map((wf) => {
      const totalEnrolled = wf.executions.length;
      const activeExecutions = wf.executions.filter(
        (e) =>
          e.status === 'RUNNING' ||
          e.status === 'WAITING' ||
          e.status === 'PENDING',
      ).length;
      const completedExecutions = wf.executions.filter(
        (e) => e.status === 'COMPLETED',
      ).length;
      const failedExecutions = wf.executions.filter(
        (e) => e.status === 'FAILED',
      ).length;

      return {
        id: wf.id,
        name: wf.name,
        description: wf.description,
        status: wf.status as any,
        currentVersion: wf.currentVersion,
        publishedAt: wf.publishedAt ? wf.publishedAt.toISOString() : null,
        createdAt: wf.createdAt.toISOString(),
        updatedAt: wf.updatedAt.toISOString(),
        stats: {
          totalEnrolled,
          activeExecutions,
          completedExecutions,
          failedExecutions,
        },
      };
    });

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Get workflow detail by ID including latest version graph and stats
   */
  async findOneWorkflow(
    accountId: string,
    id: string,
  ): Promise<WorkflowDetailResponse> {
    const workflow = await prisma.workflow.findFirst({
      where: { id, accountId, deletedAt: null },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 1,
          include: {
            nodes: true,
            edges: true,
          },
        },
        executions: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow ${id} not found.`);
    }

    const latestVersion = workflow.versions[0];
    const totalEnrolled = workflow.executions.length;
    const activeExecutions = workflow.executions.filter(
      (e) =>
        e.status === 'RUNNING' ||
        e.status === 'WAITING' ||
        e.status === 'PENDING',
    ).length;
    const completedExecutions = workflow.executions.filter(
      (e) => e.status === 'COMPLETED',
    ).length;
    const failedExecutions = workflow.executions.filter(
      (e) => e.status === 'FAILED',
    ).length;

    return {
      id: workflow.id,
      name: workflow.name,
      description: workflow.description,
      status: workflow.status as any,
      currentVersion: workflow.currentVersion,
      publishedAt: workflow.publishedAt
        ? workflow.publishedAt.toISOString()
        : null,
      createdAt: workflow.createdAt.toISOString(),
      updatedAt: workflow.updatedAt.toISOString(),
      version: {
        id: latestVersion?.id || '',
        version: latestVersion?.version || 1,
        status: (latestVersion?.status as any) || WorkflowStatus.DRAFT,
        publishedAt: latestVersion?.publishedAt
          ? latestVersion.publishedAt.toISOString()
          : null,
        nodes: (latestVersion?.nodes || []).map((n) => ({
          nodeId: n.nodeId,
          type: n.type as any,
          subType: n.subType,
          name: n.name,
          config: (n.config as any) || {},
          positionX: n.positionX,
          positionY: n.positionY,
        })),
        edges: (latestVersion?.edges || []).map((e) => ({
          edgeId: e.edgeId,
          sourceNodeId: e.sourceNodeId,
          targetNodeId: e.targetNodeId,
          sourceHandle: e.sourceHandle,
        })),
      },
      stats: {
        totalEnrolled,
        activeExecutions,
        completedExecutions,
        failedExecutions,
      },
    };
  }

  /**
   * Update workflow name and description
   */
  async updateWorkflow(accountId: string, id: string, dto: UpdateWorkflowDto) {
    const workflow = await prisma.workflow.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow ${id} not found.`);
    }

    return prisma.workflow.update({
      where: { id: workflow.id },
      data: {
        name: dto.name ?? workflow.name,
        description:
          dto.description !== undefined
            ? dto.description
            : workflow.description,
        status: dto.status ?? workflow.status,
      },
    });
  }

  /**
   * Save draft graph (nodes & edges)
   */
  async saveDraftGraph(
    accountId: string,
    id: string,
    dto: SaveWorkflowGraphDto,
  ) {
    const workflow = await prisma.workflow.findFirst({
      where: { id, accountId, deletedAt: null },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 1,
        },
      },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow ${id} not found.`);
    }

    // Graph Validation: Must contain at least one TRIGGER node
    const triggerNodes = dto.nodes.filter((n) => n.type === 'TRIGGER');
    if (triggerNodes.length === 0) {
      throw new BadRequestException(
        'Workflow graph must contain at least one Trigger node.',
      );
    }

    let targetVersion = workflow.versions[0];

    // If no version exists or the latest version was already published / active, create a new draft version
    if (!targetVersion || targetVersion.status !== 'DRAFT') {
      const nextVerNum = (targetVersion?.version || 0) + 1;
      targetVersion = await prisma.workflowVersion.create({
        data: {
          workflowId: workflow.id,
          version: nextVerNum,
          status: WorkflowStatus.DRAFT,
        },
      });
      await prisma.workflow.update({
        where: { id: workflow.id },
        data: { currentVersion: nextVerNum },
      });
    }

    const versionId = targetVersion.id;

    // Replace nodes and edges in target draft version
    await prisma.$transaction(async (tx) => {
      await tx.workflowEdge.deleteMany({
        where: { workflowVersionId: versionId },
      });
      await tx.workflowNode.deleteMany({
        where: { workflowVersionId: versionId },
      });

      // Create nodes
      const createdNodes = await Promise.all(
        dto.nodes.map((n) =>
          tx.workflowNode.create({
            data: {
              workflowVersionId: versionId,
              nodeId: n.nodeId,
              type: n.type,
              subType: n.subType,
              name: n.name,
              config: n.config as any,
              positionX: n.positionX,
              positionY: n.positionY,
            },
          }),
        ),
      );

      const nodeMap = new Map(createdNodes.map((n) => [n.nodeId, n.id]));

      // Create edges
      for (const e of dto.edges) {
        const srcId = nodeMap.get(e.sourceNodeId) || e.sourceNodeId;
        const tgtId = nodeMap.get(e.targetNodeId) || e.targetNodeId;

        // Verify valid connection
        if (srcId && tgtId) {
          await tx.workflowEdge.create({
            data: {
              workflowVersionId: versionId,
              edgeId: e.edgeId,
              sourceNodeId: srcId,
              targetNodeId: tgtId,
              sourceHandle: e.sourceHandle,
            },
          });
        }
      }

      // Save snapshot in definition JSON
      await tx.workflowVersion.update({
        where: { id: versionId },
        data: {
          definition: {
            nodes: dto.nodes,
            edges: dto.edges,
          } as any,
        },
      });
    });

    return this.findOneWorkflow(accountId, id);
  }

  /**
   * Publish workflow version and activate it
   */
  async publishWorkflow(accountId: string, id: string) {
    const workflow = await prisma.workflow.findFirst({
      where: { id, accountId, deletedAt: null },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 1,
          include: {
            nodes: true,
            edges: true,
          },
        },
      },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow ${id} not found.`);
    }

    const latestVersion = workflow.versions[0];
    if (!latestVersion || latestVersion.nodes.length === 0) {
      throw new BadRequestException('Cannot publish an empty workflow.');
    }

    const triggerNode = latestVersion.nodes.find((n) => n.type === 'TRIGGER');
    if (!triggerNode) {
      throw new BadRequestException(
        'Workflow must have a valid Trigger node before publishing.',
      );
    }

    const now = new Date();

    // Mark previous active versions as ARCHIVED / historical
    await prisma.workflowVersion.updateMany({
      where: {
        workflowId: workflow.id,
        status: 'ACTIVE',
      },
      data: { status: 'ARCHIVED' },
    });

    // Mark current version ACTIVE and save full snapshot in definition
    await prisma.workflowVersion.update({
      where: { id: latestVersion.id },
      data: {
        status: 'ACTIVE',
        publishedAt: now,
        definition: {
          nodes: latestVersion.nodes,
          edges: latestVersion.edges,
        } as any,
      },
    });

    // Update workflow status to ACTIVE
    await prisma.workflow.update({
      where: { id: workflow.id },
      data: {
        status: 'ACTIVE',
        publishedAt: now,
      },
    });

    return this.findOneWorkflow(accountId, id);
  }

  /**
   * Pause workflow (Refinement 5: blocks new enrollments, running executions continue)
   */
  async pauseWorkflow(accountId: string, id: string) {
    const workflow = await prisma.workflow.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow ${id} not found.`);
    }

    return prisma.workflow.update({
      where: { id: workflow.id },
      data: { status: 'PAUSED' },
    });
  }

  /**
   * Resume workflow back to ACTIVE
   */
  async resumeWorkflow(accountId: string, id: string) {
    const workflow = await prisma.workflow.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow ${id} not found.`);
    }

    return prisma.workflow.update({
      where: { id: workflow.id },
      data: { status: 'ACTIVE' },
    });
  }

  /**
   * Soft-delete workflow
   */
  async deleteWorkflow(accountId: string, id: string) {
    const workflow = await prisma.workflow.findFirst({
      where: { id, accountId, deletedAt: null },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow ${id} not found.`);
    }

    return prisma.workflow.update({
      where: { id: workflow.id },
      data: { deletedAt: new Date(), status: 'ARCHIVED' },
    });
  }

  /**
   * Duplicate workflow
   */
  async duplicateWorkflow(accountId: string, id: string) {
    const source = await prisma.workflow.findFirst({
      where: { id, accountId, deletedAt: null },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 1,
          include: {
            nodes: true,
            edges: true,
          },
        },
      },
    });

    if (!source) {
      throw new NotFoundException(`Workflow ${id} not found.`);
    }

    const latestVersion = source.versions[0];
    const newName = `${source.name} (Copy ${Date.now().toString().slice(-4)})`;

    const duplicated = await prisma.$transaction(async (tx) => {
      const wf = await tx.workflow.create({
        data: {
          accountId,
          name: newName,
          description: source.description,
          status: 'DRAFT',
          currentVersion: 1,
        },
      });

      const ver = await tx.workflowVersion.create({
        data: {
          workflowId: wf.id,
          version: 1,
          status: 'DRAFT',
          definition: latestVersion?.definition
            ? (latestVersion.definition as any)
            : undefined,
        },
      });

      const nodeIdMap = new Map<string, string>();
      for (const n of latestVersion?.nodes || []) {
        const createdNode = await tx.workflowNode.create({
          data: {
            workflowVersionId: ver.id,
            nodeId: n.nodeId,
            type: n.type,
            subType: n.subType,
            name: n.name,
            config: n.config as any,
            positionX: n.positionX,
            positionY: n.positionY,
          },
        });
        nodeIdMap.set(n.id, createdNode.id);
        nodeIdMap.set(n.nodeId, createdNode.id);
      }

      for (const e of latestVersion?.edges || []) {
        const mappedSrc = nodeIdMap.get(e.sourceNodeId);
        const mappedTgt = nodeIdMap.get(e.targetNodeId);
        if (mappedSrc && mappedTgt) {
          await tx.workflowEdge.create({
            data: {
              workflowVersionId: ver.id,
              edgeId: e.edgeId,
              sourceNodeId: mappedSrc,
              targetNodeId: mappedTgt,
              sourceHandle: e.sourceHandle,
            },
          });
        }
      }

      return tx.workflow.findUnique({
        where: { id: wf.id },
        include: {
          versions: {
            include: {
              nodes: true,
              edges: true,
            },
          },
        },
      });
    });

    return duplicated;
  }

  /**
   * Enroll a contact manually
   */
  async enrollContact(accountId: string, id: string, dto: EnrollContactDto) {
    const contact = await prisma.contact.findFirst({
      where: { id: dto.contactId, accountId, deletedAt: null },
    });

    if (!contact) {
      throw new NotFoundException(`Contact ${dto.contactId} not found.`);
    }

    const success = await this.triggerResolver.handleManualEnrollment({
      accountId,
      workflowId: id,
      contactId: contact.id,
      metadata: dto.metadata,
    });

    if (!success) {
      throw new BadRequestException(
        'Failed to enroll contact. Verify workflow is active.',
      );
    }

    return { status: 'enrolled', contactId: contact.id, workflowId: id };
  }

  /**
   * List workflow executions
   */
  async listExecutions(
    accountId: string,
    workflowId: string,
    query: QueryWorkflowExecutionsDto,
  ): Promise<WorkflowExecutionsListResponse> {
    const { page, limit, status, search, contactId } = query;
    const skip = (page - 1) * limit;

    const whereClause: any = {
      accountId,
      workflowId,
    };

    if (status) whereClause.status = status;
    if (contactId) whereClause.contactId = contactId;
    if (search) {
      whereClause.contact = {
        OR: [
          { email: { contains: search, mode: 'insensitive' } },
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
        ],
      };
    }

    const [total, executions] = await Promise.all([
      prisma.workflowExecution.count({ where: whereClause }),
      prisma.workflowExecution.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          contact: true,
          steps: {
            select: { id: true },
          },
        },
      }),
    ]);

    const items: WorkflowExecutionSummaryItem[] = executions.map((exec) => {
      const contactName =
        [exec.contact.firstName, exec.contact.lastName]
          .filter(Boolean)
          .join(' ') || null;

      return {
        id: exec.id,
        workflowId: exec.workflowId,
        workflowVersionId: exec.workflowVersionId,
        contactId: exec.contactId,
        contactEmail: exec.contact.email,
        contactName,
        status: exec.status as any,
        currentNodeId: exec.currentNodeId,
        error: exec.error,
        startedAt: exec.startedAt ? exec.startedAt.toISOString() : null,
        completedAt: exec.completedAt ? exec.completedAt.toISOString() : null,
        createdAt: exec.createdAt.toISOString(),
        stepsCount: exec.steps.length,
      };
    });

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Get single execution detail and step audit timeline
   */
  async getExecutionDetail(
    accountId: string,
    workflowId: string,
    executionId: string,
  ): Promise<WorkflowExecutionDetailResponse> {
    const execution = await prisma.workflowExecution.findFirst({
      where: { id: executionId, workflowId, accountId },
      include: {
        workflow: true,
        workflowVersion: true,
        contact: true,
        steps: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!execution) {
      throw new NotFoundException(`Execution ${executionId} not found.`);
    }

    const contactName =
      [execution.contact.firstName, execution.contact.lastName]
        .filter(Boolean)
        .join(' ') || null;

    return {
      execution: {
        id: execution.id,
        workflowId: execution.workflowId,
        workflowName: execution.workflow.name,
        workflowVersion: execution.workflowVersion.version,
        contactId: execution.contactId,
        contactEmail: execution.contact.email,
        contactName,
        status: execution.status as any,
        currentNodeId: execution.currentNodeId,
        error: execution.error,
        startedAt: execution.startedAt
          ? execution.startedAt.toISOString()
          : null,
        completedAt: execution.completedAt
          ? execution.completedAt.toISOString()
          : null,
        createdAt: execution.createdAt.toISOString(),
      },
      steps: execution.steps.map((s) => ({
        id: s.id,
        nodeId: s.nodeId,
        nodeType: s.nodeType as any,
        subType: s.subType,
        status: s.status as any,
        input: s.input as any,
        output: s.output as any,
        error: s.error,
        startedAt: s.startedAt.toISOString(),
        completedAt: s.completedAt ? s.completedAt.toISOString() : null,
      })),
    };
  }

  /**
   * Get workflow aggregate stats and node drop-off rates
   */
  async getWorkflowStats(
    accountId: string,
    workflowId: string,
  ): Promise<WorkflowStatsResponse> {
    const workflow = await prisma.workflow.findFirst({
      where: { id: workflowId, accountId, deletedAt: null },
      include: {
        versions: {
          where: { status: 'ACTIVE' },
          orderBy: { version: 'desc' },
          take: 1,
          include: { nodes: true },
        },
        executions: {
          include: {
            steps: true,
          },
        },
      },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow ${workflowId} not found.`);
    }

    const totalEnrolled = workflow.executions.length;
    const activeExecutions = workflow.executions.filter(
      (e) =>
        e.status === 'RUNNING' ||
        e.status === 'WAITING' ||
        e.status === 'PENDING',
    ).length;
    const completedExecutions = workflow.executions.filter(
      (e) => e.status === 'COMPLETED',
    ).length;
    const failedExecutions = workflow.executions.filter(
      (e) => e.status === 'FAILED',
    ).length;
    const completionRate =
      totalEnrolled > 0 ? (completedExecutions / totalEnrolled) * 100 : 0;

    const activeVersion = workflow.versions[0];
    const nodes = activeVersion?.nodes || [];

    const nodeDropoffs = nodes.map((node) => {
      let enteredCount = 0;
      let completedCount = 0;
      let failedCount = 0;

      for (const exec of workflow.executions) {
        const step = exec.steps.find(
          (s) => s.nodeId === node.nodeId || s.nodeId === node.id,
        );
        if (step) {
          enteredCount++;
          if (step.status === 'SUCCESS') completedCount++;
          if (step.status === 'FAILED') failedCount++;
        }
      }

      return {
        nodeId: node.nodeId,
        nodeName: node.name,
        nodeType: node.type as any,
        enteredCount,
        completedCount,
        failedCount,
      };
    });

    return {
      workflowId,
      totalEnrolled,
      activeExecutions,
      completedExecutions,
      failedExecutions,
      completionRate: Math.round(completionRate * 10) / 10,
      nodeDropoffs,
    };
  }
}
