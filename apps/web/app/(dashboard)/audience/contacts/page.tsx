import React from "react";
import { serverFetch } from "../../../../lib/api/server";
import type { ContactsResponseT } from "../../../../types/contacts";
import { ContactsTable } from "@/components/pages/audience/contacts/contacts-table";
import { PageHeader } from "../../../../components/ui/PageHeader";

export const metadata = {
  title: "Contacts | Olynex",
};

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = Number(resolvedParams.page) || 1;
  const search = (resolvedParams.search as string) || "";

  const res = await serverFetch<ContactsResponseT>(
    `/contacts?page=${page}&search=${search}`,
    {
      cache: "no-store",
    },
  );

  return (
    <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-6 pb-8">
      <PageHeader
        title="Contacts"
        description="Manage subscribers, segmentation attributes, and import history."
      />

      <ContactsTable
        contacts={res.data || []}
        meta={res.meta || { total: 0, page: 1, limit: 10, totalPages: 1 }}
      />
    </div>
  );
}
