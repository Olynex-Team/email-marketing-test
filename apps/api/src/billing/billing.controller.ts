import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { BillingService } from './billing.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { WorkspaceRoleGuard } from '../auth/guards/workspace-role.guard';
import { CurrentWorkspaceId } from '../auth/decorators/current-workspace-id.decorator';
import { RequireWorkspaceRole } from '../auth/decorators/require-workspace-role.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('billing')
@UseGuards(AuthGuard, WorkspaceGuard, WorkspaceRoleGuard)
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get()
  async getBillingInfo(@CurrentWorkspaceId() accountId: string) {
    return this.billingService.getBillingInfo(accountId);
  }

  @Post('checkout')
  @RequireWorkspaceRole('OWNER')
  async createCheckout(
    @CurrentWorkspaceId() accountId: string,
    @CurrentUser() user: any,
    @Body() body: { plan: string }
  ) {
    return this.billingService.createCheckout(
      accountId,
      user.email,
      user.name,
      body.plan
    );
  }

  @Post('portal')
  @RequireWorkspaceRole('OWNER')
  async createPortal(@CurrentWorkspaceId() accountId: string) {
    return this.billingService.createPortal(accountId);
  }
}
