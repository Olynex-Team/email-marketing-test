import React from "react";
import { notFound } from "next/navigation";
import { LayoutTemplate, FileText, Calendar, Clock } from "lucide-react";
import { Badge } from "@repo/ui/components/badge";
import { Card } from "@repo/ui/components/card";
import { PageHeader } from "../../../../components/ui/PageHeader";
import { StatusBadge } from "../../../../components/ui/StatusBadge";
import { serverFetch } from "../../../../lib/api/server";
import { TemplateHeaderActions } from "./components/template-header-actions";
import { TemplateEditor } from "./components/template-editor";
import type { Template } from "../types";

export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let template: Template | null = null;

  try {
    template = await serverFetch<Template>(`/templates/${id}`, {
      cache: "no-store",
    });
  } catch {
    notFound();
  }

  if (!template) notFound();

  return (
    <div className="flex flex-col gap-6 w-full pb-10">
      <PageHeader
        backHref="/templates"
        backLabel="Back to Templates"
        title={template.name}
        description={`Template ID: ${template.id}`}
        badge={
          <div className="flex items-center gap-2">
            <StatusBadge status={template.status} />
            <Badge variant="outline">{template.type}</Badge>
          </div>
        }
        actions={<TemplateHeaderActions template={template} />}
      />

      {/* Template Metadata Strip */}
      <Card className="shadow-xs border border-border bg-card px-6 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              {template.type === "HTML" ? (
                <FileText className="h-5 w-5" />
              ) : (
                <LayoutTemplate className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Editor Format</p>
              <p className="text-base font-medium text-foreground">
                {template.type === "BUILDER"
                  ? "Visual Email Studio"
                  : "Custom HTML Source"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Created
              </span>
              <span className="text-foreground font-medium text-sm tabular-nums">
                {new Date(template.createdAt).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Updated
              </span>
              <span className="text-foreground font-medium text-sm tabular-nums">
                {new Date(template.updatedAt).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Interactive Template Editor */}
      <TemplateEditor template={template} />
    </div>
  );
}
