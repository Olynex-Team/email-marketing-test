import { SettingsNavTabs } from '../components/settings-nav-tabs';
import { Skeleton } from '@repo/ui/components/skeleton';

export default function DomainsLoading() {
  return (
    <div className="container max-w-7xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Manage your account configuration, delivery providers, sender identities, and API credentials.
        </p>
      </div>

      <SettingsNavTabs />

      <div className="space-y-6 mt-6">
        <div className="flex justify-between items-center bg-card border border-border rounded-xl p-6 shadow-sm">
          <div>
            <Skeleton className="h-6 w-32 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-5 border border-border rounded-xl bg-card flex flex-col md:flex-row justify-between gap-4">
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-5 w-20" />
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </div>
              <div className="flex items-center gap-2 self-end md:self-center">
                <Skeleton className="h-9 w-36" />
                <Skeleton className="h-9 w-9" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
