import { ContactForm } from "@/components/pages/audience/contacts/contact-form";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = {
  title: "Add Contact | Olynex",
};

export default function NewContactPage() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-10">
      <PageHeader
        backHref="/audience/contacts"
        backLabel="Back to Contacts"
        title="Add Contact"
        description="Create a new subscriber manually."
      />

      <ContactForm />
    </div>
  );
}
