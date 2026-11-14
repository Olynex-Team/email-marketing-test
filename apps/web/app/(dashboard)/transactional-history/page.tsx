import { serverFetch } from "../../../lib/api/server";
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
  description: "Inspect recent API-triggered transactional emails and delivery status.",
};

export default async function TransactionalHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = resolvedParams.page ? Math.max(1, Number(resolvedParams.page) || 1) : 1;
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
    return <div className="p-4 text-destructive">{error}</div>;
  }

  const { items, total, totalPages } = response || {
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
  };

  return (
    <div className="space-y-6 max-w-6xl pb-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">
          Transactional History
        </h1>
        <p className="text-muted-foreground text-base">
          Monitor API-dispatched transactional emails, delivery status, and
          provider receipts.
        </p>
      </div>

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
