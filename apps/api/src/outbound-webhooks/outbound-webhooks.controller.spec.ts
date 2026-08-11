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

  const mockUser = { accountId: 'acc_1', id: 'user_1' };

  it('should call createWebhook with accountId from user', async () => {
    const dto: CreateOutboundWebhookDto = {
      name: 'Test',
      url: 'https://test.com',
      events: ['transactional.email.sent' as any],
      enabled: true,
    };
    await controller.create(mockUser, dto);
    expect(service.createWebhook).toHaveBeenCalledWith('acc_1', dto);
  });

  it('should call listWebhooks with accountId from user', async () => {
    await controller.findAll(mockUser);
    expect(service.listWebhooks).toHaveBeenCalledWith('acc_1');
  });

  it('should call getWebhookById with accountId from user', async () => {
    await controller.findOne(mockUser, 'wh_1');
    expect(service.getWebhookById).toHaveBeenCalledWith('acc_1', 'wh_1');
  });

  it('should call updateWebhook with accountId from user', async () => {
    const dto: UpdateOutboundWebhookDto = { name: 'Updated' };
    await controller.update(mockUser, 'wh_1', dto);
    expect(service.updateWebhook).toHaveBeenCalledWith('acc_1', 'wh_1', dto);
  });

  it('should call deleteWebhook with accountId from user', async () => {
    await controller.remove(mockUser, 'wh_1');
    expect(service.deleteWebhook).toHaveBeenCalledWith('acc_1', 'wh_1');
  });

  it('should call regenerateSecret with accountId from user', async () => {
    await controller.regenerateSecret(mockUser, 'wh_1');
    expect(service.regenerateSecret).toHaveBeenCalledWith('acc_1', 'wh_1');
  });

  it('should fallback to user.id if accountId is missing', async () => {
    const fallbackUser = { id: 'fallback_acc' };
    await controller.findAll(fallbackUser);
    expect(service.listWebhooks).toHaveBeenCalledWith('fallback_acc');
  });

  it('should call listDeliveries with accountId from user', async () => {
    await controller.listDeliveries(mockUser, 'wh_1', '2', '20');
    expect(service.listDeliveries).toHaveBeenCalledWith('acc_1', 'wh_1', 2, 20);
  });

  it('should call getDeliveryDetail with accountId from user', async () => {
    await controller.getDeliveryDetail(mockUser, 'wh_1', 'del_1');
    expect(service.getDeliveryDetail).toHaveBeenCalledWith('acc_1', 'wh_1', 'del_1');
  });

  it('should call triggerTestWebhook with accountId from user', async () => {
    await controller.triggerTestWebhook(mockUser, 'wh_1');
    expect(service.triggerTestWebhook).toHaveBeenCalledWith('acc_1', 'wh_1');
  });
});
