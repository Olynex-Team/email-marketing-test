import React from "react";
import { getSenderIdentities } from "../../../../lib/actions/sender-identities";
import { SenderManager } from "../../../../components/pages/settings/sender-identities/sender-manager";
import type { SenderIdentitiesResponseT } from "../../../../types/sender-identities";

export const metadata = {
  title: "Sender Identities | Settings | Olynex",
  description:
    "Manage verified From and Reply-To email identities for campaigns.",
};

export default async function SenderIdentitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = Number(resolvedParams.page) || 1;
  const limit = Number(resolvedParams.limit) || 50;
  const search = (resolvedParams.search as string) || "";
  const status = (resolvedParams.status as string) || undefined;
  const providerId = (resolvedParams.providerId as string) || undefined;

  const res = await getSenderIdentities({
    page,
    limit,
    search: search || undefined,
    status: status as any,
    providerId: providerId || undefined,
  });

  const data: SenderIdentitiesResponseT = (res.success && res.data) || {
    items: [],
    total: 0,
    page: 1,
    limit: 50,
    totalPages: 1,
  };

  return <SenderManager initialData={data} />;
}
