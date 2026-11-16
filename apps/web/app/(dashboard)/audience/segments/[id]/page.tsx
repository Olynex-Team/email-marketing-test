import React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Users, Calendar, Filter, Layers } from "lucide-react";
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
import { SegmentHeaderActions } from "../../../../../components/pages/audience/segments/segment-header-actions";
import { SegmentRulesTab } from "../../../../../components/pages/audience/segments/segment-rules-tab";
import { SegmentContactsTab } from "../../../../../components/pages/audience/segments/segment-contacts-tab";
import type {
  SegmentT,
  SegmentContactsResponseT,
} from "../../../../../types/segments";

export const metadata = {
  title: "Segment Details | Olynex",
};

export default async function SegmentDetailsPage({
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

  let segment: SegmentT | null = null;
  let contactsRes: SegmentContactsResponseT = {
    data: [],
    meta: { total: 0, page: 1, limit: 10, totalPages: 1 },
  };

  try {
    const [segmentData, contactsData] = await Promise.all([
      serverFetch<SegmentT>(`/segments/${id}`, { cache: "no-store" }),
      serverFetch<SegmentContactsResponseT>(
        `/segments/${id}/contacts?page=${page}&search=${encodeURIComponent(search)}`,
        { cache: "no-store" },
      ),
    ]);

    segment = segmentData;
    contactsRes = contactsData;
  } catch {
    notFound();
  }

  if (!segment) {
    notFound();
  }

  const conditionCount = segment.rules?.conditions?.length || 0;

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
          <Link href="/audience/segments">
            <ChevronLeft className="h-4 w-4" />
            Back to Segments
          </Link>
        </Button>
      </div>

      {/* Segment Header Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-3">
              <Layers className="h-6 w-6 text-primary shrink-0" />
              <CardTitle className="text-2xl font-bold tracking-tight">
                {segment.name}
              </CardTitle>
              <Badge
                variant={segment.status === "ACTIVE" ? "default" : "secondary"}
              >
                {segment.status}
              </Badge>
            </div>
            {segment.description && (
              <CardDescription className="text-base mt-1 max-w-2xl">
                {segment.description}
              </CardDescription>
            )}
          </div>

          <SegmentHeaderActions segment={segment} />
        </CardHeader>

        <CardContent className="pt-0">
          <div className="flex flex-wrap items-center gap-6 text-base text-muted-foreground border-t pt-4">
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-foreground/70" />
              <span className="font-semibold text-foreground">
                {segment.totalContacts ?? contactsRes.meta.total}
              </span>
              <span>matching contacts</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="h-4 w-4 text-foreground/70" />
              <span>
                {conditionCount} rule{" "}
                {conditionCount === 1 ? "condition" : "conditions"} (
                {segment.rules?.matchType || "AND"})
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-foreground/70" />
              <span>
                Created on{" "}
                {new Date(segment.createdAt).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs Section: Rules & Matching Contacts */}
      <Tabs defaultValue="rules" className="w-full">
        <TabsList className="grid w-full max-w-xs grid-cols-2">
          <TabsTrigger value="rules" className="flex items-center gap-1.5">
            <Filter className="h-4 w-4" />
            <span>Rules</span>
          </TabsTrigger>
          <TabsTrigger value="contacts" className="flex items-center gap-1.5">
            <Users className="h-4 w-4" />
            <span>Contacts</span>
            <span className="ml-1 rounded-full bg-muted-foreground/15 px-1.5 py-0.5 text-xs font-semibold tabular-nums">
              {contactsRes.meta.total}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="mt-4">
          <SegmentRulesTab segment={segment} />
        </TabsContent>

        <TabsContent value="contacts" className="mt-4">
          <SegmentContactsTab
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
      </Tabs>
    </div>
  );
}
