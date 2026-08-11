import { Test, TestingModule } from '@nestjs/testing';
import { OutboundWebhooksService } from './outbound-webhooks.service';
import { prisma } from '@repo/database';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { OutboundWebhookDispatcherService } from './outbound-webhook.dispatcher';
import * as crypto from 'crypto';

jest.mock('@repo/email', () => ({
  encryptCredentials: jest
    .fn()
    .mockImplementation((val) => JSON.stringify(val) + '_encrypted'),
}));

describe('OutboundWebhooksService', () => {
  let service: OutboundWebhooksService;

  beforeEach(async () => {
    const mockDispatcher = {
      dispatchToEndpoint: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OutboundWebhooksService,
        {
          provide: OutboundWebhookDispatcherService,
          useValue: mockDispatcher,
        },
      ],
    }).compile();

    service = module.get<OutboundWebhooksService>(OutboundWebhooksService);
    jest.clearAllMocks();
  });

  describe('Secret Lifecycle', () => {
    it('should generate secure secret and encrypt it during creation', async () => {
      const mockCreated = {
        id: 'wh_1',
        accountId: 'acc_1',
        name: 'Test Webhook',
        url: 'https://example.com',
        events: ['transactional.email.sent'],
        enabled: true,
        secret: '{"secret":"whsec_live_mocked"}_encrypted',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest
        .spyOn(prisma.webhookEndpoint, 'create')
        .mockResolvedValue(mockCreated as any);

      const result = await service.createWebhook('acc_1', {
        name: 'Test Webhook',
        url: 'https://example.com',
        events: ['transactional.email.sent' as any],
        enabled: true,
      });

      expect(prisma.webhookEndpoint.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            accountId: 'acc_1',
            secret: expect.stringContaining('_encrypted'),
          }),
        }),
      );

      expect(result.secret).toBeDefined();
      expect(result.secret.startsWith('whsec_live_')).toBe(true);
      expect(result.secret).not.toContain('_encrypted');
    });

    it('should generate new secret and update during regenerateSecret', async () => {
      const mockExisting = { id: 'wh_1', accountId: 'acc_1' };
      const mockUpdated = {
        id: 'wh_1',
        accountId: 'acc_1',
        name: 'Test Webhook',
        url: 'https://example.com',
        events: ['transactional.email.sent'],
        enabled: true,
        secret: '{"secret":"whsec_live_new_mock"}_encrypted',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest
        .spyOn(prisma.webhookEndpoint, 'findFirst')
        .mockResolvedValue(mockExisting as any);
      jest
        .spyOn(prisma.webhookEndpoint, 'update')
        .mockResolvedValue(mockUpdated as any);

      const result = await service.regenerateSecret('acc_1', 'wh_1');

      expect(prisma.webhookEndpoint.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'wh_1' },
          data: expect.objectContaining({
            secret: expect.stringContaining('_encrypted'),
          }),
        }),
      );

      expect(result.secret).toBeDefined();
      expect(result.secret.startsWith('whsec_live_')).toBe(true);
    });
  });

  describe('Account Isolation', () => {
    it('listWebhooks should enforce accountId', async () => {
      jest.spyOn(prisma.webhookEndpoint, 'findMany').mockResolvedValue([]);

      await service.listWebhooks('acc_1');

      expect(prisma.webhookEndpoint.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { accountId: 'acc_1' },
          select: expect.not.objectContaining({ secret: true }),
        }),
      );
    });

    it('getWebhookById should enforce accountId and throw NotFoundException on miss', async () => {
      jest.spyOn(prisma.webhookEndpoint, 'findFirst').mockResolvedValue(null);

      await expect(service.getWebhookById('acc_1', 'wh_1')).rejects.toThrow(
        NotFoundException,
      );

      expect(prisma.webhookEndpoint.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'wh_1', accountId: 'acc_1' },
        }),
      );
    });

    it('updateWebhook should enforce accountId and throw NotFoundException on miss', async () => {
      jest.spyOn(prisma.webhookEndpoint, 'findFirst').mockResolvedValue(null);

      await expect(service.updateWebhook('acc_1', 'wh_1', {})).rejects.toThrow(
        NotFoundException,
      );

      expect(prisma.webhookEndpoint.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'wh_1', accountId: 'acc_1' },
        }),
      );
    });

    it('deleteWebhook should enforce accountId and throw NotFoundException on miss', async () => {
      jest.spyOn(prisma.webhookEndpoint, 'findFirst').mockResolvedValue(null);

      await expect(service.deleteWebhook('acc_1', 'wh_1')).rejects.toThrow(
        NotFoundException,
      );

      expect(prisma.webhookEndpoint.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'wh_1', accountId: 'acc_1' },
        }),
      );
    });

    it('regenerateSecret should enforce accountId and throw NotFoundException on miss', async () => {
      jest.spyOn(prisma.webhookEndpoint, 'findFirst').mockResolvedValue(null);

      await expect(service.regenerateSecret('acc_1', 'wh_1')).rejects.toThrow(
        NotFoundException,
      );

      expect(prisma.webhookEndpoint.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'wh_1', accountId: 'acc_1' },
        }),
      );
    });

    it('listDeliveries should enforce accountId and throw NotFoundException on miss', async () => {
      jest.spyOn(prisma.webhookEndpoint, 'findFirst').mockResolvedValue(null);

      await expect(service.listDeliveries('acc_1', 'wh_1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('getDeliveryDetail should enforce accountId and throw NotFoundException on miss', async () => {
      jest.spyOn(prisma.webhookEndpoint, 'findFirst').mockResolvedValue(null);

      await expect(service.getDeliveryDetail('acc_1', 'wh_1', 'del_1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('triggerTestWebhook should enforce accountId and throw NotFoundException on miss', async () => {
      jest.spyOn(prisma.webhookEndpoint, 'findFirst').mockResolvedValue(null);

      await expect(service.triggerTestWebhook('acc_1', 'wh_1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('triggerTestWebhook should throw ForbiddenException if endpoint is disabled', async () => {
      jest.spyOn(prisma.webhookEndpoint, 'findFirst').mockResolvedValue({ id: 'wh_1', accountId: 'acc_1', enabled: false } as any);

      await expect(service.triggerTestWebhook('acc_1', 'wh_1')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });
});
