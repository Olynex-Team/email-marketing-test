import { Skeleton } from "@repo/ui/components/skeleton";

export default function ContactsLoading() {
  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Contacts</h1>
        <p className="text-muted-foreground">
          Manage your email marketing audience.
        </p>
      </div>
      <div className="space-y-4 mt-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-[400px] w-full rounded-md" />
      </div>
    </div>
  );
}
