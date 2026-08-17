import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { prisma, WorkspaceRole } from '@repo/database';

@Injectable()
export class WorkspaceGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    // If the request is authenticated via API Key, the API key already resolved the workspace context.
    if ((request as any).authType === 'API_KEY' && (request as any).accountId) {
      // Set the workspaceRole to OWNER by default for API keys to allow access, 
      // or we could derive it if we want API keys to have specific roles.
      // For now, API keys are assumed to have OWNER privileges unless scopes restrict them.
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

    // Attach workspace context
    (request as any).accountId = workspaceId;
    (request as any).workspaceId = workspaceId;
    (request as any).workspaceRole = membership.role;

    return true;
  }
}
