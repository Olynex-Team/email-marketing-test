import { Controller, Get, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { AuthGuard } from '../auth/guards/auth.guard';

@Controller('dashboard')
@UseGuards(AuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  getSummary() {
    return this.dashboardService.getSummary();
  }

  @Get('recent-campaigns')
  getRecentCampaigns() {
    return this.dashboardService.getRecentCampaigns();
  }

  @Get('recent-contacts')
  getRecentContacts() {
    return this.dashboardService.getRecentContacts();
  }
}
