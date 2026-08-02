import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { prisma, account } from '@repo/database';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import type {
  RegisterInput,
  LoginInput,
  ResetPasswordInput,
  UpdateProfileInput,
  ForgotPasswordInput,
  VerifyEmailInput,
} from '@repo/validation';

@Injectable()
export class AuthService {
  private readonly SESSION_EXPIRY_DAYS = 30;

  async register(dto: RegisterInput) {
    const existing = await prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existing) {
      throw new BadRequestException('Email already in use');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const userId = crypto.randomUUID();
    const accountId = crypto.randomUUID(); // Simulated multi-tenant account ID per spec

    const user = await prisma.user.create({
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

    // Create verification token
    const token = crypto.randomUUID();
    await prisma.verification.create({
      data: {
        identifier: 'email_verification',
        value: user.email,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24), // 24 hours
        id: token,
      },
    });

    // In a real app, send email here.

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

    // In a real app, send email here.
    return { success: true, mockTokenForTesting: token };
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

  private async createSession(userId: string) {
    return prisma.session.create({
      data: {
        id: crypto.randomUUID(),
        userId,
        token: crypto.randomUUID(),
        expiresAt: new Date(
          Date.now() + 1000 * 60 * 60 * 24 * this.SESSION_EXPIRY_DAYS,
        ),
        updatedAt: new Date(),
      },
    });
  }
}
