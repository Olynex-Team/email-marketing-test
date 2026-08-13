import { SetMetadata } from '@nestjs/common';
import { WorkspaceRole } from '@repo/database';
import { REQUIRE_WORKSPACE_ROLE_KEY } from '../guards/workspace-role.guard';

export const RequireWorkspaceRole = (...roles: WorkspaceRole[]) => SetMetadata(REQUIRE_WORKSPACE_ROLE_KEY, roles);
