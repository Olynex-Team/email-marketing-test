import { Test, TestingModule } from '@nestjs/testing';
import { AutomationService } from './automation.service';
import { TriggerResolver } from './engine/trigger-resolver';
import { ContactTriggerListener } from './engine/listeners/contact-trigger.listener';
import { CampaignTriggerListener } from './engine/listeners/campaign-trigger.listener';
import { TrackingTriggerListener } from './engine/listeners/tracking-trigger.listener';
import { ManualTriggerListener } from './engine/listeners/manual-trigger.listener';
import { prisma, WorkflowStatus } from '@repo/database';
import { BadRequestException, NotFoundException } from '@nestjs/common';

jest.mock('@repo/database', () => ({
  prisma: {
    workflow: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    workflowVersion: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    workflowNode: {
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    workflowEdge: {
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    contact: {
      findFirst: jest.fn(),
    },
    workflowExecution: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(prisma)),
  },
  WorkflowStatus: {
    DRAFT: 'DRAFT',
    ACTIVE: 'ACTIVE',
    PAUSED: 'PAUSED',
    ARCHIVED: 'ARCHIVED',
  },
  WorkflowExecutionStatus: {
    PENDING: 'PENDING',
    RUNNING: 'RUNNING',
    WAITING: 'WAITING',
    COMPLETED: 'COMPLETED',
    FAILED: 'FAILED',
    CANCELLED: 'CANCELLED',
  },
  WorkflowStepStatus: {
    PENDING: 'PENDING',
    RUNNING: 'RUNNING',
    SUCCESS: 'SUCCESS',
    FAILED: 'FAILED',
    SKIPPED: 'SKIPPED',
  },
}));

describe('AutomationService', () => {
  let service: AutomationService;
  let triggerResolver: TriggerResolver;
  let contactListener: ContactTriggerListener;

  const mockAccountId = 'acc_test_123';
  const mockWorkflowId = 'wf_test_123';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AutomationService,
        {
          provide: TriggerResolver,
          useValue: {
            handleContactEvent: jest.fn(),
            handleCampaignEvent: jest.fn(),
            handleTrackingEvent: jest.fn(),
            handleManualEnrollment: jest.fn().mockResolvedValue(true),
          },
        },
        ContactTriggerListener,
        CampaignTriggerListener,
        TrackingTriggerListener,
        ManualTriggerListener,
      ],
    }).compile();

    service = module.get<AutomationService>(AutomationService);
    triggerResolver = module.get<TriggerResolver>(TriggerResolver);
    contactListener = module.get<ContactTriggerListener>(
      ContactTriggerListener,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createWorkflow', () => {
    it('should create a workflow in DRAFT status with initial trigger node', async () => {
      jest.spyOn(prisma.workflow, 'findFirst').mockResolvedValue(null);
      const mockCreated = {
        id: mockWorkflowId,
        accountId: mockAccountId,
        name: 'Welcome Series',
        description: 'Onboarding flow',
        status: WorkflowStatus.DRAFT,
        currentVersion: 1,
        versions: [
          {
            id: 'ver_1',
            version: 1,
            status: WorkflowStatus.DRAFT,
            nodes: [
              {
                id: 'node_1',
                nodeId: 'trigger_1',
                type: 'TRIGGER',
                subType: 'CONTACT_ADDED',
                name: 'Contact Added',
                config: {},
              },
            ],
            edges: [],
          },
        ],
      };
      jest
        .spyOn(prisma.workflow, 'create')
        .mockResolvedValue(mockCreated as any);

      const result = await service.createWorkflow(mockAccountId, {
        name: 'Welcome Series',
        description: 'Onboarding flow',
      });

      expect(result.id).toEqual(mockWorkflowId);
      expect(result.status).toEqual(WorkflowStatus.DRAFT);
      expect(prisma.workflow.create).toHaveBeenCalled();
    });

    it('should reject creating duplicate workflow name in same account', async () => {
      jest
        .spyOn(prisma.workflow, 'findFirst')
        .mockResolvedValue({ id: 'existing' } as any);

      await expect(
        service.createWorkflow(mockAccountId, { name: 'Existing Workflow' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('saveDraftGraph & validation', () => {
    it('should throw BadRequestException if graph does not contain a TRIGGER node', async () => {
      jest.spyOn(prisma.workflow, 'findFirst').mockResolvedValue({
        id: mockWorkflowId,
        accountId: mockAccountId,
        currentVersion: 1,
        versions: [{ id: 'ver_1', status: WorkflowStatus.DRAFT }],
      } as any);

      await expect(
        service.saveDraftGraph(mockAccountId, mockWorkflowId, {
          nodes: [
            {
              nodeId: 'action_1',
              type: 'ACTION',
              subType: 'ADD_TAG',
              name: 'Add Tag',
              config: { tagId: 'tag_1' },
              positionX: 0,
              positionY: 0,
            },
          ],
          edges: [],
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('publishWorkflow', () => {
    it('should activate workflow version and set workflow status to ACTIVE', async () => {
      jest.spyOn(prisma.workflow, 'findFirst').mockResolvedValue({
        id: mockWorkflowId,
        accountId: mockAccountId,
        currentVersion: 1,
        versions: [
          {
            id: 'ver_1',
            status: WorkflowStatus.DRAFT,
            nodes: [
              {
                id: 'node_1',
                nodeId: 'trigger_1',
                type: 'TRIGGER',
                subType: 'CONTACT_ADDED',
                name: 'Contact Added',
                config: {},
                positionX: 0,
                positionY: 0,
              },
            ],
            edges: [],
          },
        ],
      } as any);

      jest
        .spyOn(prisma.workflowVersion, 'updateMany')
        .mockResolvedValue({ count: 0 });
      jest.spyOn(prisma.workflowVersion, 'update').mockResolvedValue({} as any);
      jest.spyOn(prisma.workflow, 'update').mockResolvedValue({} as any);
      jest.spyOn(service, 'findOneWorkflow').mockResolvedValue({
        id: mockWorkflowId,
        name: 'Welcome',
        description: null,
        status: 'ACTIVE',
        currentVersion: 1,
        publishedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: {
          id: 'ver_1',
          version: 1,
          status: 'ACTIVE',
          publishedAt: new Date().toISOString(),
          nodes: [],
          edges: [],
        },
        stats: {
          totalEnrolled: 0,
          activeExecutions: 0,
          completedExecutions: 0,
          failedExecutions: 0,
        },
      });

      const published = await service.publishWorkflow(
        mockAccountId,
        mockWorkflowId,
      );
      expect(published.status).toEqual('ACTIVE');
      expect(prisma.workflowVersion.update).toHaveBeenCalled();
    });
  });

  describe('pause & resume workflow', () => {
    it('should pause workflow', async () => {
      jest.spyOn(prisma.workflow, 'findFirst').mockResolvedValue({
        id: mockWorkflowId,
        accountId: mockAccountId,
      } as any);
      jest
        .spyOn(prisma.workflow, 'update')
        .mockResolvedValue({ id: mockWorkflowId, status: 'PAUSED' } as any);

      const paused = await service.pauseWorkflow(mockAccountId, mockWorkflowId);
      expect(paused.status).toEqual('PAUSED');
    });

    it('should resume workflow', async () => {
      jest.spyOn(prisma.workflow, 'findFirst').mockResolvedValue({
        id: mockWorkflowId,
        accountId: mockAccountId,
      } as any);
      jest
        .spyOn(prisma.workflow, 'update')
        .mockResolvedValue({ id: mockWorkflowId, status: 'ACTIVE' } as any);

      const resumed = await service.resumeWorkflow(
        mockAccountId,
        mockWorkflowId,
      );
      expect(resumed.status).toEqual('ACTIVE');
    });
  });

  describe('ContactTriggerListener', () => {
    it('should match TAG_ADDED when tagId matches config', () => {
      const match = contactListener.matches(
        { tagId: 'tag_lead' },
        'TAG_ADDED',
        {
          accountId: mockAccountId,
          contactId: 'cnt_1',
          type: 'TAG_ADDED',
          tagId: 'tag_lead',
        },
      );
      expect(match).toBe(true);
    });

    it('should not match TAG_ADDED when tagId does not match config', () => {
      const match = contactListener.matches(
        { tagId: 'tag_customer' },
        'TAG_ADDED',
        {
          accountId: mockAccountId,
          contactId: 'cnt_1',
          type: 'TAG_ADDED',
          tagId: 'tag_lead',
        },
      );
      expect(match).toBe(false);
    });
  });
});
