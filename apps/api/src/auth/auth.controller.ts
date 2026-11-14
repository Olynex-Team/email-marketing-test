import {
  Controller,
  Post,
  Body,
  Res,
  Req,
  UsePipes,
  Get,
  UseGuards,
  Patch,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthGuard } from './guards/auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  updateProfileSchema,
} from '@repo/validation';
import type {
  LoginInput,
  RegisterInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  VerifyEmailInput,
  UpdateProfileInput,
} from '@repo/validation';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UsePipes(new ZodValidationPipe(registerSchema))
  async register(
    @Body() dto: RegisterInput,
    @Res({ passthrough: true }) res: any,
  ) {
    const { user, sessionToken } = await this.authService.register(dto);
    setSessionCookie(res, sessionToken);
    return user;
  }

  @Post('login')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UsePipes(new ZodValidationPipe(loginSchema))
  async login(@Body() dto: LoginInput, @Res({ passthrough: true }) res: any) {
    const { user, sessionToken } = await this.authService.login(dto);
    setSessionCookie(res, sessionToken);
    return user;
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  async logout(@Req() req: any, @Res({ passthrough: true }) res: any) {
    const token = req.sessionToken;
    await this.authService.logout(token);
    res.clearCookie('email_marketing_session', getSessionCookieOptions());
    return { success: true };
  }

  @Post('forgot-password')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @UsePipes(new ZodValidationPipe(forgotPasswordSchema))
  async forgotPassword(@Body() dto: ForgotPasswordInput) {
    return this.authService.forgotPassword(dto.email);
  }

  @Post('reset-password')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UsePipes(new ZodValidationPipe(resetPasswordSchema))
  async resetPassword(@Body() dto: ResetPasswordInput) {
    return this.authService.resetPassword(dto);
  }

  @Post('verify-email')
  @UsePipes(new ZodValidationPipe(verifyEmailSchema))
  async verifyEmail(@Body() dto: VerifyEmailInput) {
    return this.authService.verifyEmail(dto.token);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  getProfile(@CurrentUser() user: any) {
    return user;
  }
}

@Controller('users')
export class UsersController {
  constructor(private readonly authService: AuthService) {}

  @Patch('profile')
  @UseGuards(AuthGuard)
  @UsePipes(new ZodValidationPipe(updateProfileSchema))
  async updateProfile(
    @CurrentUser() user: any,
    @Body() dto: UpdateProfileInput,
  ) {
    return this.authService.updateProfile(user.id, dto);
  }
}

function getSessionCookieOptions() {
  const cookieDomain = process.env.COOKIE_DOMAIN?.trim();
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    ...(cookieDomain ? { domain: cookieDomain } : {}),
  };
}

// Utility to set standard cookie outside the controller method if needed, but easiest here:
function setSessionCookie(res: Response, token: string) {
  res.cookie('email_marketing_session', token, {
    ...getSessionCookieOptions(),
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  });
}
