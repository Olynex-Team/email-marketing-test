import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { Logger, Optional } from '@nestjs/common';
import { prisma, account } from '@repo/database';
import { SmtpProvider } from '@repo/email';
import { EmailProvidersService } from '../email-providers/email-providers.service';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import type {
  RegisterInput,
  LoginInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from '@repo/validation';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly SESSION_EXPIRY_DAYS = 30;

  constructor(
    @Optional() private readonly emailProvidersService?: EmailProvidersService,
  ) {}

  async register(dto: RegisterInput) {
    const existing = await prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existing) {
      throw new BadRequestException('Email already in use');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const userId = crypto.randomUUID();
    const accountId = crypto.randomUUID();
    const workspaceId = crypto.randomUUID();

    // Atomic transaction: create User + Account + Workspace + WorkspaceMember
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          id: userId,
          email: dto.email.toLowerCase(),
          name: dto.fullName,
          emailVerified: false,
          updatedAt: new Date(),
          accounts: {
            create: {
              id: crypto.randomUUID(),
              accountId,
              providerId: 'credentials',
              password: hashedPassword,
              updatedAt: new Date(),
            },
          },
        },
      });

      // Create workspace so WorkspaceGuard doesn't reject the new user
      await tx.workspace.create({
        data: {
          id: workspaceId,
          name: `${dto.fullName}'s Workspace`,
          updatedAt: new Date(),
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId,
          userId: newUser.id,
          role: 'OWNER',
          updatedAt: new Date(),
        },
      });

      return newUser;
    });

    // Create verification token (outside transaction — non-critical)
    const token = crypto.randomUUID();
    await prisma.verification.create({
      data: {
        identifier: 'email_verification',
        value: user.email,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24), // 24 hours
        id: token,
      },
    });

    const webBase = (
      process.env.WEB_URL ||
      process.env.FRONTEND_URL ||
      'http://localhost:3000'
    ).replace(/\/$/, '');
    const verifyUrl = `${webBase}/verify-email?token=${encodeURIComponent(token)}`;
    await this.sendAuthEmail(
      user.email,
      'Verify your email address',
      `<p>Welcome!</p><p>Please verify your email address by clicking the link below:</p><p><a href="${verifyUrl}">Verify Email Address</a></p><p>Or copy this link: ${verifyUrl}</p>`,
      `Welcome! Please verify your email address by opening: ${verifyUrl}`,
      user.id,
    );

    const session = await this.createSession(user.id);
    return { user, sessionToken: session.token };
  }

  async login(dto: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { accounts: true },
    });

    if (!user) {
      throw new BadRequestException('Invalid email or password');
    }

    const account = user.accounts.find(
      (a: account) => a.providerId === 'credentials',
    );
    if (!account || !account.password) {
      throw new BadRequestException('Invalid login method');
    }

    const isValid = await bcrypt.compare(dto.password, account.password);
    if (!isValid) {
      throw new BadRequestException('Invalid email or password');
    }

    const session = await this.createSession(user.id);
    const { accounts: _, ...safeUser } = user;
    return { user: safeUser, sessionToken: session.token };
  }

  async logout(sessionToken: string) {
    await prisma.session
      .delete({
        where: { token: sessionToken },
      })
      .catch(() => {});
    return { success: true };
  }

  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) return { success: true }; // Prevent user enumeration

    const token = crypto.randomUUID();
    await prisma.verification.create({
      data: {
        id: token,
        identifier: 'password_reset',
        value: user.id,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60), // 1 hour
      },
    });

    const webBase = (
      process.env.WEB_URL ||
      process.env.FRONTEND_URL ||
      'http://localhost:3000'
    ).replace(/\/$/, '');
    const resetUrl = `${webBase}/reset-password?token=${encodeURIComponent(token)}`;
    await this.sendAuthEmail(
      user.email,
      'Reset your password',
      `<p>You requested a password reset.</p><p><a href="${resetUrl}">Reset Password</a></p><p>This link expires in 1 hour. If you did not request this, you can safely ignore this email.</p>`,
      `You requested a password reset. Open this link within 1 hour: ${resetUrl}`,
      user.id,
    );
    return { success: true };
  }

  async resetPassword(dto: ResetPasswordInput) {
    const verification = await prisma.verification.findUnique({
      where: { id: dto.token },
    });

    if (
      !verification ||
      verification.identifier !== 'password_reset' ||
      verification.expiresAt < new Date()
    ) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const userId = verification.value;
    await this.enforcePasswordPolicy(dto.password, userId);
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const account = await prisma.account.findFirst({
      where: { userId, providerId: 'credentials' },
    });

    if (account) {
      await prisma.account.update({
        where: { id: account.id },
        data: { password: hashedPassword },
      });
    }

    // Clean up all old sessions for security
    await prisma.session.deleteMany({
      where: { userId },
    });

    await prisma.verification.delete({
      where: { id: verification.id },
    });

    return { success: true };
  }

  async verifyEmail(token: string) {
    const verification = await prisma.verification.findUnique({
      where: { id: token },
    });

    if (
      !verification ||
      verification.identifier !== 'email_verification' ||
      verification.expiresAt < new Date()
    ) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    await prisma.user.update({
      where: { email: verification.value },
      data: { emailVerified: true },
    });

    await prisma.verification.delete({
      where: { id: verification.id },
    });

    return { success: true };
  }

  async updateProfile(userId: string, dto: UpdateProfileInput) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { accounts: true },
    });

    if (!user) throw new NotFoundException('User not found');

    if (dto.newPassword && dto.currentPassword) {
      const account = user.accounts.find(
        (a: account) => a.providerId === 'credentials',
      );
      if (!account || !account.password) {
        throw new BadRequestException(
          'Cannot change password for this account',
        );
      }

      const isValid = await bcrypt.compare(
        dto.currentPassword,
        account.password,
      );
      if (!isValid) {
        throw new BadRequestException('Invalid current password');
      }

      await this.enforcePasswordPolicy(dto.newPassword, userId);
      const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
      await prisma.account.update({
        where: { id: account.id },
        data: { password: hashedPassword },
      });
    }

    if (dto.fullName) {
      await prisma.user.update({
        where: { id: userId },
        data: { name: dto.fullName },
      });
    }

    return prisma.user.findUnique({ where: { id: userId } });
  }

  private async enforcePasswordPolicy(password: string, userId: string) {
    if (
      typeof (prisma as any)?.workspaceMember?.findMany !== 'function' ||
      typeof (prisma as any)?.accountSettings?.findMany !== 'function'
    ) {
      return;
    }

    const memberships = await prisma.workspaceMember.findMany({
      where: { userId },
      select: { workspaceId: true },
    });
    if (memberships.length === 0) return;

    const settingsList = await prisma.accountSettings.findMany({
      where: { accountId: { in: memberships.map((m) => m.workspaceId) } },
      select: { passwordPolicy: true },
    });

    for (const s of settingsList) {
      const policy = s.passwordPolicy as {
        minLength?: number;
        requireUppercase?: boolean;
        requireNumber?: boolean;
        requireSpecial?: boolean;
      } | null;
      if (!policy) continue;

      const minLength = policy.minLength || 8;
      if (password.length < minLength) {
        throw new BadRequestException(
          `Password must be at least ${minLength} characters per workspace security policy.`,
        );
      }
      if (policy.requireUppercase && !/[A-Z]/.test(password)) {
        throw new BadRequestException(
          'Password must contain at least one uppercase letter per workspace security policy.',
        );
      }
      if (policy.requireNumber && !/[0-9]/.test(password)) {
        throw new BadRequestException(
          'Password must contain at least one number per workspace security policy.',
        );
      }
      if (policy.requireSpecial && !/[^A-Za-z0-9]/.test(password)) {
        throw new BadRequestException(
          'Password must contain at least one special character per workspace security policy.',
        );
      }
    }
  }

  private async createSession(userId: string) {
    let expiryMs = 1000 * 60 * 60 * 24 * this.SESSION_EXPIRY_DAYS;

    try {
      if (
        typeof (prisma as any)?.workspaceMember?.findMany === 'function' &&
        typeof (prisma as any)?.accountSettings?.findMany === 'function'
      ) {
        const memberships = await prisma.workspaceMember.findMany({
          where: { userId },
          select: { workspaceId: true },
        });
        if (memberships.length > 0) {
          const settingsList = await prisma.accountSettings.findMany({
            where: { accountId: { in: memberships.map((m) => m.workspaceId) } },
            select: { sessionTimeoutMinutes: true },
          });
          const explicitTimeouts = settingsList
            .map((s) => s.sessionTimeoutMinutes)
            .filter((m): m is number => typeof m === 'number' && m > 0);
          if (explicitTimeouts.length > 0) {
            expiryMs = Math.min(...explicitTimeouts) * 60 * 1000;
          }
        }
      }
    } catch {
      // Non-blocking fallback to default expiry
    }

    return prisma.session.create({
      data: {
        id: crypto.randomUUID(),
        userId,
        token: crypto.randomUUID(),
        expiresAt: new Date(Date.now() + expiryMs),
        updatedAt: new Date(),
      },
    });
  }

  private async sendAuthEmail(
    to: string,
    subject: string,
    html: string,
    text: string,
    userId?: string,
  ) {
    try {
      // 1. Prefer system SMTP transport if configured via env
      if (process.env.SMTP_HOST && process.env.SMTP_USER) {
        const smtp = new SmtpProvider({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          username: process.env.SMTP_USER,
          password: process.env.SMTP_PASS,
          secure:
            process.env.SMTP_SECURE === 'true' ||
            Number(process.env.SMTP_PORT) === 465,
        });
        await smtp.sendEmail({
          to,
          from:
            process.env.SMTP_FROM ||
            process.env.EMAIL_FROM ||
            process.env.SMTP_USER,
          subject,
          html,
          text,
        });
        return;
      }

      // 2. Fallback: workspace active EmailProvider + verified/default SenderIdentity
      if (userId && this.emailProvidersService) {
        const membership = await prisma.workspaceMember.findFirst({
          where: { userId },
          orderBy: { createdAt: 'asc' },
          select: { workspaceId: true },
        });
        if (membership) {
          const [providerRecord, senderRecord] = await Promise.all([
            prisma.emailProvider.findFirst({
              where: {
                accountId: membership.workspaceId,
                status: 'ACTIVE',
                deletedAt: null,
              },
              orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
            }),
            prisma.senderIdentity.findFirst({
              where: { accountId: membership.workspaceId, deletedAt: null },
              orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
            }),
          ]);
          if (providerRecord && senderRecord) {
            const provider =
              await this.emailProvidersService.getProviderInstance(
                membership.workspaceId,
                providerRecord.id,
              );
            await provider.sendEmail({
              to,
              from: senderRecord.email,
              subject,
              html,
              text,
            });
            return;
          }
        }
      }

      this.logger.warn(
        `No SMTP_HOST or workspace email provider configured; skipped sending auth email "${subject}" to ${to}`,
      );
    } catch (err) {
      this.logger.warn(
        `Non-blocking auth email dispatch failed (${subject}): ${(err as Error).message}`,
      );
    }
  }
}
