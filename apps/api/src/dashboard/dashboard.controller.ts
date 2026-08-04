import { Controller, Get, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('dashboard')
@UseGuards(AuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  getSummary(@CurrentUser() user: { id: string }) {
    return this.dashboardService.getSummary(user.id);
  }

  @Get('recent-campaigns')
  getRecentCampaigns(@CurrentUser() user: { id: string }) {
    return this.dashboardService.getRecentCampaigns(user.id);
  }

  @Get('recent-contacts')
  getRecentContacts(@CurrentUser() user: { id: string }) {
    return this.dashboardService.getRecentContacts(user.id);
  }
}
