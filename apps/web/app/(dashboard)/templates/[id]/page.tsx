import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, LayoutTemplate, FileText, Calendar, Clock } from 'lucide-react';
import { Badge } from '@repo/ui/components/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@repo/ui/components/tabs';
import { serverFetch } from '../../../../lib/api/server';
import { TemplateHeaderActions } from './components/template-header-actions';
import type { Template } from '../types';
import { TEMPLATE_STATUS_COLORS } from '../utils';


export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let template: Template | null = null;

  try {
    template = await serverFetch<Template>(`/templates/${id}`, { cache: 'no-store' });
  } catch {
    notFound();
  }

  if (!template) notFound();

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Back + Actions */}
      <div className="flex items-center justify-between">
        <Link
          href="/templates"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Templates
        </Link>
        <TemplateHeaderActions template={template} />
      </div>

      {/* Summary Card */}
      <Card className="shadow-xs border bg-card">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-primary/10 text-primary mt-0.5">
                {template.type === 'HTML' ? (
                  <FileText className="h-6 w-6" />
                ) : (
                  <LayoutTemplate className="h-6 w-6" />
                )}
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-2xl font-bold tracking-tight">
                    {template.name}
                  </CardTitle>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${TEMPLATE_STATUS_COLORS[template.status] || ''}`}
                  >
                    {template.status}
                  </span>
                  <Badge variant="outline" className="text-[11px]">
                    {template.type}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Subject: <span className="text-foreground font-medium">{template.subject}</span>
                </p>
                {template.previewText && (
                  <p className="text-xs text-muted-foreground italic">{template.previewText}</p>
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0 pb-4 border-t">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 text-xs">
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Created
              </span>
              <span className="text-foreground font-semibold">
                {new Date(template.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                Last Updated
              </span>
              <span className="text-foreground font-semibold">
                {new Date(template.updatedAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content Tabs */}
      <Tabs defaultValue="preview" className="w-full">
        <TabsList className="grid w-full max-w-xs grid-cols-2">
          <TabsTrigger value="preview" className="text-xs gap-1.5">
            Preview
          </TabsTrigger>
          <TabsTrigger value="html" className="text-xs gap-1.5">
            HTML Source
          </TabsTrigger>
        </TabsList>

        {/* Preview Tab */}
        <TabsContent value="preview" className="mt-4">
          <Card className="shadow-xs border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Email Preview</CardTitle>
                <span className="text-xs text-muted-foreground">
                  Max width: 680px (standard email client)
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0 border-t overflow-hidden rounded-b-lg bg-slate-100 dark:bg-slate-900">
              <div className="flex justify-center p-4">
                <div
                  className="bg-white rounded-md shadow-lg overflow-hidden w-full"
                  style={{ maxWidth: '680px' }}
                >
                  {template.content ? (
                    <iframe
                      srcDoc={template.content}
                      title={`Preview: ${template.name}`}
                      className="w-full border-0"
                      style={{ minHeight: '500px' }}
                      sandbox="allow-same-origin"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-48 text-sm text-slate-400">
                      No content available
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* HTML Source Tab */}
        <TabsContent value="html" className="mt-4">
          <Card className="shadow-xs border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">HTML Source</CardTitle>
            </CardHeader>
            <CardContent className="p-0 border-t">
              <div className="bg-slate-950 rounded-b-lg p-4 overflow-auto max-h-[600px]">
                <pre className="text-xs font-mono text-slate-200 whitespace-pre-wrap break-all">
                  {template.content || '<!-- No HTML content -->'}
                </pre>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
