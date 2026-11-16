import { serverFetch } from "../../../../../../lib/api/server";
import { notFound } from "next/navigation";
import { ContactT } from "@/types/contacts";
import { ContactForm } from "@/components/pages/audience/contacts/contact-form";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = {
  title: "Edit Contact | Olynex",
};

export default async function EditContactPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let contact;
  try {
    contact = await serverFetch<ContactT>(`/contacts/${id}`, {
      tags: [`contact-${id}`],
    });
  } catch {
    notFound();
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-10">
      <PageHeader
        backHref={`/audience/contacts/${id}`}
        backLabel="Back to Contact"
        title="Edit Contact"
        description="Update subscriber information."
      />

      <ContactForm initialData={contact} />
    </div>
  );
}
