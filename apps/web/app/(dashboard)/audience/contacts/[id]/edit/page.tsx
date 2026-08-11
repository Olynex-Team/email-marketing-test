import { serverFetch } from '../../../../../../lib/api/server';
import { notFound } from 'next/navigation';
import { ContactT } from '@/types/contacts';
import { ContactForm } from '@/components/pages/audience/contacts/contact-form';

export const metadata = {
  title: 'Edit ContactT | Olynex',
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
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Edit ContactT</h1>
        <p className="text-muted-foreground">Update subscriber information.</p>
      </div>

      <div className="mt-4">
        <ContactForm initialData={contact} />
      </div>
    </div>
  );
}
