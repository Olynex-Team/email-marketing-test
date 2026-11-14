import { Controller, Post, Headers, Req, RawBodyRequest, BadRequestException, Logger } from '@nestjs/common';
import { StripeService } from './stripe.service';
import { prisma } from '@repo/database';
import type { Request } from 'express';
import type Stripe from 'stripe';

@Controller('webhooks/stripe')
export class StripeWebhookController {
  private readonly logger = new Logger(StripeWebhookController.name);

  constructor(private readonly stripeService: StripeService) {}

  @Post()
  async handleWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() req: any
  ) {
    const request = req as RawBodyRequest<Request>;
    if (!signature) {
      throw new BadRequestException('Missing stripe-signature header');
    }

    let event: Stripe.Event;
    try {
      event = this.stripeService.constructEvent(request.rawBody!, signature);
    } catch (err: any) {
      this.logger.error(`Webhook signature verification failed: ${err.message}`);
      throw new BadRequestException(`Webhook Error: ${err.message}`);
    }

    // Idempotency check: attempt to insert a new PENDING event
    try {
      await prisma.stripeWebhookEvent.create({
        data: {
          stripeEventId: event.id,
          type: event.type,
          status: 'PENDING',
        },
      });
    } catch (err: any) {
      if (err.code !== 'P2002') {
        throw err;
      }
    }

    // Atomic claim: only claim PENDING or FAILED events
    const { count } = await prisma.stripeWebhookEvent.updateMany({
      where: {
        stripeEventId: event.id,
        status: { in: ['PENDING', 'FAILED'] },
      },
      data: {
        status: 'PROCESSING',
      },
    });

    if (count === 0) {
      this.logger.log(`Skipping event ${event.id}: Already PROCESSED or currently PROCESSING`);
      return { received: true };
    }

    try {
      await this.processEvent(event);
      await prisma.stripeWebhookEvent.update({
        where: { stripeEventId: event.id },
        data: { status: 'PROCESSED', processedAt: new Date(), error: null },
      });
    } catch (err: any) {
      this.logger.error(`Failed to process event ${event.id}: ${err.message}`);
      await prisma.stripeWebhookEvent.update({
        where: { stripeEventId: event.id },
        data: { status: 'FAILED', error: err.message },
      });
      // Throw error to ensure Stripe retries
      throw err;
    }

    return { received: true };
  }

  private async processEvent(event: Stripe.Event) {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const accountId = session.client_reference_id;
        
        if (!accountId) {
          throw new Error('No client_reference_id found in session');
        }

        const subscriptionId = session.subscription as string;
        
        await prisma.workspaceBilling.update({
          where: { accountId },
          data: {
            stripeSubscriptionId: subscriptionId,
            subscriptionStatus: 'active',
          },
        });
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as any;
        const accountId = subscription.metadata.accountId;

        if (!accountId) {
           throw new Error('No accountId found in subscription metadata');
        }

        const priceId = subscription.items.data[0].price.id;
        const plan = this.getPlanFromPriceId(priceId);

        await prisma.workspaceBilling.update({
          where: { accountId },
          data: {
            plan,
            subscriptionStatus: subscription.status,
            currentPeriodStart: new Date(subscription.current_period_start * 1000),
            currentPeriodEnd: new Date(subscription.current_period_end * 1000),
            cancelAtPeriodEnd: subscription.cancel_at_period_end,
          },
        });
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as any;
        const accountId = subscription.metadata.accountId;

        if (!accountId) {
           throw new Error('No accountId found in subscription metadata');
        }

        await prisma.workspaceBilling.update({
          where: { accountId },
          data: {
            plan: 'FREE',
            subscriptionStatus: 'canceled',
            stripeSubscriptionId: null,
            currentPeriodStart: null,
            currentPeriodEnd: null,
            cancelAtPeriodEnd: false,
          },
        });
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as any;
        const subscriptionId = invoice.subscription as string;
        
        if (subscriptionId) {
          await prisma.workspaceBilling.update({
            where: { stripeSubscriptionId: subscriptionId },
            data: { subscriptionStatus: 'past_due' },
          });
        }
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as any;
        const subscriptionId = invoice.subscription as string;
        
        if (subscriptionId) {
          // invoice.lines.data[0].period contains the period for the subscription.
          // Wait, authoritative subscription state is better to avoid trusting stale invoices?
          // The instructions say: "Update WorkspaceBilling with current subscription state/period information as appropriate. Must preserve plan, status, etc."
          // If invoice succeeds, the subscription is 'active'.
          // Let's fetch the subscription from Stripe to be fully authoritative on period start/end if we want, OR just rely on the invoice's lines.
          // Actually, we can just update the status to 'active' here. The period is updated via `customer.subscription.updated` anyway, which fires alongside payment_succeeded.
          // But to be safe, if we get payment_succeeded, we set status to 'active'.
          const periodEnd = invoice.lines?.data?.[0]?.period?.end;
          const periodStart = invoice.lines?.data?.[0]?.period?.start;

          const dataToUpdate: any = {
            subscriptionStatus: 'active'
          };
          
          if (periodStart && periodEnd) {
            dataToUpdate.currentPeriodStart = new Date(periodStart * 1000);
            dataToUpdate.currentPeriodEnd = new Date(periodEnd * 1000);
          }

          await prisma.workspaceBilling.updateMany({
            where: { stripeSubscriptionId: subscriptionId },
            data: dataToUpdate,
          });
        }
        break;
      }
    }
  }

  private getPlanFromPriceId(priceId: string): string {
    if (priceId === process.env.STRIPE_STARTER_PRICE_ID) return 'STARTER';
    if (priceId === process.env.STRIPE_PRO_PRICE_ID) return 'PRO';
    if (priceId === process.env.STRIPE_BUSINESS_PRICE_ID) return 'BUSINESS';
    return 'FREE';
  }
}
