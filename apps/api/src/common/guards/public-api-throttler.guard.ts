import { Injectable, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class PublicApiThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    // Track by API key ID for authenticated requests, otherwise by client IP
    if (req.apiKey && req.apiKey.id) {
      return `apikey_${req.apiKey.id}`;
    }
    return req.ips?.length ? req.ips[0] : req.ip;
  }
}
