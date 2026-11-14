import { SuppressionsClient } from "../../../../components/pages/audience/suppressions/suppressions-client";
import { getSuppressions } from "../../../../lib/actions/suppressions";

export const dynamic = "force-dynamic";

export default async function SuppressionsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; reason?: string; page?: string }>;
}) {
  const { search = "", reason = "", page = "1" } = await searchParams;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = 50;
  const skip = (pageNum - 1) * pageSize;

  const res = await getSuppressions({
    skip,
    take: pageSize,
    reason: reason || undefined,
    search: search || undefined,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Suppression List</h1>
        <p className="text-muted-foreground">
          Manage unsubscribed, bounced, complained, and manually suppressed email addresses.
        </p>
      </div>

      <SuppressionsClient
        items={res.data.items}
        total={res.data.total}
        initialSearch={search}
        initialReason={reason}
        currentPage={pageNum}
        pageSize={pageSize}
      />
    </div>
  );
}
