import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
  Logger,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { prisma, WorkspaceRole } from '@repo/database';
import { formatSenderAddress } from '@repo/email';
import { EmailProvidersService } from '../email-providers/email-providers.service';
import type {
  CreateWorkspaceDto,
  InviteMemberDto,
  UpdateMemberRoleDto,
} from './dto/workspaces.dto';

@Injectable()
export class WorkspacesService {
  private readonly logger = new Logger(WorkspacesService.name);

  constructor(
    @Optional() private readonly emailProvidersService?: EmailProvidersService,
  ) {}

  private async assertWorkspaceAccess(
    workspaceId: string,
    userId: string,
    allowedRoles?: WorkspaceRole[],
  ) {
    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId },
      },
    });
    if (!membership) {
      throw new ForbiddenException('You do not have access to this workspace.');
    }
    if (allowedRoles && !allowedRoles.includes(membership.role)) {
      throw new ForbiddenException(
        'Insufficient workspace permissions for this action.',
      );
    }
    return membership;
  }

  async listUserWorkspaces(userId: string) {
    const memberships = await prisma.workspaceMember.findMany({
      where: { userId },
      include: {
        workspace: {
          include: {
            _count: { select: { members: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const workspaceIds = memberships.map((m) => m.workspaceId);
    const [billings, settingsList] = await Promise.all([
      workspaceIds.length > 0
        ? prisma.workspaceBilling.findMany({
            where: { accountId: { in: workspaceIds } },
            select: { accountId: true, plan: true, subscriptionStatus: true },
          })
        : [],
      workspaceIds.length > 0
        ? prisma.accountSettings.findMany({
            where: { accountId: { in: workspaceIds } },
            select: { accountId: true, organizationName: true, logoUrl: true },
          })
        : [],
    ]);

    const billingMap = new Map(billings.map((b) => [b.accountId, b]));
    const settingsMap = new Map(settingsList.map((s) => [s.accountId, s]));

    return memberships.map((m) => {
      const billing = billingMap.get(m.workspaceId);
      const settings = settingsMap.get(m.workspaceId);
      return {
        id: m.workspace.id,
        name: settings?.organizationName || m.workspace.name,
        slug: m.workspace.slug,
        role: m.role,
        memberCount: m.workspace._count.members,
        plan: billing?.plan || 'FREE',
        billingStatus: billing?.subscriptionStatus || 'ACTIVE',
        logoUrl: settings?.logoUrl || null,
        createdAt: m.workspace.createdAt,
      };
    });
  }

  async createWorkspace(userId: string, dto: CreateWorkspaceDto) {
    const baseSlug = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'workspace';
    const slug = `${baseSlug}-${crypto.randomBytes(3).toString('hex')}`;

    const workspace = await prisma.$transaction(async (tx) => {
      const ws = await tx.workspace.create({
        data: {
          name: dto.name,
          slug,
        },
      });
      await tx.workspaceMember.create({
        data: {
          workspaceId: ws.id,
          userId,
          role: WorkspaceRole.OWNER,
        },
      });
      await tx.accountSettings.create({
        data: {
          accountId: ws.id,
          organizationName: dto.name,
        },
      });
      await tx.workspaceBilling.create({
        data: {
          accountId: ws.id,
          plan: 'FREE',
          subscriptionStatus: 'ACTIVE',
        },
      });
      return ws;
    });

    return {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      role: WorkspaceRole.OWNER,
    };
  }

  async listMembersAndInvites(workspaceId: string, userId: string) {
    await this.assertWorkspaceAccess(workspaceId, userId);

    const [members, invites] = await Promise.all([
      prisma.workspaceMember.findMany({
        where: { workspaceId },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              createdAt: true,
            },
          },
        },
        orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
      }),
      prisma.workspaceInvite.findMany({
        where: {
          workspaceId,
          acceptedAt: null,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      members: members.map((m) => ({
        userId: m.userId,
        workspaceId: m.workspaceId,
        role: m.role,
        joinedAt: m.createdAt,
        name: m.user.name,
        email: m.user.email,
        image: m.user.image,
      })),
      invites: invites.map((inv) => ({
        id: inv.id,
        email: inv.email,
        role: inv.role,
        expiresAt: inv.expiresAt,
        createdAt: inv.createdAt,
      })),
    };
  }

  async inviteMember(
    workspaceId: string,
    actorUserId: string,
    dto: InviteMemberDto,
  ) {
    await this.assertWorkspaceAccess(workspaceId, actorUserId, [
      WorkspaceRole.OWNER,
      WorkspaceRole.ADMIN,
    ]);

    const normalizedEmail = dto.email.toLowerCase().trim();
    const existingMember = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        user: { email: normalizedEmail },
      },
    });
    if (existingMember) {
      throw new ConflictException(
        'A user with this email is already a member of this workspace.',
      );
    }

    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const existingInvite = await prisma.workspaceInvite.findFirst({
      where: {
        workspaceId,
        email: normalizedEmail,
        acceptedAt: null,
      },
    });

    const invite = existingInvite
      ? await prisma.workspaceInvite.update({
          where: { id: existingInvite.id },
          data: {
            role: dto.role as WorkspaceRole,
            token,
            expiresAt,
          },
        })
      : await prisma.workspaceInvite.create({
          data: {
            workspaceId,
            email: normalizedEmail,
            role: dto.role as WorkspaceRole,
            token,
            expiresAt,
          },
        });

    const webBase = (
      process.env.WEB_URL ||
      process.env.FRONTEND_URL ||
      'http://localhost:3000'
    ).replace(/\/$/, '');
    const inviteUrl = `${webBase}/invites/accept?token=${encodeURIComponent(token)}`;

    await this.trySendInviteEmail(workspaceId, normalizedEmail, invite.role, inviteUrl);

    return {
      id: invite.id,
      email: invite.email,
      role: invite.role,
      expiresAt: invite.expiresAt,
      inviteUrl,
    };
  }

  async acceptInvite(userId: string, token: string) {
    const invite = await prisma.workspaceInvite.findUnique({
      where: { token },
      include: { workspace: true },
    });

    if (!invite || invite.acceptedAt || invite.expiresAt < new Date()) {
      throw new NotFoundException('Invitation is invalid or has expired.');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });
    if (!user) {
      throw new NotFoundException('User account not found.');
    }

    if (user.email.toLowerCase() !== invite.email.toLowerCase()) {
      throw new ForbiddenException(
        `This invitation was issued for ${invite.email}. Sign in with that account to accept.`,
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.workspaceMember.upsert({
        where: {
          workspaceId_userId: { workspaceId: invite.workspaceId, userId },
        },
        update: { role: invite.role },
        create: {
          workspaceId: invite.workspaceId,
          userId,
          role: invite.role,
        },
      });
      await tx.workspaceInvite.update({
        where: { id: invite.id },
        data: { acceptedAt: new Date() },
      });
    });

    return {
      success: true,
      workspaceId: invite.workspaceId,
      workspaceName: invite.workspace.name,
      role: invite.role,
    };
  }

  async revokeInvite(workspaceId: string, actorUserId: string, inviteId: string) {
    await this.assertWorkspaceAccess(workspaceId, actorUserId, [
      WorkspaceRole.OWNER,
      WorkspaceRole.ADMIN,
    ]);

    const deleted = await prisma.workspaceInvite.deleteMany({
      where: { id: inviteId, workspaceId, acceptedAt: null },
    });
    if (deleted.count === 0) {
      throw new NotFoundException('Pending invitation not found.');
    }
    return { success: true };
  }

  async updateMemberRole(
    workspaceId: string,
    actorUserId: string,
    targetUserId: string,
    dto: UpdateMemberRoleDto,
  ) {
    const actor = await this.assertWorkspaceAccess(workspaceId, actorUserId, [
      WorkspaceRole.OWNER,
      WorkspaceRole.ADMIN,
    ]);

    const target = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId: targetUserId },
      },
    });
    if (!target) {
      throw new NotFoundException('Workspace member not found.');
    }
    if (target.role === WorkspaceRole.OWNER) {
      throw new BadRequestException('The workspace owner role cannot be changed.');
    }
    if (
      actor.role === WorkspaceRole.ADMIN &&
      target.role === WorkspaceRole.ADMIN &&
      actorUserId !== targetUserId
    ) {
      throw new ForbiddenException('Only a workspace owner can modify another admin.');
    }

    return prisma.workspaceMember.update({
      where: {
        workspaceId_userId: { workspaceId, userId: targetUserId },
      },
      data: { role: dto.role as WorkspaceRole },
    });
  }

  async removeMember(
    workspaceId: string,
    actorUserId: string,
    targetUserId: string,
  ) {
    await this.assertWorkspaceAccess(workspaceId, actorUserId, [
      WorkspaceRole.OWNER,
      WorkspaceRole.ADMIN,
    ]);

    const target = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId: targetUserId },
      },
    });
    if (!target) {
      throw new NotFoundException('Workspace member not found.');
    }
    if (target.role === WorkspaceRole.OWNER) {
      throw new BadRequestException('The workspace owner cannot be removed.');
    }

    await prisma.workspaceMember.delete({
      where: {
        workspaceId_userId: { workspaceId, userId: targetUserId },
      },
    });
    return { success: true };
  }

  private async trySendInviteEmail(
    workspaceId: string,
    email: string,
    role: string,
    inviteUrl: string,
  ) {
    if (!this.emailProvidersService) return;
    try {
      const [settings, providerRecord, senderRecord, workspace] =
        await Promise.all([
          prisma.accountSettings.findUnique({ where: { accountId: workspaceId } }),
          prisma.emailProvider.findFirst({
            where: { accountId: workspaceId, status: 'ACTIVE', deletedAt: null },
            orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
          }),
          prisma.senderIdentity.findFirst({
            where: { accountId: workspaceId, deletedAt: null },
            orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
          }),
          prisma.workspace.findUnique({ where: { id: workspaceId } }),
        ]);

      const providerId = settings?.defaultEmailProviderId || providerRecord?.id;
      if (!providerId || !senderRecord) return;

      const provider = await this.emailProvidersService.getProviderInstance(
        workspaceId,
        providerId,
      );
      const wsName = settings?.organizationName || workspace?.name || 'a workspace';
      await provider.sendEmail({
        to: email,
        from: formatSenderAddress(senderRecord.email, senderRecord.name || wsName),
        subject: `You've been invited to join ${wsName}`,
        html: `<p>You have been invited as <strong>${role}</strong> to collaborate in <strong>${wsName}</strong>.</p><p><a href="${inviteUrl}">Accept Invitation</a></p><p>Or open: ${inviteUrl}</p>`,
        text: `You have been invited as ${role} to join ${wsName}. Accept here: ${inviteUrl}`,
      });
    } catch (err) {
      this.logger.warn(
        `Non-blocking workspace invite email failure: ${(err as Error).message}`,
      );
    }
  }
}
