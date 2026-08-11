import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiKeysService } from '../../api-keys/api-keys.service';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly logger = new Logger(ApiKeyGuard.name);

  constructor(private readonly apiKeysService: ApiKeysService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException({
        error: {
          code: 'UNAUTHORIZED',
          message:
            'Missing or malformed Authorization header. Expected Bearer <API_KEY>',
        },
      });
    }

    const apiKey = await this.apiKeysService.verifyKey(token);

    if (!apiKey) {
      // Record failed authentication attempt
      const ip =
        (request.headers['x-forwarded-for'] as string) ||
        request.socket.remoteAddress ||
        null;
      const userAgent = request.headers['user-agent'] || null;

      this.apiKeysService
        .recordAuditLog({
          accountId: 'SYSTEM',
          action: 'AUTH_FAILURE',
          ipAddress: ip,
          userAgent,
          metadata: {
            path: request.path,
            method: request.method,
          },
        })
        .catch(() => {});

      throw new UnauthorizedException({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid, revoked, or expired API key',
        },
      });
    }

    // Attach verified tenant context to request
    (request as any).apiKey = apiKey;
    (request as any).accountId = apiKey.accountId;
    (request as any).authType = 'API_KEY';

    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      return undefined;
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return undefined;
    }

    return parts[1]?.trim();
  }
}
