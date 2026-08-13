import { Controller, Get, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';

@Controller('dashboard')
@UseGuards(AuthGuard, WorkspaceGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  getSummary(@CurrentWorkspaceId() accountId: string) {
    return this.dashboardService.getSummary(accountId);
  }

  @Get('recent-campaigns')
  getRecentCampaigns(@CurrentWorkspaceId() accountId: string) {
    return this.dashboardService.getRecentCampaigns(accountId);
  }

  @Get('recent-contacts')
  getRecentContacts(@CurrentWorkspaceId() accountId: string) {
    return this.dashboardService.getRecentContacts(accountId);
  }
}
