import { Controller, Get, Optional, UseGuards } from '@nestjs/common';
import { UsageService } from './usage.service';
import { CampaignUsageService } from './campaign-usage.service';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentAccountId } from '../auth/decorators/current-account-id.decorator';
import { prisma } from '@repo/database';

@Controller('usage')
@UseGuards(AuthGuard, WorkspaceGuard)
export class UsageController {
  constructor(
    private readonly usageService: UsageService,
    @Optional() private readonly campaignUsageService?: CampaignUsageService,
  ) {}

  @Get('quota')
  async getQuota(@CurrentAccountId() accountId: string) {
    const { periodStart, periodEnd } = this.usageService.getCurrentPeriod();
    const defaultLimit = await this.usageService.getLimit(accountId);

    const record = await prisma.transactionalEmailUsage.findUnique({
      where: {
        account_period_unique: {
          accountId,
          periodStart,
        },
      },
    });

    let campaignEmailsUsed = 0;
    let campaignEmailLimit = defaultLimit;
    if (this.campaignUsageService) {
      campaignEmailLimit = await this.campaignUsageService.getLimit(accountId);
      const campPeriod = this.campaignUsageService.getCurrentPeriod();
      const campRecord = await prisma.campaignEmailUsage.findUnique({
        where: {
          campaign_account_period_unique: {
            accountId,
            periodStart: campPeriod.periodStart,
          },
        },
      });
      campaignEmailsUsed = campRecord?.emailsUsed || 0;
      campaignEmailLimit = campRecord?.emailLimit || campaignEmailLimit;
    }

    return {
      periodStart,
      periodEnd,
      emailsUsed: record?.emailsUsed || 0,
      emailLimit: record?.emailLimit || defaultLimit,
      campaignEmailsUsed,
      campaignEmailLimit,
    };
  }
}
