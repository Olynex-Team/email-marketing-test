import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardService {
  getSummary() {
    // Returning 0 for all metrics since MVP has no data yet
    return {
      totalContacts: 0,
      totalLists: 0,
      totalCampaigns: 0,
      emailsSent: 0,
    };
  }

  getRecentCampaigns() {
    // Returning empty array since Campaign table doesn't exist yet
    return [];
  }

  getRecentContacts() {
    // Returning empty array since Contact table doesn't exist yet
    return [];
  }
}
