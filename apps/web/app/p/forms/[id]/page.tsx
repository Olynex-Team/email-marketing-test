import React from 'react';
import type { Metadata } from 'next';
import { getPublicForm } from '../../../../lib/actions/forms';
import { PublicFormRenderer } from '../../../../components/forms/public-form-renderer';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@repo/ui/components/card';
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
      description: 'The requested form could not be found or is inactive.',
    };
  }

  return {
    title: `${res.data.name} | Signup Form`,
    description: res.data.description || 'Subscribe to get our latest updates.',
  };
}

export default async function PublicFormPage({ params }: PageProps) {
  const { id } = await params;
  const res = await getPublicForm(id);

  if (!res.success || !res.data) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
        <Card className="w-full max-w-md border shadow-md text-center p-6 bg-card">
          <div className="flex justify-center mb-3">
            <div className="rounded-full bg-destructive/10 p-3 text-destructive">
              <AlertCircle className="h-6 w-6" />
            </div>
          </div>
          <CardHeader className="p-0">
            <CardTitle className="text-lg font-semibold">
              Form Unavailable
            </CardTitle>
            <CardDescription className="text-base mt-1.5 text-muted-foreground">
              {res.error ||
                'This form does not exist, has been deleted, or is not currently accepting submissions.'}
            </CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-6 bg-gradient-to-b from-background via-muted/20 to-muted/40">
      <div className="w-full flex justify-center">
        <PublicFormRenderer form={res.data} embed={false} />
      </div>
      <footer className="mt-8 text-center text-sm text-muted-foreground">
        Powered by <span className="font-medium text-foreground">Olynex</span>
      </footer>
    </main>
  );
}
