import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_SCOPES_KEY } from '../decorators/require-scopes.decorator';
import { ApiKeyScope } from '@repo/validation';

@Injectable()
export class ScopesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredScopes = this.reflector.getAllAndOverride<ApiKeyScope[]>(
      REQUIRE_SCOPES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // If no specific scopes are annotated, allow request through (assuming ApiKeyGuard authenticated the request)
    if (!requiredScopes || requiredScopes.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const apiKey = request.apiKey;

    if (!apiKey || !Array.isArray(apiKey.scopes)) {
      throw new ForbiddenException({
        error: {
          code: 'FORBIDDEN',
          message: 'Insufficient scope for this operation',
        },
      });
    }

    const grantedScopes: string[] = apiKey.scopes;

    // Verify that ALL required scopes are present in the granted scopes
    const hasAllRequiredScopes = requiredScopes.every((scope) =>
      grantedScopes.includes(scope),
    );

    if (!hasAllRequiredScopes) {
      // Do not expose granted scopes in 403 response
      throw new ForbiddenException({
        error: {
          code: 'FORBIDDEN',
          message: 'Insufficient scope for this operation',
        },
      });
    }

    return true;
  }
}
