import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Billing & Subscription - Settings",
  description: "Manage your workspace billing, subscription, and usage.",
};

export default function BillingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Billing & Subscription</h3>
        <p className="text-sm text-muted-foreground">
          Manage your current plan, view usage, and update payment methods.
        </p>
      </div>
      <div className="rounded-md border p-4 bg-card">
        <h4 className="font-semibold text-card-foreground">Current Plan: FREE</h4>
        <p className="text-sm text-muted-foreground mt-1 mb-4">
          You are currently on the Free plan. Upgrade to access more features and higher limits.
        </p>
        <div className="flex gap-4">
          <button className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium text-sm">
            Upgrade to Pro
          </button>
          <button className="border px-4 py-2 rounded-md font-medium text-sm">
            Manage Billing
          </button>
        </div>
      </div>
      
      <div className="rounded-md border p-4 bg-card">
        <h4 className="font-semibold text-card-foreground mb-4">Current Usage</h4>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Transactional Emails</span>
              <span className="text-muted-foreground">0 / 1000</span>
            </div>
            <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-primary" style={{ width: '0%' }}></div>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Campaign Emails</span>
              <span className="text-muted-foreground">0 / 0</span>
            </div>
            <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-primary" style={{ width: '100%' }}></div>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Active Contacts</span>
              <span className="text-muted-foreground">0 / 500</span>
            </div>
            <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-primary" style={{ width: '0%' }}></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
