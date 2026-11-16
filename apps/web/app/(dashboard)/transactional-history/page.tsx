import { serverFetch } from "../../../lib/api/server";
import { PageHeader } from "../../../components/ui/PageHeader";
import {
  TransactionalHistoryClient,
  type TransactionalEmailLogItem,
} from "./transactional-history-client";

interface PaginatedResponse {
  items: TransactionalEmailLogItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const metadata = {
  title: "Transactional History | Olynex",
  description:
    "Inspect recent API-triggered transactional emails and delivery status.",
};

export default async function TransactionalHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = resolvedParams.page
    ? Math.max(1, Number(resolvedParams.page) || 1)
    : 1;
  const limit = 25;

  let response: PaginatedResponse | null = null;
  let error: string | null = null;

  try {
    response = await serverFetch<PaginatedResponse>(
      `/transactional-emails?page=${page}&limit=${limit}`,
      { cache: "no-store" },
    );
  } catch (err) {
    console.error("Failed to load history:", err);
    error = "Failed to load transactional email history.";
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-[1380px]">
        <div className="rounded-lg border border-destructive/20 bg-destructive-subtle p-4 text-sm text-destructive-text">
          {error}
        </div>
      </div>
    );
  }

  const { items, total, totalPages } = response || {
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
  };

  return (
    <div className="mx-auto w-full max-w-[1380px] space-y-6 pb-10">
      <PageHeader
        title="Transactional History"
        description="Monitor API-dispatched transactional emails, delivery status, and provider receipts."
      />

      <TransactionalHistoryClient
        items={items}
        total={total}
        page={page}
        limit={limit}
        totalPages={totalPages}
      />
    </div>
  );
}
