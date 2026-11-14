import { Injectable, Logger } from '@nestjs/common';
import Stripe from 'stripe';
import { prisma } from '@repo/database';
import { getPriceIdForPlan } from './billing.config';

@Injectable()
export class StripeService {
  private readonly stripeClient: Stripe | null = null;
  private readonly logger = new Logger(StripeService.name);

  constructor() {
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (secretKey && !secretKey.includes('...')) {
      this.stripeClient = new Stripe(secretKey);
    } else {
      this.logger.warn(
        'STRIPE_SECRET_KEY is not configured; Stripe billing operations are disabled.',
      );
    }
  }

  private get stripe(): Stripe {
    if (!this.stripeClient) {
      throw new Error('Stripe is not configured (missing STRIPE_SECRET_KEY)');
    }
    return this.stripeClient;
  }

  async getOrCreateCustomer(accountId: string, email: string, name: string): Promise<string> {
    const billing = await prisma.workspaceBilling.findUnique({ where: { accountId } });
    if (billing?.stripeCustomerId) {
      return billing.stripeCustomerId;
    }

    // Use accountId as idempotency key or metadata
    const customers = await this.stripe.customers.search({
      query: `metadata['accountId']:'${accountId}'`,
    });

    if (customers.data.length > 0) {
      const customerId = customers.data[0]!.id;
      await this.saveCustomer(accountId, customerId);
      return customerId;
    }

    const customer = await this.stripe.customers.create(
      {
        email,
        name,
        metadata: { accountId },
      },
      { idempotencyKey: `create_customer_${accountId}` }
    );

    await this.saveCustomer(accountId, customer.id);
    return customer.id;
  }

  private async saveCustomer(accountId: string, customerId: string) {
    await prisma.workspaceBilling.upsert({
      where: { accountId },
      update: { stripeCustomerId: customerId },
      create: { accountId, stripeCustomerId: customerId, plan: 'FREE' },
    });
  }

  async createCheckoutSession(accountId: string, customerId: string, plan: string): Promise<string> {
    const priceId = getPriceIdForPlan(plan);
    const session = await this.stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/settings/billing?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/settings/billing`,
      client_reference_id: accountId,
      metadata: { accountId },
      subscription_data: {
        metadata: { accountId },
      }
    });

    return session.url!;
  }

  async createPortalSession(customerId: string): Promise<string> {
    const session = await this.stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/settings/billing`,
    });
    return session.url;
  }

  async cancelSubscription(subscriptionId: string): Promise<void> {
    await this.stripe.subscriptions.cancel(subscriptionId);
  }

  constructEvent(rawBody: Buffer, signature: string): Stripe.Event {
    return this.stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  }
}
