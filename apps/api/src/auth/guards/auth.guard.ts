import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { prisma } from '@repo/database';

@Injectable()
export class AuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    let token = this.extractTokenFromHeader(request);

    if (!token && request.headers.cookie) {
      const cookies = request.headers.cookie
        .split(';')
        .reduce((res: Record<string, string>, item) => {
          const parts = item.split('=');
          if (parts[0] && parts[1]) {
            res[parts[0].trim()] = parts[1].trim();
          }
          return res;
        }, {});
      // Support both manual cookie and potential better-auth cookie
      token =
        cookies['email_marketing_session'] ||
        cookies['email_marketing.session_token'];
    }

    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    const session = await prisma.session.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      if (session) {
        // cleanup expired session
        await prisma.session
          .delete({ where: { id: session.id } })
          .catch(() => {});
      }
      throw new UnauthorizedException('Session expired');
    }

    // Attach user to request
    (request as any).user = session.user;
    (request as any).sessionToken = token;

    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
