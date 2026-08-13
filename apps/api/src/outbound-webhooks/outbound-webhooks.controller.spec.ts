import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import { OutboundWebhooksController } from './outbound-webhooks.controller';
import { OutboundWebhooksService } from './outbound-webhooks.service';
import type {
  CreateOutboundWebhookDto,
  UpdateOutboundWebhookDto,
} from './dto/outbound-webhooks.dto';

describe('OutboundWebhooksController', () => {
  let controller: OutboundWebhooksController;
  let service: OutboundWebhooksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot()],
      controllers: [OutboundWebhooksController],
      providers: [
        {
          provide: OutboundWebhooksService,
          useValue: {
            createWebhook: jest.fn(),
            listWebhooks: jest.fn(),
            getWebhookById: jest.fn(),
            updateWebhook: jest.fn(),
            deleteWebhook: jest.fn(),
            regenerateSecret: jest.fn(),
            listDeliveries: jest.fn(),
            getDeliveryDetail: jest.fn(),
            triggerTestWebhook: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<OutboundWebhooksController>(
      OutboundWebhooksController,
    );
    service = module.get<OutboundWebhooksService>(OutboundWebhooksService);
  });

  const mockWorkspaceId = 'acc_1';

  it('should call createWebhook with accountId', async () => {
    const dto: CreateOutboundWebhookDto = {
      name: 'Test',
      url: 'https://test.com',
      events: ['transactional.email.sent' as any],
      enabled: true,
    };
    await controller.create(mockWorkspaceId, dto);
    expect(service.createWebhook).toHaveBeenCalledWith('acc_1', dto);
  });

  it('should call listWebhooks with accountId', async () => {
    await controller.findAll(mockWorkspaceId);
    expect(service.listWebhooks).toHaveBeenCalledWith('acc_1');
  });

  it('should call getWebhookById with accountId', async () => {
    await controller.findOne(mockWorkspaceId, 'wh_1');
    expect(service.getWebhookById).toHaveBeenCalledWith('acc_1', 'wh_1');
  });

  it('should call updateWebhook with accountId', async () => {
    const dto: UpdateOutboundWebhookDto = { name: 'Updated' };
    await controller.update(mockWorkspaceId, 'wh_1', dto);
    expect(service.updateWebhook).toHaveBeenCalledWith('acc_1', 'wh_1', dto);
  });

  it('should call deleteWebhook with accountId', async () => {
    await controller.remove(mockWorkspaceId, 'wh_1');
    expect(service.deleteWebhook).toHaveBeenCalledWith('acc_1', 'wh_1');
  });

  it('should call regenerateSecret with accountId', async () => {
    await controller.regenerateSecret(mockWorkspaceId, 'wh_1');
    expect(service.regenerateSecret).toHaveBeenCalledWith('acc_1', 'wh_1');
  });

  it('should call listDeliveries with accountId', async () => {
    await controller.listDeliveries(mockWorkspaceId, 'wh_1', '2', '20');
    expect(service.listDeliveries).toHaveBeenCalledWith('acc_1', 'wh_1', 2, 20);
  });

  it('should call getDeliveryDetail with accountId', async () => {
    await controller.getDeliveryDetail(mockWorkspaceId, 'wh_1', 'del_1');
    expect(service.getDeliveryDetail).toHaveBeenCalledWith('acc_1', 'wh_1', 'del_1');
  });

  it('should call triggerTestWebhook with accountId', async () => {
    await controller.triggerTestWebhook(mockWorkspaceId, 'wh_1');
    expect(service.triggerTestWebhook).toHaveBeenCalledWith('acc_1', 'wh_1');
  });
});
