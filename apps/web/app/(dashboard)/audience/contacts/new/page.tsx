import React from 'react';
import { ContactForm } from '../components/contact-form';

export const metadata = {
  title: 'Add Contact | Olynex',
};

export default function NewContactPage() {
  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Add Contact</h1>
        <p className="text-muted-foreground">
          Create a new subscriber manually.
        </p>
      </div>

      <div className="mt-4">
        <ContactForm />
      </div>
    </div>
  );
}
