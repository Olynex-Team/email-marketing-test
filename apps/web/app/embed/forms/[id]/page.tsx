import React from 'react';
import type { Metadata } from 'next';
import { getPublicForm } from '../../../../lib/actions/forms';
import { PublicFormRenderer } from '../../../../components/forms/public-form-renderer';
import { AlertCircle } from 'lucide-react';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const res = await getPublicForm(id);

  if (!res.success || !res.data) {
    return {
      title: 'Form Unavailable',
    };
  }

  return {
    title: res.data.name,
  };
}

export default async function EmbedFormPage({ params }: PageProps) {
  const { id } = await params;
  const res = await getPublicForm(id);

  if (!res.success || !res.data) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center text-sm text-muted-foreground border rounded-lg bg-card/50">
        <AlertCircle className="h-5 w-5 text-destructive mb-2" />
        <p className="font-medium text-foreground">Form Unavailable</p>
        <p className="mt-1">
          {res.error || 'This form is inactive or no longer available.'}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full p-2 bg-transparent">
      <PublicFormRenderer form={res.data} embed={true} />
    </div>
  );
}
