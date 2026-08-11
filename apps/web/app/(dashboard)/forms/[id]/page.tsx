import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  FormInput,
  Users,
  ListFilter,
  Sliders,
  Eye,
  Code2,
} from "lucide-react";
import { Badge } from "@repo/ui/components/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@repo/ui/components/card";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@repo/ui/components/tabs";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@repo/ui/components/table";
import { FormHeaderActions } from "./components/form-header-actions";
import { FormEmbedSnippet } from "./components/form-embed-snippet";
import { FormPreview } from "../components/form-preview";
import { serverFetch } from "../../../../lib/api/server";
import type { Form } from "../types";

export default async function FormDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let form: Form | null = null;

  try {
    form = await serverFetch<Form>(`/forms/${id}`, {
      cache: "no-store",
    });
  } catch {
    notFound();
  }

  if (!form) {
    notFound();
  }

  const enabledFields = (form.fields || [])
    .filter((f) => f.enabled)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Back Link & Top Bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/forms"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Web Forms</span>
        </Link>
        <FormHeaderActions form={form} />
      </div>

      {/* Main Form Info Card */}
      <Card className="shadow-xs border bg-card">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-primary/10 text-primary mt-0.5">
                <FormInput className="h-6 w-6" />
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-2xl font-bold tracking-tight">
                    {form.name}
                  </CardTitle>
                  <Badge
                    variant={form.status === "ACTIVE" ? "default" : "secondary"}
                    className="text-sm font-semibold"
                  >
                    {form.status}
                  </Badge>
                </div>
                {form.description && (
                  <p className="text-sm text-muted-foreground">
                    {form.description}
                  </p>
                )}
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="flex items-center gap-4 bg-muted/30 p-3 rounded-lg border self-start sm:self-auto">
              <div className="flex flex-col items-center px-2">
                <span className="text-sm text-muted-foreground">
                  Submissions
                </span>
                <span className="text-lg font-bold text-foreground flex items-center gap-1">
                  <Users className="h-4 w-4 text-primary" />
                  {form.submissions || 0}
                </span>
              </div>
              <div className="h-8 w-px bg-border" />
              <div className="flex flex-col items-center px-2">
                <span className="text-sm text-muted-foreground">
                  Active Fields
                </span>
                <span className="text-lg font-bold text-foreground">
                  {enabledFields.length}
                </span>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0 pb-4 border-t">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 text-sm">
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Target List
              </span>
              {form.list ? (
                <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                  <ListFilter className="h-3.5 w-3.5 text-primary" />
                  {form.list.name}
                </span>
              ) : (
                <span className="text-muted-foreground/60 italic">None</span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Auto-Assigned Tags
              </span>
              {form.tagObjects && form.tagObjects.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {form.tagObjects.map((tag) => (
                    <Badge
                      key={tag.id}
                      variant="outline"
                      className="text-[10px] py-0 px-1.5 gap-1 font-normal"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: tag.color || "#3b82f6" }}
                      />
                      <span>{tag.name}</span>
                    </Badge>
                  ))}
                </div>
              ) : (
                <span className="text-muted-foreground/60 italic">None</span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Created Date
              </span>
              <span className="text-foreground">
                {new Date(form.createdAt).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Details Tabs */}
      <Tabs defaultValue="embed" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="embed" className="gap-1.5 text-sm">
            <Code2 className="h-3.5 w-3.5" />
            <span>Embed Code</span>
          </TabsTrigger>
          <TabsTrigger value="fields" className="gap-1.5 text-sm">
            <Sliders className="h-3.5 w-3.5" />
            <span>Fields ({form.fields?.length || 0})</span>
          </TabsTrigger>
          <TabsTrigger value="preview" className="gap-1.5 text-sm">
            <Eye className="h-3.5 w-3.5" />
            <span>Live Preview</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Embed Code */}
        <TabsContent value="embed" className="mt-4">
          <FormEmbedSnippet form={form} />
        </TabsContent>

        {/* Tab 2: Configured Fields */}
        <TabsContent value="fields" className="mt-4">
          <Card className="shadow-xs border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                Configured Form Inputs
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-sm font-semibold">
                      Order
                    </TableHead>
                    <TableHead className="text-sm font-semibold">
                      Field Key
                    </TableHead>
                    <TableHead className="text-sm font-semibold">
                      Display Label
                    </TableHead>
                    <TableHead className="text-sm font-semibold">
                      Placeholder
                    </TableHead>
                    <TableHead className="text-sm font-semibold">
                      Required
                    </TableHead>
                    <TableHead className="text-sm font-semibold">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...(form.fields || [])]
                    .sort((a, b) => a.order - b.order)
                    .map((field, idx) => (
                      <TableRow key={field.id}>
                        <TableCell className="text-sm font-mono text-muted-foreground">
                          #{idx + 1}
                        </TableCell>
                        <TableCell className="text-sm font-semibold font-mono">
                          {field.fieldKey}
                        </TableCell>
                        <TableCell className="text-sm font-medium">
                          {field.label}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {field.placeholder || "-"}
                        </TableCell>
                        <TableCell>
                          {field.required ? (
                            <Badge
                              variant="default"
                              className="text-[10px] py-0 px-1.5"
                            >
                              Required
                            </Badge>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              Optional
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          {field.enabled ? (
                            <Badge
                              variant="secondary"
                              className="text-[10px] py-0 px-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                            >
                              Enabled
                            </Badge>
                          ) : (
                            <span className="text-sm text-muted-foreground/60 italic">
                              Disabled
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Live Interactive Preview */}
        <TabsContent value="preview" className="mt-4">
          <FormPreview
            name={form.name}
            description={form.description}
            fields={form.fields || []}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
