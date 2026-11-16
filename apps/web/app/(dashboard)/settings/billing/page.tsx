import { Metadata } from "next";
import { BillingClient } from "../../../../components/pages/settings/billing/billing-client";
import { getBillingInfo, getUsageQuota } from "../../../../lib/actions/billing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Billing & Subscription - Settings",
  description: "Manage your workspace billing, subscription, and usage.",
};

export default async function BillingPage() {
  const [billingRes, quotaRes] = await Promise.all([
    getBillingInfo(),
    getUsageQuota(),
  ]);

  return (
    <div className="space-y-6">
      <BillingClient
        billing={billingRes.data ?? null}
        quota={quotaRes.data ?? null}
      />
    </div>
  );
}
