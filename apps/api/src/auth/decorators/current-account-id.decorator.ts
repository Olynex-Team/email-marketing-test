import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';

/**
 * Parameter decorator that extracts the authenticated accountId.
 * In Public API requests, this is derived strictly from the verified API key.
 * In Dashboard requests, this is derived strictly from the x-workspace-id header via WorkspaceGuard.
 */
export const CurrentAccountId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    const accountId = request.accountId || request.user?.accountId;
    if (!accountId) {
      throw new UnauthorizedException('Workspace context required. Provide x-workspace-id header or a valid API key.');
    }
    return accountId;
  },
);
