import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { prisma } from '@repo/database';
import { StripeService } from './stripe.service';
import { PlanTier } from './billing.config';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(private readonly stripeService: StripeService) {}

  async getBillingInfo(accountId: string) {
    let billing = await prisma.workspaceBilling.findUnique({
      where: { accountId },
    });

    if (!billing) {
      billing = await prisma.workspaceBilling.create({
        data: {
          accountId,
          plan: PlanTier.FREE,
        },
      });
    }

    return billing;
  }

  async createCheckout(accountId: string, email: string, name: string, plan: string) {
    // Validate plan
    if (!Object.values(PlanTier).includes(plan as PlanTier) || plan === PlanTier.FREE) {
      throw new BadRequestException('Invalid plan for checkout');
    }

    const customerId = await this.stripeService.getOrCreateCustomer(accountId, email, name);
    const url = await this.stripeService.createCheckoutSession(accountId, customerId, plan);
    
    return { url };
  }

  async createPortal(accountId: string) {
    const billing = await prisma.workspaceBilling.findUnique({
      where: { accountId },
    });

    if (!billing?.stripeCustomerId) {
      throw new NotFoundException('No active billing profile found.');
    }

    const url = await this.stripeService.createPortalSession(billing.stripeCustomerId);
    return { url };
  }

  async cancelWorkspaceBilling(accountId: string) {
    const billing = await prisma.workspaceBilling.findUnique({
      where: { accountId },
    });

    if (billing?.stripeSubscriptionId) {
      await this.stripeService.cancelSubscription(billing.stripeSubscriptionId);
      
      await prisma.workspaceBilling.update({
        where: { accountId },
        data: {
          plan: PlanTier.FREE,
          subscriptionStatus: 'canceled',
          stripeSubscriptionId: null,
          currentPeriodStart: null,
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
        },
      });
    }
  }
}
