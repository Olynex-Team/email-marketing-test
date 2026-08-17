import { Controller, Get, Patch, Body, UseGuards, Ip } from '@nestjs/common';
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
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('settings')
@UseGuards(AuthGuard, WorkspaceGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  getSettings(@CurrentWorkspaceId() accountId: string) {
    return this.settingsService.getSettings(accountId);
  }

  @Patch('account')
  updateAccount(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(updateAccountInfoSchema))
    dto: UpdateAccountInfoDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateAccountInfo(accountId, dto, accountId, ip);
  }

  @Patch('organization')
  updateOrganization(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(updateOrganizationSettingsSchema))
    dto: UpdateOrganizationSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateOrganization(accountId, dto, accountId, ip);
  }

  @Patch('branding')
  updateBranding(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(updateBrandingSettingsSchema))
    dto: UpdateBrandingSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateBranding(accountId, dto, accountId, ip);
  }

  @Patch('localization')
  updateLocalization(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(updateLocalizationSettingsSchema))
    dto: UpdateLocalizationSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateLocalization(accountId, dto, accountId, ip);
  }

  @Patch('notifications')
  updateNotifications(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(updateNotificationSettingsSchema))
    dto: UpdateNotificationSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateNotifications(accountId, dto, accountId, ip);
  }

  @Patch('tracking')
  updateTracking(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(updateTrackingSettingsSchema))
    dto: UpdateTrackingSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateTracking(accountId, dto, accountId, ip);
  }

  @Patch('security')
  updateSecurity(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(updateSecuritySettingsSchema))
    dto: UpdateSecuritySettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateSecurity(accountId, dto, accountId, ip);
  }

  @Patch('delivery')
  updateDelivery(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(updateDeliverySettingsSchema))
    dto: UpdateDeliverySettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateDelivery(accountId, dto, accountId, ip);
  }

  @Patch('team')
  updateTeam(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(updateTeamSettingsSchema))
    dto: UpdateTeamSettingsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateTeam(accountId, dto, accountId, ip);
  }

  @Patch('feature-flags')
  updateFeatureFlags(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(updateFeatureFlagsSchema))
    dto: UpdateFeatureFlagsDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updateFeatureFlags(accountId, dto, accountId, ip);
  }

  @Patch('preferences')
  updatePreferences(
    @CurrentWorkspaceId() accountId: string,
    @Body(new ZodValidationPipe(updatePreferencesSchema))
    dto: UpdatePreferencesDto,
    @Ip() ip: string,
  ) {
    return this.settingsService.updatePreferences(accountId, dto, accountId, ip);
  }

  @Get('audit-logs')
  getAuditLogs(@CurrentWorkspaceId() accountId: string) {
    return this.settingsService.getAuditLogs(accountId);
  }
}
