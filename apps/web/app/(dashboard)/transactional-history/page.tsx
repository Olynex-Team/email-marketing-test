import { serverFetch } from "../../../lib/api/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { Badge } from "@repo/ui/components/badge";

interface TransactionalEmailItem {
  id: string;
  messageId: string;
  to: string;
  subject: string;
  status: string;
  createdAt: string;
}

interface PaginatedResponse {
  items: TransactionalEmailItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export default async function TransactionalHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = resolvedParams.page ? Number(resolvedParams.page) : 1;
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
    error = "Failed to load history data.";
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
    <div className="space-y-4 max-w-5xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">
          Transactional History
        </h1>
        <div className="text-sm text-muted-foreground">
          Total: {total}
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>To</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Sent At</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.to}</TableCell>
                <TableCell>{item.subject}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      item.status === "DELIVERED"
                        ? "default" // assuming a success green variant exists or defaults to normal
                        : item.status === "QUEUED"
                          ? "secondary"
                          : item.status === "FAILED" || item.status === "BOUNCED"
                            ? "destructive"
                            : "outline"
                    }
                  >
                    {item.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  {new Date(item.createdAt).toLocaleString()}
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
                  No emails sent yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
