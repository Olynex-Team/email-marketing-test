import React from "react";
import { getEmailProviders } from "../../../../lib/actions/email-providers";
import { ProviderManager } from "../../../../components/pages/settings/email-providers/provider-manager";
import type { EmailProvidersResponseT } from "../../../../types/email-providers";

export const metadata = {
  title: "Email Providers | Settings | Olynex",
  description: "Manage email transport infrastructure (AWS SES, SMTP).",
};

export default async function EmailProvidersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = Number(resolvedParams.page) || 1;
  const limit = Number(resolvedParams.limit) || 50;
  const search = (resolvedParams.search as string) || "";
  const status = (resolvedParams.status as string) || undefined;
  const type = (resolvedParams.type as string) || undefined;

  const res = await getEmailProviders({
    page,
    limit,
    search: search || undefined,
    status: status as any,
    type: type as any,
  });

  const data: EmailProvidersResponseT = (res.success && res.data) || {
    items: [],
    total: 0,
    page: 1,
    limit: 50,
    totalPages: 1,
  };

  return <ProviderManager initialData={data} />;
}
