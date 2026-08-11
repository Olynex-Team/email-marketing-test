import { Test, TestingModule } from '@nestjs/testing';
import { ScopesGuard } from './scopes.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';

describe('ScopesGuard', () => {
  let guard: ScopesGuard;
  let reflector: Reflector;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScopesGuard,
        {
          provide: Reflector,
          useValue: {
            getAllAndOverride: jest.fn(),
          },
        },
      ],
    }).compile();

    guard = module.get<ScopesGuard>(ScopesGuard);
    reflector = module.get<Reflector>(Reflector);
  });

  const createMockContext = (apiKeyScopes: string[]) => {
    const request: any = {
      apiKey: {
        id: 'key_1',
        scopes: apiKeyScopes,
      },
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;
  };

  it('should allow access if no scopes are required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const ctx = createMockContext(['contacts:read']);

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should allow access if required scope is present', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['contacts:read']);
    const ctx = createMockContext(['contacts:read', 'lists:read']);

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should reject access with generic 403 when single required scope is missing', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['contacts:write']);
    const ctx = createMockContext(['contacts:read']);

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('should enforce dual-scope requirements (contacts:write AND lists:write)', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['contacts:write', 'lists:write']);

    // Has only contacts:write
    const ctx1 = createMockContext(['contacts:write']);
    expect(() => guard.canActivate(ctx1)).toThrow(ForbiddenException);

    // Has only lists:write
    const ctx2 = createMockContext(['lists:write']);
    expect(() => guard.canActivate(ctx2)).toThrow(ForbiddenException);

    // Has both scopes
    const ctx3 = createMockContext([
      'contacts:write',
      'lists:write',
      'tags:read',
    ]);
    expect(guard.canActivate(ctx3)).toBe(true);
  });
});
