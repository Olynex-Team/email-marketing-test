import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { WorkspaceRole } from '@repo/database';

export const REQUIRE_WORKSPACE_ROLE_KEY = 'requireWorkspaceRole';

@Injectable()
export class WorkspaceRoleGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<WorkspaceRole[]>(
      REQUIRE_WORKSPACE_ROLE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const role = (request as any).workspaceRole as WorkspaceRole;

    if (!role) {
      throw new UnauthorizedException('Workspace role not found in request context');
    }

    // OWNER can do everything
    if (role === WorkspaceRole.OWNER) {
      return true;
    }
    
    // ADMIN can do anything except OWNER-only actions
    if (role === WorkspaceRole.ADMIN && !requiredRoles.includes(WorkspaceRole.OWNER)) {
      return true;
    }

    if (!requiredRoles.includes(role)) {
      throw new UnauthorizedException('Insufficient workspace permissions');
    }

    return true;
  }
}
