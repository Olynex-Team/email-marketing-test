import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Parameter decorator that extracts the authenticated accountId.
 * In Public API requests, this is derived strictly from the verified API key.
 */
export const CurrentAccountId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    return request.accountId || request.user?.accountId || request.user?.id;
  },
);
