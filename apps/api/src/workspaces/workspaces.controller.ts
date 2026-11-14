import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { WorkspacesService } from './workspaces.service';
import {
  createWorkspaceSchema,
  inviteMemberSchema,
  acceptInviteSchema,
  updateMemberRoleSchema,
  type CreateWorkspaceDto,
  type InviteMemberDto,
  type AcceptInviteDto,
  type UpdateMemberRoleDto,
} from './dto/workspaces.dto';

@Controller('workspaces')
@UseGuards(AuthGuard)
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get()
  listWorkspaces(@CurrentUser() user: { id: string }) {
    return this.workspacesService.listUserWorkspaces(user.id);
  }

  @Post()
  createWorkspace(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(createWorkspaceSchema)) dto: CreateWorkspaceDto,
  ) {
    return this.workspacesService.createWorkspace(user.id, dto);
  }

  @Post('invites/accept')
  acceptInvite(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(acceptInviteSchema)) dto: AcceptInviteDto,
  ) {
    return this.workspacesService.acceptInvite(user.id, dto.token);
  }

  @Get(':id/members')
  listMembers(
    @CurrentUser() user: { id: string },
    @Param('id') workspaceId: string,
  ) {
    return this.workspacesService.listMembersAndInvites(workspaceId, user.id);
  }

  @Post(':id/invites')
  inviteMember(
    @CurrentUser() user: { id: string },
    @Param('id') workspaceId: string,
    @Body(new ZodValidationPipe(inviteMemberSchema)) dto: InviteMemberDto,
  ) {
    return this.workspacesService.inviteMember(workspaceId, user.id, dto);
  }

  @Delete(':id/invites/:inviteId')
  revokeInvite(
    @CurrentUser() user: { id: string },
    @Param('id') workspaceId: string,
    @Param('inviteId') inviteId: string,
  ) {
    return this.workspacesService.revokeInvite(workspaceId, user.id, inviteId);
  }

  @Patch(':id/members/:userId')
  updateMemberRole(
    @CurrentUser() user: { id: string },
    @Param('id') workspaceId: string,
    @Param('userId') targetUserId: string,
    @Body(new ZodValidationPipe(updateMemberRoleSchema))
    dto: UpdateMemberRoleDto,
  ) {
    return this.workspacesService.updateMemberRole(
      workspaceId,
      user.id,
      targetUserId,
      dto,
    );
  }

  @Delete(':id/members/:userId')
  removeMember(
    @CurrentUser() user: { id: string },
    @Param('id') workspaceId: string,
    @Param('userId') targetUserId: string,
  ) {
    return this.workspacesService.removeMember(
      workspaceId,
      user.id,
      targetUserId,
    );
  }
}
