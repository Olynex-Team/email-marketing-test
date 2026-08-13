import { Test, TestingModule } from '@nestjs/testing';
import { UnsubscribeController } from './unsubscribe.controller';
import { UnsubscribeService } from './unsubscribe.service';
import { BadRequestException } from '@nestjs/common';

describe('UnsubscribeController', () => {
  let controller: UnsubscribeController;
  let service: UnsubscribeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UnsubscribeController],
      providers: [
        {
          provide: UnsubscribeService,
          useValue: {
            unsubscribe: jest.fn().mockResolvedValue({ success: true }),
          },
        },
      ],
    }).compile();

    controller = module.get<UnsubscribeController>(UnsubscribeController);
    service = module.get<UnsubscribeService>(UnsubscribeService);
  });

  describe('handleOneClick (RFC 8058)', () => {
    it('should throw BadRequestException if token is missing', async () => {
      await expect(controller.handleOneClick('', 'One-Click')).rejects.toThrow(BadRequestException);
      await expect(controller.handleOneClick('', 'One-Click')).rejects.toThrow('Missing token');
    });

    it('should throw BadRequestException if List-Unsubscribe body is invalid or missing', async () => {
      await expect(controller.handleOneClick('valid-token', '')).rejects.toThrow(BadRequestException);
      await expect(controller.handleOneClick('valid-token', 'AnythingElse')).rejects.toThrow(BadRequestException);
      await expect(controller.handleOneClick('valid-token', 'AnythingElse')).rejects.toThrow('Expected POST body: List-Unsubscribe=One-Click');
    });

    it('should call unsubscribeService with valid token and correct body', async () => {
      const result = await controller.handleOneClick('valid-token', 'One-Click');
      expect(service.unsubscribe).toHaveBeenCalledWith('valid-token');
      expect(result).toEqual({ success: true });
    });
  });

  describe('handleWebUnsubscribe (Public UI)', () => {
    it('should throw BadRequestException if token is missing from body', async () => {
      await expect(controller.handleWebUnsubscribe('')).rejects.toThrow(BadRequestException);
      await expect(controller.handleWebUnsubscribe(undefined as any)).rejects.toThrow('Missing token');
    });

    it('should call unsubscribeService with token from body', async () => {
      const result = await controller.handleWebUnsubscribe('valid-token');
      expect(service.unsubscribe).toHaveBeenCalledWith('valid-token');
      expect(result).toEqual({ success: true });
    });
  });
});
