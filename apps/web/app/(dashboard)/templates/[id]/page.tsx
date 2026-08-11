import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  LayoutTemplate,
  FileText,
  Calendar,
  Clock,
} from "lucide-react";
import { Badge } from "@repo/ui/components/badge";
import { Card, CardHeader, CardTitle } from "@repo/ui/components/card";
import { serverFetch } from "../../../../lib/api/server";
import { TemplateHeaderActions } from "./components/template-header-actions";
import { TemplateEditor } from "./components/template-editor";
import type { Template } from "../types";
import { TEMPLATE_STATUS_COLORS } from "../utils";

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
      {/* Back Link + Top Header Actions */}
      <div className="flex items-center justify-between">
        <Link
          href="/templates"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Templates
        </Link>
        <TemplateHeaderActions template={template} />
      </div>

      {/* Summary Header Card */}
      <Card className="shadow-xs border bg-card">
        <CardHeader className="pb-4 pt-5 px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-lg bg-primary/10 text-primary mt-0.5">
                {template.type === "HTML" ? (
                  <FileText className="h-6 w-6" />
                ) : (
                  <LayoutTemplate className="h-6 w-6" />
                )}
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-xl font-bold tracking-tight">
                    {template.name}
                  </CardTitle>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${TEMPLATE_STATUS_COLORS[template.status] || ""}`}
                  >
                    {template.status}
                  </span>
                  <Badge variant="outline" className="text-[11px]">
                    {template.type}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  ID:{" "}
                  <span className="font-mono text-[11px]">{template.id}</span>
                </p>
              </div>
            </div>

            {/* Timestamps */}
            <div className="flex items-center gap-4 text-sm text-muted-foreground pt-2 sm:pt-0 border-t sm:border-t-0">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Created
                </span>
                <span className="text-foreground font-medium text-[11px]">
                  {new Date(template.createdAt).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Updated
                </span>
                <span className="text-foreground font-medium text-[11px]">
                  {new Date(template.updatedAt).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Interactive Template Editor */}
      <TemplateEditor template={template} />
    </div>
  );
}
