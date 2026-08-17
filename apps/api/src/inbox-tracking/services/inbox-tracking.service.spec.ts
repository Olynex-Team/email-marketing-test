import { Test, TestingModule } from '@nestjs/testing';
import { InboxTrackingService } from './inbox-tracking.service';
import { getQueueToken } from '@nestjs/bullmq';
import { TRACKING_QUEUE_NAME } from '@repo/queue';

// Mock TrackingTokenGenerator
jest.mock('@repo/email', () => ({
  TrackingTokenGenerator: jest.fn().mockImplementation(() => ({
    verifyOpaqueToken: jest.fn().mockImplementation((token) => token === 'valid_token.sig'),
  })),
}));

describe('InboxTrackingService', () => {
  let service: InboxTrackingService;
  let queueMock: any;

  beforeEach(async () => {
    queueMock = {
      add: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InboxTrackingService,
        {
          provide: getQueueToken(TRACKING_QUEUE_NAME),
          useValue: queueMock,
        },
      ],
    }).compile();

    service = module.get<InboxTrackingService>(InboxTrackingService);
  });

  describe('processOpen', () => {
    it('should reject invalid tracking token', async () => {
      // Test D
      await service.processOpen('invalid_token', { ip: '1.1.1.1' });
      expect(queueMock.add).not.toHaveBeenCalled();
    });

    it('should process valid token', async () => {
      // Test E
      await service.processOpen('valid_token.sig', { ip: '1.1.1.2' });
      expect(queueMock.add).toHaveBeenCalled();
    });
  });
});
