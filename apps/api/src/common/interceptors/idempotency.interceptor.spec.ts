import { Test, TestingModule } from '@nestjs/testing';
import { IdempotencyInterceptor } from './idempotency.interceptor';
import { Reflector } from '@nestjs/core';
import {
  ExecutionContext,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { of, lastValueFrom } from 'rxjs';
import { prisma } from '@repo/database';
import * as crypto from 'crypto';

describe('IdempotencyInterceptor', () => {
  let interceptor: IdempotencyInterceptor;
  let reflector: Reflector;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IdempotencyInterceptor,
        {
          provide: Reflector,
          useValue: {
            getAllAndOverride: jest.fn(),
          },
        },
      ],
    }).compile();

    interceptor = module.get<IdempotencyInterceptor>(IdempotencyInterceptor);
    reflector = module.get<Reflector>(Reflector);
    jest.clearAllMocks();
  });

  const createMockContext = (headers: Record<string, string>, body: any) => {
    const request: any = {
      headers,
      body,
      accountId: 'acc_123',
      apiKey: { id: 'key_1', accountId: 'acc_123' },
      path: '/api/v1/campaigns/c1/send',
      method: 'POST',
    };
    const response: any = {
      setHeader: jest.fn(),
      statusCode: 200,
    };

    return {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;
  };

  it('should throw BadRequestException if idempotency is required but header is missing', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
    const ctx = createMockContext({}, { test: 1 });
    const next: any = { handle: () => of({ success: true }) };

    expect(() => interceptor.intercept(ctx, next)).toThrow(BadRequestException);
  });

  it('should pass through normally if idempotency is not required and no header provided', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const ctx = createMockContext({}, { test: 1 });
    const next: any = { handle: () => of({ success: true }) };

    const result$ = interceptor.intercept(ctx, next);
    const result = await lastValueFrom(result$);
    expect(result).toEqual({ success: true });
  });

  it('should replay cached response and set Idempotency-Replayed header on duplicate identical request', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const body = { action: 'dispatch' };
    const hash = crypto
      .createHash('sha256')
      .update(JSON.stringify(body))
      .digest('hex');

    const ctx = createMockContext({ 'idempotency-key': 'idem_key_123' }, body);
    const next: any = { handle: () => of({ freshResult: true }) };

    jest.spyOn(prisma.apiIdempotencyRecord, 'findUnique').mockResolvedValue({
      id: 'rec_1',
      accountId: 'acc_123',
      idempotencyKey: 'idem_key_123',
      requestHash: hash,
      status: 'COMPLETED',
      statusCode: 200,
      responseBody: { replayedResult: true },
    } as any);

    const result$ = interceptor.intercept(ctx, next);
    const result = await lastValueFrom(result$);

    expect(result).toEqual({ replayedResult: true });
    const res = ctx.switchToHttp().getResponse();
    expect(res.setHeader).toHaveBeenCalledWith('Idempotency-Replayed', 'true');
  });

  it('should throw ConflictException if idempotency key is reused with different payload', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const body = { action: 'different_action' };

    const ctx = createMockContext({ 'idempotency-key': 'idem_key_123' }, body);
    const next: any = { handle: () => of({ success: true }) };

    jest.spyOn(prisma.apiIdempotencyRecord, 'findUnique').mockResolvedValue({
      id: 'rec_1',
      accountId: 'acc_123',
      idempotencyKey: 'idem_key_123',
      requestHash: 'different_hash_value',
      status: 'COMPLETED',
      statusCode: 200,
      responseBody: { oldResult: true },
    } as any);

    const result$ = interceptor.intercept(ctx, next);
    await expect(lastValueFrom(result$)).rejects.toThrow(ConflictException);
  });
});
