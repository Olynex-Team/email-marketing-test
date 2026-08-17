import { Test, TestingModule } from '@nestjs/testing';
import { InboxTrackingController } from './inbox-tracking.controller';
import { InboxTrackingService } from './services/inbox-tracking.service';
import { BotDetectorService } from './services/bot-detector.service';

describe('InboxTrackingController', () => {
  let controller: InboxTrackingController;
  let trackingService: jest.Mocked<InboxTrackingService>;
  let botDetector: jest.Mocked<BotDetectorService>;

  beforeEach(async () => {
    trackingService = {
      processOpen: jest.fn().mockResolvedValue(undefined),
      processClick: jest.fn(),
    } as any;

    botDetector = {
      isLikelyBot: jest.fn().mockReturnValue(false),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [InboxTrackingController],
      providers: [
        { provide: InboxTrackingService, useValue: trackingService },
        { provide: BotDetectorService, useValue: botDetector },
      ],
    }).compile();

    controller = module.get<InboxTrackingController>(InboxTrackingController);
  });

  describe('trackOpen', () => {
    it('should queue OPENED event for valid token', async () => {
      // Test E
      const mockReq = { headers: {}, socket: { remoteAddress: '1.1.1.1' } } as any;
      const mockRes = { setHeader: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() } as any;

      await controller.trackOpen('valid_token', mockReq, mockRes, 'Mozilla');

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(trackingService.processOpen).toHaveBeenCalledWith('valid_token', expect.any(Object));
    });

    it('should reject and not queue for bot', async () => {
      botDetector.isLikelyBot.mockReturnValue(true);
      const mockReq = { headers: {}, socket: { remoteAddress: '1.1.1.1' } } as any;
      const mockRes = { setHeader: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() } as any;

      await controller.trackOpen('valid_token', mockReq, mockRes, 'Googlebot');

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(trackingService.processOpen).not.toHaveBeenCalled();
    });
  });
});
