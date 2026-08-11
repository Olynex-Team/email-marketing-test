import { Test, TestingModule } from '@nestjs/testing';
import { OutboundWebhooksV1Controller } from './outbound-webhooks.v1.controller';
import { OutboundWebhooksService } from '../../outbound-webhooks/outbound-webhooks.service';
import { ApiKeysService } from '../../api-keys/api-keys.service';
import type {
  CreateOutboundWebhookDto,
  UpdateOutboundWebhookDto,
} from '../../outbound-webhooks/dto/outbound-webhooks.dto';
import { RequireScopes } from '../../auth/decorators/require-scopes.decorator';
import { ApiKeyGuard } from '../../auth/guards/api-key.guard';
import { ScopesGuard } from '../../auth/guards/scopes.guard';
import { PublicApiThrottlerGuard } from '../../common/guards/public-api-throttler.guard';

describe('OutboundWebhooksV1Controller', () => {
  let controller: OutboundWebhooksV1Controller;
  let service: OutboundWebhooksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OutboundWebhooksV1Controller],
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
          },
        },
        {
          provide: ApiKeysService,
          useValue: {},
        },
      ],
    })
      .overrideGuard(ApiKeyGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .overrideGuard(ScopesGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .overrideGuard(PublicApiThrottlerGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    controller = module.get<OutboundWebhooksV1Controller>(
      OutboundWebhooksV1Controller,
    );
    service = module.get<OutboundWebhooksService>(OutboundWebhooksService);
  });

  const mockAccountId = 'acc_1';

  describe('Authorization Scopes', () => {
    it('should require integrations:read for GET methods', () => {
      const listScopes = Reflect.getMetadata(
        'require_scopes',
        OutboundWebhooksV1Controller.prototype.listWebhooks,
      );
      const getScopes = Reflect.getMetadata(
        'require_scopes',
        OutboundWebhooksV1Controller.prototype.getWebhook,
      );

      expect(listScopes).toContain('integrations:read');
      expect(getScopes).toContain('integrations:read');
    });

    it('should require integrations:write for POST, PATCH, DELETE methods', () => {
      const createScopes = Reflect.getMetadata(
        'require_scopes',
        OutboundWebhooksV1Controller.prototype.createWebhook,
      );
      const updateScopes = Reflect.getMetadata(
        'require_scopes',
        OutboundWebhooksV1Controller.prototype.updateWebhook,
      );
      const deleteScopes = Reflect.getMetadata(
        'require_scopes',
        OutboundWebhooksV1Controller.prototype.deleteWebhook,
      );
      const regenerateScopes = Reflect.getMetadata(
        'require_scopes',
        OutboundWebhooksV1Controller.prototype.regenerateSecret,
      );

      expect(createScopes).toContain('integrations:write');
      expect(updateScopes).toContain('integrations:write');
      expect(deleteScopes).toContain('integrations:write');
      expect(regenerateScopes).toContain('integrations:write');
    });
  });

  describe('Endpoint Logic', () => {
    it('listWebhooks should call service with accountId', async () => {
      await controller.listWebhooks(mockAccountId);
      expect(service.listWebhooks).toHaveBeenCalledWith(mockAccountId);
    });

    it('getWebhook should call service with accountId and id', async () => {
      await controller.getWebhook(mockAccountId, 'wh_1');
      expect(service.getWebhookById).toHaveBeenCalledWith(
        mockAccountId,
        'wh_1',
      );
    });

    it('createWebhook should call service with accountId and dto', async () => {
      const dto: CreateOutboundWebhookDto = {
        name: 'Test',
        url: 'https://test.com',
        events: ['transactional.email.sent' as any],
        enabled: true,
      };
      await controller.createWebhook(mockAccountId, dto);
      expect(service.createWebhook).toHaveBeenCalledWith(mockAccountId, dto);
    });

    it('updateWebhook should call service with accountId, id, and dto', async () => {
      const dto: UpdateOutboundWebhookDto = { name: 'Updated' };
      await controller.updateWebhook(mockAccountId, 'wh_1', dto);
      expect(service.updateWebhook).toHaveBeenCalledWith(
        mockAccountId,
        'wh_1',
        dto,
      );
    });

    it('deleteWebhook should call service with accountId and id', async () => {
      await controller.deleteWebhook(mockAccountId, 'wh_1');
      expect(service.deleteWebhook).toHaveBeenCalledWith(mockAccountId, 'wh_1');
    });

    it('regenerateSecret should call service with accountId and id', async () => {
      await controller.regenerateSecret(mockAccountId, 'wh_1');
      expect(service.regenerateSecret).toHaveBeenCalledWith(
        mockAccountId,
        'wh_1',
      );
    });
  });
});
