import React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  Users,
  Calendar,
  Activity,
  Tag as TagIcon,
} from "lucide-react";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@repo/ui/components/card";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@repo/ui/components/tabs";
import { serverFetch } from "../../../../../lib/api/server";
import { EmptyState } from "../../../../../components/ui/EmptyState";
import { TagContactsTab } from "../../../../../components/pages/audience/tags/tag-contacts-tab";
import { TagHeaderActions } from "../../../../../components/pages/audience/tags/tag-header-actions";
import type { TagT, TagContactsResponseT } from "../../../../../types/tags";

export const metadata = {
  title: "Tag Details | Olynex",
};

export default async function TagDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const page = Number(resolvedSearchParams.page) || 1;
  const search = (resolvedSearchParams.search as string) || "";

  let tag: TagT | null = null;
  let contactsRes: TagContactsResponseT = {
    data: [],
    meta: { total: 0, page: 1, limit: 10, totalPages: 1 },
  };

  try {
    const [tagData, contactsData] = await Promise.all([
      serverFetch<TagT>(`/tags/${id}`, { cache: "no-store" }),
      serverFetch<TagContactsResponseT>(
        `/tags/${id}/contacts?page=${page}&search=${encodeURIComponent(search)}`,
        { cache: "no-store" },
      ),
    ]);

    tag = tagData;
    contactsRes = contactsData;
  } catch {
    notFound();
  }

  if (!tag) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-6xl">
      {/* Back button & Breadcrumb */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="gap-1 -ml-2 text-muted-foreground"
        >
          <Link href="/audience/tags">
            <ChevronLeft className="h-4 w-4" />
            Back to Tags
          </Link>
        </Button>
      </div>

      {/* Tag Header Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-3">
              <span
                className="h-4 w-4 rounded-full shrink-0 shadow-xs"
                style={{ backgroundColor: tag.color || "#3B82F6" }}
              />
              <CardTitle className="text-2xl font-bold tracking-tight">
                {tag.name}
              </CardTitle>
              <Badge
                variant={tag.status === "ACTIVE" ? "default" : "secondary"}
              >
                {tag.status}
              </Badge>
            </div>
            <CardDescription className="text-base flex items-center gap-2">
              <span className="font-mono text-sm px-2 py-0.5 rounded-md border bg-muted/40 inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: tag.color || "#3B82F6" }}
                />
                {tag.color}
              </span>
              <span>Tag identifier</span>
            </CardDescription>
          </div>

          <TagHeaderActions tag={tag} />
        </CardHeader>

        <CardContent className="pt-0">
          <div className="flex flex-wrap items-center gap-6 text-base text-muted-foreground border-t pt-4">
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-foreground/70" />
              <span className="font-semibold text-foreground">
                {tag._count?.contacts ?? contactsRes.meta.total}
              </span>
              <span>tagged contacts</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-foreground/70" />
              <span>
                Created on{" "}
                {new Date(tag.createdAt).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs Section: Contacts & Activity (Future) */}
      <Tabs defaultValue="contacts" className="w-full">
        <TabsList className="grid w-full max-w-xs grid-cols-2">
          <TabsTrigger value="contacts" className="flex items-center gap-1.5">
            <Users className="h-4 w-4" />
            <span>Contacts</span>
            <span className="ml-1 rounded-full bg-muted-foreground/15 px-1.5 py-0.2 text-[11px] font-semibold">
              {contactsRes.meta.total}
            </span>
          </TabsTrigger>
          <TabsTrigger value="activity" className="flex items-center gap-1.5">
            <Activity className="h-4 w-4" />
            <span>Activity</span>
            <Badge
              variant="outline"
              className="ml-0.5 text-[9px] uppercase px-1 py-0 font-normal"
            >
              Future
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="mt-4">
          <TagContactsTab
            tagId={tag.id}
            contacts={contactsRes.data || []}
            meta={
              contactsRes.meta || {
                total: 0,
                page: 1,
                limit: 10,
                totalPages: 1,
              }
            }
          />
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <Card className="p-8 text-center">
            <EmptyState
              title="Tag Activity Log (Future Milestone)"
              description="Historical tag assignments, automated triggers, and audience changes for this tag will be displayed here in a future release."
              icon={TagIcon}
            />
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
