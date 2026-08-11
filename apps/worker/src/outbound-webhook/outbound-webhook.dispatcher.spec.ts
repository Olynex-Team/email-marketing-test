import { Test, TestingModule } from "@nestjs/testing";
import { getQueueToken } from "@nestjs/bullmq";
import { OutboundWebhookDispatcherService } from "./outbound-webhook.dispatcher";
import { OUTBOUND_WEBHOOK_QUEUE_NAME } from "@repo/queue";
import { prisma } from "@repo/database";

jest.mock("@repo/database", () => ({
  prisma: {
    webhookEndpoint: {
      findMany: jest.fn(),
    },
  },
}));

describe("OutboundWebhookDispatcherService", () => {
  let service: OutboundWebhookDispatcherService;
  let mockQueue: any;

  beforeEach(async () => {
    mockQueue = {
      add: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OutboundWebhookDispatcherService,
        {
          provide: getQueueToken(OUTBOUND_WEBHOOK_QUEUE_NAME),
          useValue: mockQueue,
        },
      ],
    }).compile();

    service = module.get<OutboundWebhookDispatcherService>(
      OutboundWebhookDispatcherService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should find endpoints for the correct account and event, and enqueue jobs", async () => {
    (prisma.webhookEndpoint.findMany as jest.Mock).mockResolvedValue([
      { id: "ep_1" },
      { id: "ep_2" },
    ]);

    await service.dispatch("acc_123", "test.event", "evt_999", {
      hello: "world",
    });

    expect(prisma.webhookEndpoint.findMany).toHaveBeenCalledWith({
      where: {
        accountId: "acc_123",
        enabled: true,
        events: { has: "test.event" },
      },
      select: { id: true },
    });

    expect(mockQueue.add).toHaveBeenCalledTimes(2);
    expect(mockQueue.add).toHaveBeenNthCalledWith(
      1,
      "webhook-send-outbound",
      {
        endpointId: "ep_1",
        eventId: "evt_999",
        eventType: "test.event",
        payload: { hello: "world" },
        accountId: "acc_123",
      },
      { jobId: "evt_999-ep_1" },
    );
    expect(mockQueue.add).toHaveBeenNthCalledWith(
      2,
      "webhook-send-outbound",
      {
        endpointId: "ep_2",
        eventId: "evt_999",
        eventType: "test.event",
        payload: { hello: "world" },
        accountId: "acc_123",
      },
      { jobId: "evt_999-ep_2" },
    );
  });

  it("should not enqueue jobs if no matching endpoints exist", async () => {
    (prisma.webhookEndpoint.findMany as jest.Mock).mockResolvedValue([]);

    await service.dispatch("acc_123", "test.event", "evt_999", {
      hello: "world",
    });

    expect(mockQueue.add).not.toHaveBeenCalled();
  });
});
