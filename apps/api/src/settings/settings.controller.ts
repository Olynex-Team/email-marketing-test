import {
  Controller,
  Get,
  Patch,
  Body,
  UseGuards,
  Ip,
} from '@nestjs/common';
import { SettingsService } from './settings.service';
import {
  updateAccountInfoSchema,
  updateOrganizationSettingsSchema,
  updateBrandingSettingsSchema,
  updateLocalizationSettingsSchema,
  updateNotificationSettingsSchema,
  updateTrackingSettingsSchema,
  updateSecuritySettingsSchema,
  updateDeliverySettingsSchema,
  updateTeamSettingsSchema,
  updateFeatureFlagsSchema,
  updatePreferencesSchema,
} from './dto/settings.dto';
import type {
  UpdateAccountInfoDto,
  UpdateOrganizationSettingsDto,
  UpdateBrandingSettingsDto,
  UpdateLocalizationSettingsDto,
  UpdateNotificationSettingsDto,
  UpdateTrackingSettingsDto,
  UpdateSecuritySettingsDto,
  UpdateDeliverySettingsDto,
  UpdateTeamSettingsDto,
  UpdateFeatureFlagsDto,
  UpdatePreferencesDto,
} from './dto/settings.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('settings')
@UseGuards(AuthGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  getSettings(@CurrentUser() user: { id: string }) {
    return this.settingsService.getSettings(user.id);
  }

  @Patch('account')
  updateAccount(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(updateAccountInfoSchema))
    dto: UpdateAccountInfoDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateAccountInfo(user.id, dto, user.id, ip);
  }

  @Patch('organization')
  updateOrganization(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(updateOrganizationSettingsSchema))
    dto: UpdateOrganizationSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateOrganization(user.id, dto, user.id, ip);
  }

  @Patch('branding')
  updateBranding(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(updateBrandingSettingsSchema))
    dto: UpdateBrandingSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateBranding(user.id, dto, user.id, ip);
  }

  @Patch('localization')
  updateLocalization(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(updateLocalizationSettingsSchema))
    dto: UpdateLocalizationSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateLocalization(user.id, dto, user.id, ip);
  }

  @Patch('notifications')
  updateNotifications(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(updateNotificationSettingsSchema))
    dto: UpdateNotificationSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateNotifications(user.id, dto, user.id, ip);
  }

  @Patch('tracking')
  updateTracking(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(updateTrackingSettingsSchema))
    dto: UpdateTrackingSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateTracking(user.id, dto, user.id, ip);
  }

  @Patch('security')
  updateSecurity(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(updateSecuritySettingsSchema))
    dto: UpdateSecuritySettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateSecurity(user.id, dto, user.id, ip);
  }

  @Patch('delivery')
  updateDelivery(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(updateDeliverySettingsSchema))
    dto: UpdateDeliverySettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateDelivery(user.id, dto, user.id, ip);
  }

  @Patch('team')
  updateTeam(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(updateTeamSettingsSchema))
    dto: UpdateTeamSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateTeam(user.id, dto, user.id, ip);
  }

  @Patch('feature-flags')
  updateFeatureFlags(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(updateFeatureFlagsSchema))
    dto: UpdateFeatureFlagsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateFeatureFlags(user.id, dto, user.id, ip);
  }

  @Patch('preferences')
  updatePreferences(
    @CurrentUser() user: { id: string },
    @Body(new ZodValidationPipe(updatePreferencesSchema))
    dto: UpdatePreferencesDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updatePreferences(user.id, dto, user.id, ip);
  }

  @Get('audit-logs')
  getAuditLogs(@CurrentUser() user: { id: string }) {
    return this.settingsService.getAuditLogs(user.id);
  }
}
