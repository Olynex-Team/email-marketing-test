import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { CurrentAccountId } from './current-account-id.decorator';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';

function getParamDecoratorFactory(decorator: Function) {
  class Test {
    public test(@decorator() value: any) {}
  }

  const args = Reflect.getMetadata(ROUTE_ARGS_METADATA, Test, 'test');
  return args[Object.keys(args)[0] as string].factory;
}

describe('CurrentAccountId Decorator', () => {
  const factory = getParamDecoratorFactory(CurrentAccountId);

  const mockExecutionContext = (request: any): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  it('should return request.accountId if it exists (WorkspaceGuard / API Key Guard applied)', () => {
    const ctx = mockExecutionContext({
      accountId: 'work_123',
    });
    
    expect(factory(null, ctx)).toBe('work_123');
  });

  it('should return request.user.accountId if present', () => {
    const ctx = mockExecutionContext({
      user: { accountId: 'acc_abc' },
    });
    
    expect(factory(null, ctx)).toBe('acc_abc');
  });

  it('should throw UnauthorizedException if no accountId is present (fallback to user.id is disabled)', () => {
    const ctx = mockExecutionContext({
      user: { id: 'usr_xyz' }, // Legacy fallback
    });

    expect(() => factory(null, ctx)).toThrow(UnauthorizedException);
    expect(() => factory(null, ctx)).toThrow('Workspace context required. Provide x-workspace-id header or a valid API key.');
  });
});
