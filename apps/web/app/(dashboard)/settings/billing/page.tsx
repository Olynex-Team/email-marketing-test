import { Metadata } from "next";
import { SettingsNavTabs } from "../../../../components/pages/settings/settings-nav-tabs";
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your current plan, view usage quotas, and update payment methods.
        </p>
      </div>

      <SettingsNavTabs />

      <BillingClient
        billing={billingRes.data ?? null}
        quota={quotaRes.data ?? null}
      />
    </div>
  );
}
