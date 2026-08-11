import { InternalThrottlerGuard } from './internal-throttler.guard';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ThrottlerOptions } from '@nestjs/throttler';

describe('InternalThrottlerGuard', () => {
  let guard: InternalThrottlerGuard;
  let mockOptions: ThrottlerOptions;
  let mockStorageService: any;
  let mockReflector: any;

  beforeEach(() => {
    mockOptions = { limit: 5, ttl: 60000 };
    mockStorageService = {};
    mockReflector = {};
    
    guard = new InternalThrottlerGuard(
      { default: mockOptions } as any,
      mockStorageService,
      mockReflector,
    );
  });

  describe('Account Rate Limiting Requirements', () => {
    it('Requirement 1 & 2: Same account gets same key, different accounts get different keys', async () => {
      const trackerA = await (guard as any).getTracker({ user: { accountId: 'account_A' } });
      const trackerB = await (guard as any).getTracker({ user: { accountId: 'account_B' } });
      
      expect(trackerA).toBe('account_account_A');
      expect(trackerB).toBe('account_account_B');
      expect(trackerA).not.toBe(trackerB);
    });

    it('Requirement 3: Different IPs cannot bypass the limit', async () => {
      const mockReqIP1 = { user: { accountId: 'account_A' }, ip: '192.168.1.1' };
      const mockReqIP2 = { user: { accountId: 'account_A' }, ip: '10.0.0.1' };
      
      const tracker1 = await (guard as any).getTracker(mockReqIP1);
      const tracker2 = await (guard as any).getTracker(mockReqIP2);
      
      // Both requests from different IPs generate the exact same throttling bucket key
      expect(tracker1).toBe('account_account_A');
      expect(tracker2).toBe('account_account_A');
      expect(tracker1).toBe(tracker2);
    });

    it('Requirement 4: Authentication is required', async () => {
      await expect((guard as any).getTracker({})).rejects.toThrow(UnauthorizedException);
      await expect((guard as any).getTracker({ user: {} })).rejects.toThrow(UnauthorizedException);
    });
  });
});
