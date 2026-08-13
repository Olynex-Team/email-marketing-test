import { Test, TestingModule } from "@nestjs/testing";
import {
  OutboundWebhookWorker,
  WebhookDeliveryPermanentError,
} from "./outbound-webhook.worker";
import { prisma } from "@repo/database";
import { decryptCredentials } from "@repo/email";
import { safeWebhookRequest } from "@repo/utils";
import { HmacUtil } from "./utils/hmac.util";

jest.mock("@repo/database", () => ({
  prisma: {
    webhookEndpoint: { findUnique: jest.fn() },
    webhookDelivery: { create: jest.fn() },
  },
  resolveTenantId: jest.fn().mockImplementation(async (prisma, id) => id),
}));

jest.mock("@repo/email", () => ({
  decryptCredentials: jest.fn(),
}));

jest.mock("@repo/utils", () => ({
  safeWebhookRequest: jest.fn(),
}));

jest.mock("./utils/hmac.util", () => ({
  HmacUtil: {
    generateSignature: jest.fn(),
  },
}));

describe("OutboundWebhookWorker", () => {
  let worker: OutboundWebhookWorker;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [OutboundWebhookWorker],
    }).compile();

    worker = module.get<OutboundWebhookWorker>(OutboundWebhookWorker);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const mockJob = (data: any, attemptsMade = 0) =>
    ({
      name: "webhook-send-outbound",
      id: "job_123",
      attemptsMade,
      data,
    }) as any;

  const validPayload = {
    endpointId: "ep_123",
    eventId: "evt_123",
    eventType: "test",
    payload: { hello: "world" },
    accountId: "acc_123",
  };

  it("should process successfully on 200 OK", async () => {
    (prisma.webhookEndpoint.findUnique as jest.Mock).mockResolvedValue({
      id: "ep_123",
      accountId: "acc_123",
      enabled: true,
      url: "https://example.com/webhook",
      secret: "encrypted_secret",
    });

    (decryptCredentials as jest.Mock).mockReturnValue({
      secret: "plain_secret",
    });
    (HmacUtil.generateSignature as jest.Mock).mockReturnValue("t=123,v1=sig");
    (safeWebhookRequest as jest.Mock).mockResolvedValue({
      status: 200,
      headers: {},
      data: "",
    });
    (prisma.webhookDelivery.create as jest.Mock).mockResolvedValue({
      id: "del_123",
    });

    const result = await worker.process(mockJob(validPayload));

    expect(result).toEqual({ status: "success" });
    expect(safeWebhookRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "https://example.com/webhook",
        method: "POST",
        headers: expect.objectContaining({
          "Webhook-Signature": "t=123,v1=sig",
          "Webhook-Id": "evt_123",
          "Webhook-Event": "test",
        }),
        body: JSON.stringify({ hello: "world" }),
      }),
    );
    expect(prisma.webhookDelivery.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        endpointId: "ep_123",
        eventId: "evt_123",
        eventType: "test",
        responseStatus: 200,
        responseError: null,
        attempt: 1,
      }),
    });
  });

  it("should skip if endpoint is disabled", async () => {
    (prisma.webhookEndpoint.findUnique as jest.Mock).mockResolvedValue({
      id: "ep_123",
      enabled: false,
    });

    const result = await worker.process(mockJob(validPayload));
    expect(result).toEqual({ status: "skipped", reason: "disabled" });
    expect(safeWebhookRequest).not.toHaveBeenCalled();
  });

  it("should skip if endpoint is deleted", async () => {
    (prisma.webhookEndpoint.findUnique as jest.Mock).mockResolvedValue(null);

    const result = await worker.process(mockJob(validPayload));
    expect(result).toEqual({ status: "skipped", reason: "deleted" });
    expect(safeWebhookRequest).not.toHaveBeenCalled();
  });

  it("should throw permanent error on account mismatch", async () => {
    (prisma.webhookEndpoint.findUnique as jest.Mock).mockResolvedValue({
      id: "ep_123",
      accountId: "acc_OTHER",
      enabled: true,
    });

    await expect(worker.process(mockJob(validPayload))).rejects.toThrow(
      WebhookDeliveryPermanentError,
    );
    expect(safeWebhookRequest).not.toHaveBeenCalled();
  });

  it("should throw permanent error on 401", async () => {
    (prisma.webhookEndpoint.findUnique as jest.Mock).mockResolvedValue({
      id: "ep_123",
      accountId: "acc_123",
      enabled: true,
      secret: "enc",
    });
    (decryptCredentials as jest.Mock).mockReturnValue({ secret: "plain" });
    (safeWebhookRequest as jest.Mock).mockResolvedValue({ status: 401 });

    await expect(worker.process(mockJob(validPayload))).rejects.toThrow(
      WebhookDeliveryPermanentError,
    );
    expect(prisma.webhookDelivery.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ responseStatus: 401 }),
      }),
    );
  });

  it("should throw normal error on 500 to trigger BullMQ retry", async () => {
    (prisma.webhookEndpoint.findUnique as jest.Mock).mockResolvedValue({
      id: "ep_123",
      accountId: "acc_123",
      enabled: true,
      secret: "enc",
    });
    (decryptCredentials as jest.Mock).mockReturnValue({ secret: "plain" });
    (safeWebhookRequest as jest.Mock).mockResolvedValue({ status: 500 });

    await expect(worker.process(mockJob(validPayload))).rejects.toThrow(
      "Transient server error 500",
    );
    expect(prisma.webhookDelivery.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ responseStatus: 500, attempt: 1 }),
      }),
    );
  });

  it("should throw normal error on DNS failure to trigger BullMQ retry", async () => {
    (prisma.webhookEndpoint.findUnique as jest.Mock).mockResolvedValue({
      id: "ep_123",
      accountId: "acc_123",
      enabled: true,
      secret: "enc",
    });
    (decryptCredentials as jest.Mock).mockReturnValue({ secret: "plain" });
    (safeWebhookRequest as jest.Mock).mockRejectedValue(
      new Error("getaddrinfo ENOTFOUND example.com"),
    );

    await expect(worker.process(mockJob(validPayload))).rejects.toThrow(
      "getaddrinfo ENOTFOUND example.com",
    );
    expect(prisma.webhookDelivery.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          responseError: "getaddrinfo ENOTFOUND example.com",
        }),
      }),
    );
  });

  it("should throw permanent error on TLS failure", async () => {
    (prisma.webhookEndpoint.findUnique as jest.Mock).mockResolvedValue({
      id: "ep_123",
      accountId: "acc_123",
      enabled: true,
      secret: "enc",
    });
    (decryptCredentials as jest.Mock).mockReturnValue({ secret: "plain" });
    (safeWebhookRequest as jest.Mock).mockRejectedValue(
      new Error("certificate has expired TLS error"),
    );

    await expect(worker.process(mockJob(validPayload))).rejects.toThrow(
      WebhookDeliveryPermanentError,
    );
    expect(prisma.webhookDelivery.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          responseError: "certificate has expired TLS error",
        }),
      }),
    );
  });

  it('should resolve legacy tenant correctly in outbound-webhook worker', async () => {
    const { resolveTenantId } = require('@repo/database');
    (resolveTenantId as jest.Mock).mockResolvedValueOnce('work_canonical_1');
    
    const payload = {
      accountId: 'usr_legacy_1',
      endpointId: 'ep_1',
      event: { type: 'TEST' }
    };
    
    const job = mockJob(payload);
    
    (prisma.webhookEndpoint.findUnique as jest.Mock).mockResolvedValue({
      id: 'ep_1',
      accountId: 'work_canonical_1', // Canonical ID
      url: 'https://example.com',
      secret: 'mocked',
      enabled: true,
    });
    (decryptCredentials as jest.Mock).mockReturnValue({ secret: 'sec' });
    (safeWebhookRequest as jest.Mock).mockResolvedValue({ status: 200, error: null });

    await worker.process(job);

    expect(resolveTenantId).toHaveBeenCalledWith(prisma, 'usr_legacy_1');
  });

  it('should throw on unknown/ambiguous tenant resolution failure in outbound-webhook worker', async () => {
    const { resolveTenantId } = require('@repo/database');
    (resolveTenantId as jest.Mock).mockRejectedValueOnce(new Error('Ambiguous legacy resolution.'));
    
    const payload = {
      accountId: 'usr_legacy_ambiguous',
      endpointId: 'ep_1',
      event: { type: 'TEST' }
    };
    (prisma.webhookEndpoint.findUnique as jest.Mock).mockResolvedValue({
      id: 'ep_1',
      accountId: 'work_canonical_1', // Canonical ID
      url: 'https://example.com',
      secret: 'mocked',
      enabled: true,
    });
    
    const job = mockJob(payload);

    await expect(worker.process(job)).rejects.toThrow('Account resolution failed');
  });
});
