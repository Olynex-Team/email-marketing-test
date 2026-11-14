import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';
import * as ipaddr from 'ipaddr.js';
import { prisma, WorkspaceRole } from '@repo/database';

@Injectable()
export class WorkspaceGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    // If the request is authenticated via API Key, the API key already resolved the workspace context.
    if ((request as any).authType === 'API_KEY' && (request as any).accountId) {
      await this.enforceAllowedIpRanges((request as any).accountId, request);
      (request as any).workspaceRole = WorkspaceRole.OWNER;
      return true;
    }

    const user = (request as any).user;
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    let workspaceId = request.headers['x-workspace-id'] as string;
    let membership;

    if (workspaceId) {
      membership = await prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId,
            userId: user.id,
          },
        },
      });
      if (!membership) {
        throw new UnauthorizedException('Not a member of this workspace');
      }
    } else {
      // Fallback for legacy clients / web app without workspace picker:
      // resolve to the default/first workspace.
      membership = await prisma.workspaceMember.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: 'asc' },
      });
      
      if (!membership) {
        throw new UnauthorizedException('Workspace context required. User belongs to no workspaces.');
      }
      workspaceId = membership.workspaceId;
    }

    await this.enforceAllowedIpRanges(workspaceId, request);

    // Attach workspace context
    (request as any).accountId = workspaceId;
    (request as any).workspaceId = workspaceId;
    (request as any).workspaceRole = membership.role;

    return true;
  }

  private async enforceAllowedIpRanges(
    accountId: string,
    request: Request,
  ): Promise<void> {
    if (typeof (prisma as any)?.accountSettings?.findUnique !== 'function') {
      return;
    }

    const settings = await prisma.accountSettings.findUnique({
      where: { accountId },
      select: { allowedIpRanges: true },
    });

    const allowed = Array.isArray(settings?.allowedIpRanges)
      ? settings.allowedIpRanges.map((s) => String(s).trim()).filter(Boolean)
      : [];

    if (allowed.length === 0) {
      return;
    }

    const xForwardedFor = request.headers['x-forwarded-for'];
    const forwardedIp =
      typeof xForwardedFor === 'string'
        ? xForwardedFor.split(',')[0]?.trim()
        : Array.isArray(xForwardedFor)
          ? xForwardedFor[0]?.split(',')[0]?.trim()
          : undefined;

    const rawIp = forwardedIp || request.ip || request.socket?.remoteAddress || '';
    if (!rawIp || !ipaddr.isValid(rawIp)) {
      throw new ForbiddenException(
        'Access denied: unable to verify client IP against workspace IP allowlist.',
      );
    }

    const clientAddr = ipaddr.process(rawIp);
    const isPermitted = allowed.some((entry) => {
      try {
        if (entry.includes('/')) {
          const parsedRange = ipaddr.parseCIDR(entry);
          return clientAddr.kind() === parsedRange[0].kind() && clientAddr.match(parsedRange);
        }
        if (!ipaddr.isValid(entry)) return false;
        const allowedAddr = ipaddr.process(entry);
        return (
          clientAddr.kind() === allowedAddr.kind() &&
          clientAddr.toNormalizedString() === allowedAddr.toNormalizedString()
        );
      } catch {
        return false;
      }
    });

    if (!isPermitted) {
      throw new ForbiddenException(
        'Access denied: client IP address is not in the workspace IP allowlist.',
      );
    }
  }
}
