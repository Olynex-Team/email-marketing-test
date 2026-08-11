import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class InternalThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    const accountId = req.user?.accountId || req.user?.id;
    
    if (!accountId) {
      throw new UnauthorizedException('Authentication required for rate limiting');
    }
    
    return `account_${accountId}`;
  }
}
