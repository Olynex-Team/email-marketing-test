import React from 'react';
import { serverFetch } from '../../../../../../lib/api/server';
import type { Contact } from '../../types';
import { ContactForm } from '../../components/contact-form';
import { notFound } from 'next/navigation';

export const metadata = {
  title: 'Edit Contact | Olynex',
};

export default async function EditContactPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  
  let contact;
  try {
    contact = await serverFetch<Contact>(`/contacts/${id}`, {
      tags: [`contact-${id}`],
    });
  } catch {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Edit Contact</h1>
        <p className="text-muted-foreground">
          Update subscriber information.
        </p>
      </div>

      <div className="mt-4">
        <ContactForm initialData={contact} />
      </div>
    </div>
  );
}
