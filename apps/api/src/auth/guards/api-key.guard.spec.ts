import { Test, TestingModule } from '@nestjs/testing';
import { ApiKeyGuard } from './api-key.guard';
import { ApiKeysService } from '../../api-keys/api-keys.service';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';

describe('ApiKeyGuard', () => {
  let guard: ApiKeyGuard;
  let apiKeysService: ApiKeysService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApiKeyGuard,
        {
          provide: ApiKeysService,
          useValue: {
            verifyKey: jest.fn(),
            recordAuditLog: jest.fn().mockResolvedValue({}),
          },
        },
      ],
    }).compile();

    guard = module.get<ApiKeyGuard>(ApiKeyGuard);
    apiKeysService = module.get<ApiKeysService>(ApiKeysService);
  });

  const createMockContext = (authHeader?: string) => {
    const request: any = {
      headers: {
        authorization: authHeader,
      },
      socket: { remoteAddress: '127.0.0.1' },
      path: '/api/v1/contacts',
      method: 'GET',
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  it('should reject requests with missing Authorization header', async () => {
    const ctx = createMockContext(undefined);
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('should reject requests with malformed Authorization header', async () => {
    const ctx = createMockContext('Basic 12345');
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('should reject requests with invalid or expired API key', async () => {
    const ctx = createMockContext('Bearer emp_live_invalidkey');
    jest.spyOn(apiKeysService, 'verifyKey').mockResolvedValue(null);

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('should attach accountId and apiKey to request on valid key', async () => {
    const ctx = createMockContext('Bearer emp_live_validkey123');
    const mockApiKey: any = {
      id: 'key_123',
      accountId: 'account_abc',
      scopes: ['contacts:read'],
    };

    jest.spyOn(apiKeysService, 'verifyKey').mockResolvedValue(mockApiKey);

    const result = await guard.canActivate(ctx);
    expect(result).toBe(true);

    const req = ctx.switchToHttp().getRequest() as any;
    expect(req.accountId).toBe('account_abc');
    expect(req.apiKey).toEqual(mockApiKey);
    expect(req.authType).toBe('API_KEY');
  });
});
