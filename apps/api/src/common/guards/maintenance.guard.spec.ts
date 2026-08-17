import { MaintenanceGuard } from './maintenance.guard';
import { ExecutionContext, ServiceUnavailableException } from '@nestjs/common';
import { Request } from 'express';

describe('MaintenanceGuard', () => {
  let guard: MaintenanceGuard;

  const mockExecutionContext = (method: string, path: string): ExecutionContext => {
    const request = {
      method,
      path,
    } as Partial<Request>;

    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  beforeEach(() => {
    guard = new MaintenanceGuard();
    process.env.MAINTENANCE_MODE = 'false';
  });

  afterEach(() => {
    delete process.env.MAINTENANCE_MODE;
  });

  describe('When Maintenance Mode is OFF', () => {
    it('should allow POST requests', () => {
      const ctx = mockExecutionContext('POST', '/api/v1/transactional-emails');
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('should allow DELETE requests', () => {
      const ctx = mockExecutionContext('DELETE', '/api/v1/campaigns/123');
      expect(guard.canActivate(ctx)).toBe(true);
    });
  });

  describe('When Maintenance Mode is ON', () => {
    beforeEach(() => {
      process.env.MAINTENANCE_MODE = 'true';
    });

    it('should allow GET requests', () => {
      const ctx = mockExecutionContext('GET', '/api/v1/campaigns');
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('should throw ServiceUnavailableException on POST requests (except allowlisted)', () => {
      const ctx = mockExecutionContext('POST', '/api/v1/transactional-emails');
      expect(() => guard.canActivate(ctx)).toThrow(ServiceUnavailableException);
    });

    it('should throw ServiceUnavailableException on PUT requests', () => {
      const ctx = mockExecutionContext('PUT', '/api/v1/campaigns/123');
      expect(() => guard.canActivate(ctx)).toThrow(ServiceUnavailableException);
    });

    it('should throw ServiceUnavailableException on PATCH requests', () => {
      const ctx = mockExecutionContext('PATCH', '/api/v1/campaigns/123');
      expect(() => guard.canActivate(ctx)).toThrow(ServiceUnavailableException);
    });

    it('should throw ServiceUnavailableException on DELETE requests', () => {
      const ctx = mockExecutionContext('DELETE', '/api/v1/contacts/123');
      expect(() => guard.canActivate(ctx)).toThrow(ServiceUnavailableException);
    });

    it('should allow POST requests to /api/v1/unsubscribe (allowlisted)', () => {
      const ctx = mockExecutionContext('POST', '/api/v1/unsubscribe');
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('should allow POST requests to /api/v1/unsubscribe/one-click (allowlisted prefix)', () => {
      const ctx = mockExecutionContext('POST', '/api/v1/unsubscribe/one-click');
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('should throw ServiceUnavailableException for inbound webhooks (POST /webhooks/aws-ses)', () => {
      const ctx = mockExecutionContext('POST', '/webhooks/aws-ses/acc_123');
      expect(() => guard.canActivate(ctx)).toThrow(ServiceUnavailableException);
    });
  });
});
