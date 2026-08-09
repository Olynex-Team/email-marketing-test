import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { ApiKey } from '@repo/database';

/**
 * Parameter decorator that extracts the authenticated ApiKey model from request context.
 */
export const CurrentApiKey = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): ApiKey | undefined => {
    const request = ctx.switchToHttp().getRequest();
    return request.apiKey;
  },
);
