import { Controller, Get, UseGuards } from '@nestjs/common';
import { UsageService } from './usage.service';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentAccountId } from '../auth/decorators/current-account-id.decorator';
import { prisma } from '@repo/database';

@Controller('usage')
@UseGuards(AuthGuard, WorkspaceGuard)
export class UsageController {
  constructor(private readonly usageService: UsageService) {}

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

    return {
      periodStart,
      periodEnd,
      emailsUsed: record?.emailsUsed || 0,
      emailLimit: record?.emailLimit || defaultLimit,
    };
  }
}
