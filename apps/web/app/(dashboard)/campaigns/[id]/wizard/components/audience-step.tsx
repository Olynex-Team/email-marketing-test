"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Users,
  List as ListIcon,
  Tag as TagIcon,
  Layers,
  RefreshCw,
  Eye,
  Check,
  Search,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertCircle,
  Clock,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Badge } from "@repo/ui/components/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@repo/ui/components/card";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@repo/ui/components/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@repo/ui/components/dialog";
import { Skeleton } from "@repo/ui/components/skeleton";
import { toast } from "@repo/ui/hooks/use-toast";
import {
  getCampaignAudience,
  updateCampaignAudience,
  previewCampaignAudience,
  refreshCampaignAudience,
} from "../../../../../../lib/actions/campaigns";
import type {
  Campaign,
  CampaignAudienceData,
  AudienceDefinition,
  AudiencePreviewResponse,
} from "../../../types";

interface AudienceStepProps {
  campaign: Campaign;
  onNextStep: () => void;
  onPrevStep: () => void;
}

export function AudienceStep({
  campaign,
  onNextStep,
  onPrevStep,
}: AudienceStepProps) {
  const [data, setData] = useState<CampaignAudienceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Audience selection state
  const [selectedListIds, setSelectedListIds] = useState<string[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [selectedSegmentIds, setSelectedSegmentIds] = useState<string[]>([]);
  const [exclusionListIds, setExclusionListIds] = useState<string[]>([]);
  const [exclusionTagIds, setExclusionTagIds] = useState<string[]>([]);
  const [exclusionSegmentIds, setExclusionSegmentIds] = useState<string[]>([]);
  const [showExclusions, setShowExclusions] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Search filters within tabs
  const [listSearch, setListSearch] = useState("");
  const [tagSearch, setTagSearch] = useState("");
  const [segmentSearch, setSegmentSearch] = useState("");

  // Preview modal state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSearch, setPreviewSearch] = useState("");
  const [previewPage, setPreviewPage] = useState(1);
  const [previewData, setPreviewData] =
    useState<AudiencePreviewResponse | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const isLocked = campaign.status !== "DRAFT" && campaign.status !== "READY";

  // Load audience on mount
  useEffect(() => {
    async function load() {
      setIsLoading(true);
      try {
        const res = await getCampaignAudience(campaign.id);
        if (res.success && res.data) {
          setData(res.data);
          const aud = res.data.audience;
          setSelectedListIds(aud?.listIds || []);
          setSelectedTagIds(aud?.tagIds || []);
          setSelectedSegmentIds(aud?.segmentIds || []);
          const excLists = aud?.exclusionListIds || [];
          const excTags = aud?.exclusionTagIds || [];
          const excSegments = aud?.exclusionSegmentIds || [];
          setExclusionListIds(excLists);
          setExclusionTagIds(excTags);
          setExclusionSegmentIds(excSegments);
          if (excLists.length + excTags.length + excSegments.length > 0) {
            setShowExclusions(true);
          }
        } else {
          toast.error(res.error || "Failed to load campaign audience data.");
        }
      } catch {
        toast.error("An unexpected error occurred while loading audience.");
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [campaign.id]);

  // Handle list toggle
  const toggleList = (id: string) => {
    if (isLocked) return;
    setHasChanges(true);
    setSelectedListIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // Handle tag toggle
  const toggleTag = (id: string) => {
    if (isLocked) return;
    setHasChanges(true);
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // Handle segment toggle
  const toggleSegment = (id: string) => {
    if (isLocked) return;
    setHasChanges(true);
    setSelectedSegmentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // Select all / deselect all helpers
  const toggleAllLists = () => {
    if (isLocked || !data) return;
    setHasChanges(true);
    if (selectedListIds.length === data.options.lists.length) {
      setSelectedListIds([]);
    } else {
      setSelectedListIds(data.options.lists.map((l) => l.id));
    }
  };

  const toggleAllTags = () => {
    if (isLocked || !data) return;
    setHasChanges(true);
    if (selectedTagIds.length === data.options.tags.length) {
      setSelectedTagIds([]);
    } else {
      setSelectedTagIds(data.options.tags.map((t) => t.id));
    }
  };

  const toggleAllSegments = () => {
    if (isLocked || !data) return;
    setHasChanges(true);
    if (selectedSegmentIds.length === data.options.segments.length) {
      setSelectedSegmentIds([]);
    } else {
      setSelectedSegmentIds(data.options.segments.map((s) => s.id));
    }
  };

  // Total sources count
  const totalSourcesSelected =
    selectedListIds.length + selectedTagIds.length + selectedSegmentIds.length;

  // Filtered options
  const filteredLists = useMemo(() => {
    if (!data?.options.lists) return [];
    if (!listSearch.trim()) return data.options.lists;
    return data.options.lists.filter((l) =>
      l.name.toLowerCase().includes(listSearch.toLowerCase()),
    );
  }, [data?.options.lists, listSearch]);

  const filteredTags = useMemo(() => {
    if (!data?.options.tags) return [];
    if (!tagSearch.trim()) return data.options.tags;
    return data.options.tags.filter((t) =>
      t.name.toLowerCase().includes(tagSearch.toLowerCase()),
    );
  }, [data?.options.tags, tagSearch]);

  const filteredSegments = useMemo(() => {
    if (!data?.options.segments) return [];
    if (!segmentSearch.trim()) return data.options.segments;
    return data.options.segments.filter((s) =>
      s.name.toLowerCase().includes(segmentSearch.toLowerCase()),
    );
  }, [data?.options.segments, segmentSearch]);

  // Save audience
  const handleSaveAudience = async (proceedToNext = false) => {
    if (totalSourcesSelected === 0) {
      toast.error(
        "Please select at least one audience source (List, Tag, or Segment).",
      );
      return false;
    }

    setIsSaving(true);
    try {
      const payload: AudienceDefinition = {
        listIds: selectedListIds,
        tagIds: selectedTagIds,
        segmentIds: selectedSegmentIds,
        exclusionListIds,
        exclusionTagIds,
        exclusionSegmentIds,
      };

      const res = await updateCampaignAudience(campaign.id, payload);
      if (!res.success) {
        toast.error(res.error || "Failed to update campaign audience.");
        return false;
      }

      setHasChanges(false);
      if (data && res.data) {
        setData({
          ...data,
          audience: res.data.audience,
          audienceSnapshot: res.data.audienceSnapshot,
          recipientCount: res.data.recipientCount,
        });
      }

      toast.success(
        `Audience snapshot updated: ${res.data?.recipientCount ?? 0} unique recipients resolved.`,
      );

      if (proceedToNext) {
        onNextStep();
      }
      return true;
    } catch {
      toast.error("An unexpected error occurred.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  // Refresh audience snapshot
  const handleRefreshAudience = async () => {
    if (isLocked) return;
    setIsRefreshing(true);
    try {
      const res = await refreshCampaignAudience(campaign.id);
      if (!res.success) {
        toast.error(res.error || "Failed to refresh audience snapshot.");
        return;
      }

      if (data && res.data) {
        setData({
          ...data,
          audienceSnapshot: res.data.audienceSnapshot,
          recipientCount: res.data.recipientCount,
        });
      }

      toast.success(
        `Audience snapshot refreshed: ${res.data?.recipientCount ?? 0} recipients.`,
      );
    } catch {
      toast.error("An unexpected error occurred while refreshing audience.");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Fetch preview contacts
  const fetchPreview = async (page = 1, search = "") => {
    setIsPreviewLoading(true);
    try {
      const res = await previewCampaignAudience(campaign.id, {
        listIds: selectedListIds,
        tagIds: selectedTagIds,
        segmentIds: selectedSegmentIds,
        exclusionListIds,
        exclusionTagIds,
        exclusionSegmentIds,
        page,
        limit: 10,
        search: search.trim() || undefined,
      });

      if (res.success && res.data) {
        setPreviewData(res.data);
      } else {
        toast.error(res.error || "Failed to fetch audience preview.");
      }
    } catch {
      toast.error("An error occurred loading the preview.");
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const totalExclusionsSelected =
    exclusionListIds.length +
    exclusionTagIds.length +
    exclusionSegmentIds.length;

  const toggleExclusionId = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
  ) => {
    if (isLocked) return;
    setter((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setHasChanges(true);
  };

  // Trigger preview modal
  const handleOpenPreview = () => {
    if (totalSourcesSelected === 0) {
      toast.error("Please select at least one source before previewing.");
      return;
    }
    setPreviewPage(1);
    setPreviewSearch("");
    setPreviewOpen(true);
    fetchPreview(1, "");
  };

  if (isLoading) {
    return (
      <Card className="border shadow-xs">
        <CardHeader>
          <Skeleton className="h-6 w-48 mb-2" />
          <Skeleton className="h-4 w-96" />
        </CardHeader>
        <CardContent className="space-y-4 pt-2">
          <Skeleton className="h-24 w-full rounded-xl" />
          <div className="grid grid-cols-3 gap-4">
            <Skeleton className="h-40 rounded-lg" />
            <Skeleton className="h-40 rounded-lg" />
            <Skeleton className="h-40 rounded-lg" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const snapshot = data?.audienceSnapshot;

  return (
    <div className="flex flex-col gap-6">
      {/* LOCKED STATUS BANNER IF NOT DRAFT/READY */}
      {isLocked && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-900 dark:text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            Audience modification is locked because this campaign is in{" "}
            <strong>{campaign.status}</strong> status. Only{" "}
            <strong>DRAFT</strong> and <strong>READY</strong> campaigns allow
            audience changes.
          </span>
        </div>
      )}

      {/* TOP AUDIENCE SNAPSHOT HERO CARD */}
      <Card className="border shadow-xs bg-linear-to-br from-card to-muted/30">
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Left: Big Metric */}
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-primary/10 text-primary shrink-0">
                <Users className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    {data?.recipientCount ?? 0}
                  </span>
                  <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Resolved Recipients
                  </span>
                  {hasChanges && (
                    <Badge
                      variant="outline"
                      className="text-[10px] text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10 font-normal px-1.5 py-0"
                    >
                      Saved Snapshot
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {totalSourcesSelected > 0 ? (
                    <>
                      Targeting{" "}
                      <span className="font-medium text-foreground">
                        {selectedListIds.length} lists
                      </span>
                      ,{" "}
                      <span className="font-medium text-foreground">
                        {selectedTagIds.length} tags
                      </span>
                      , and{" "}
                      <span className="font-medium text-foreground">
                        {selectedSegmentIds.length} segments
                      </span>
                      {totalExclusionsSelected > 0 && (
                        <>
                          {" "}
                          <span className="text-destructive font-medium">
                            (excluding {totalExclusionsSelected} source
                            {totalExclusionsSelected === 1 ? "" : "s"})
                          </span>
                        </>
                      )}
                      .
                    </>
                  ) : (
                    "No audience sources selected yet."
                  )}
                </p>
                {hasChanges ? (
                  <div className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400 font-medium pt-0.5">
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span>
                      Audience selection changed — save or preview to
                      recalculate unique recipients.
                    </span>
                  </div>
                ) : (
                  snapshot?.resolvedAt && (
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-0.5">
                      <Clock className="h-3 w-3" />
                      <span>
                        Snapshot resolved:{" "}
                        {new Date(snapshot.resolvedAt).toLocaleString()}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2.5 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenPreview}
                disabled={totalSourcesSelected === 0}
                className="text-sm"
              >
                <Eye className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                Preview Audience
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleRefreshAudience}
                disabled={
                  isRefreshing || isLocked || totalSourcesSelected === 0
                }
                className="text-sm"
                title="Re-run contact resolution against current database"
              >
                {isRefreshing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                )}
                Refresh Snapshot
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AUDIENCE SOURCE SELECTION CARD */}
      <Card className="border shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg">Target Sources</CardTitle>
              <CardDescription className="text-sm">
                Select one or more sources. Contacts from all sources are
                merged, deduplicated, and filtered for active subscribers.
              </CardDescription>
            </div>
            {hasChanges && (
              <Badge variant="secondary" className="text-[11px] w-fit">
                Unsaved Audience Changes
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-2">
          <Tabs defaultValue="lists" className="w-full">
            <TabsList className="grid grid-cols-3 mb-5 max-w-md">
              <TabsTrigger
                value="lists"
                className="text-sm flex items-center gap-1.5"
              >
                <ListIcon className="h-3.5 w-3.5" />
                Lists
                {selectedListIds.length > 0 && (
                  <Badge
                    variant="default"
                    className="h-4.5 px-1.5 text-[10px] ml-1"
                  >
                    {selectedListIds.length}
                  </Badge>
                )}
              </TabsTrigger>

              <TabsTrigger
                value="tags"
                className="text-sm flex items-center gap-1.5"
              >
                <TagIcon className="h-3.5 w-3.5" />
                Tags
                {selectedTagIds.length > 0 && (
                  <Badge
                    variant="default"
                    className="h-4.5 px-1.5 text-[10px] ml-1"
                  >
                    {selectedTagIds.length}
                  </Badge>
                )}
              </TabsTrigger>

              <TabsTrigger
                value="segments"
                className="text-sm flex items-center gap-1.5"
              >
                <Layers className="h-3.5 w-3.5" />
                Segments
                {selectedSegmentIds.length > 0 && (
                  <Badge
                    variant="default"
                    className="h-4.5 px-1.5 text-[10px] ml-1"
                  >
                    {selectedSegmentIds.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: LISTS */}
            <TabsContent value="lists" className="space-y-4 m-0">
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search lists..."
                    value={listSearch}
                    onChange={(e) => setListSearch(e.target.value)}
                    className="h-8 pl-8 text-sm"
                  />
                </div>
                {data?.options.lists && data.options.lists.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleAllLists}
                    disabled={isLocked}
                    className="text-sm text-muted-foreground hover:text-foreground h-8"
                  >
                    {selectedListIds.length === data.options.lists.length
                      ? "Deselect All"
                      : "Select All Lists"}
                  </Button>
                )}
              </div>

              {filteredLists.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  {listSearch
                    ? "No lists match your search."
                    : "No active lists found."}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredLists.map((list) => {
                    const isSelected = selectedListIds.includes(list.id);
                    return (
                      <div
                        key={list.id}
                        onClick={() => toggleList(list.id)}
                        className={`flex items-start gap-3 p-3.5 rounded-lg border text-left cursor-pointer transition-all ${
                          isSelected
                            ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary"
                            : "hover:bg-muted/50 border-border"
                        } ${isLocked ? "pointer-events-none opacity-80" : ""}`}
                      >
                        <div
                          className={`h-4 w-4 rounded-sm border shrink-0 mt-0.5 flex items-center justify-center transition-colors ${
                            isSelected
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-muted-foreground/30 bg-background"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold truncate text-foreground">
                              {list.name}
                            </span>
                            <Badge
                              variant="outline"
                              className="text-[10px] shrink-0"
                            >
                              {list.totalContacts} contacts
                            </Badge>
                          </div>
                          {list.description && (
                            <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                              {list.description}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            {/* TAB 2: TAGS */}
            <TabsContent value="tags" className="space-y-4 m-0">
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search tags..."
                    value={tagSearch}
                    onChange={(e) => setTagSearch(e.target.value)}
                    className="h-8 pl-8 text-sm"
                  />
                </div>
                {data?.options.tags && data.options.tags.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleAllTags}
                    disabled={isLocked}
                    className="text-sm text-muted-foreground hover:text-foreground h-8"
                  >
                    {selectedTagIds.length === data.options.tags.length
                      ? "Deselect All"
                      : "Select All Tags"}
                  </Button>
                )}
              </div>

              {filteredTags.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  {tagSearch
                    ? "No tags match your search."
                    : "No active tags found."}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {filteredTags.map((tag) => {
                    const isSelected = selectedTagIds.includes(tag.id);
                    return (
                      <div
                        key={tag.id}
                        onClick={() => toggleTag(tag.id)}
                        className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                          isSelected
                            ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary"
                            : "hover:bg-muted/50 border-border"
                        } ${isLocked ? "pointer-events-none opacity-80" : ""}`}
                      >
                        <div
                          className={`h-4 w-4 rounded-sm border shrink-0 flex items-center justify-center transition-colors ${
                            isSelected
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-muted-foreground/30 bg-background"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </div>
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          {tag.color && (
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: tag.color }}
                            />
                          )}
                          <span className="text-sm font-medium truncate text-foreground flex-1">
                            {tag.name}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[10px] shrink-0"
                          >
                            {tag.totalContacts}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            {/* TAB 3: SEGMENTS */}
            <TabsContent value="segments" className="space-y-4 m-0">
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search dynamic segments..."
                    value={segmentSearch}
                    onChange={(e) => setSegmentSearch(e.target.value)}
                    className="h-8 pl-8 text-sm"
                  />
                </div>
                {data?.options.segments && data.options.segments.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleAllSegments}
                    disabled={isLocked}
                    className="text-sm text-muted-foreground hover:text-foreground h-8"
                  >
                    {selectedSegmentIds.length === data.options.segments.length
                      ? "Deselect All"
                      : "Select All Segments"}
                  </Button>
                )}
              </div>

              {filteredSegments.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  {segmentSearch
                    ? "No segments match your search."
                    : "No active segments found."}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredSegments.map((segment) => {
                    const isSelected = selectedSegmentIds.includes(segment.id);
                    return (
                      <div
                        key={segment.id}
                        onClick={() => toggleSegment(segment.id)}
                        className={`flex items-start gap-3 p-3.5 rounded-lg border text-left cursor-pointer transition-all ${
                          isSelected
                            ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary"
                            : "hover:bg-muted/50 border-border"
                        } ${isLocked ? "pointer-events-none opacity-80" : ""}`}
                      >
                        <div
                          className={`h-4 w-4 rounded-sm border shrink-0 mt-0.5 flex items-center justify-center transition-colors ${
                            isSelected
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-muted-foreground/30 bg-background"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Sparkles className="h-3 w-3 text-primary shrink-0" />
                              <span className="text-sm font-semibold truncate text-foreground">
                                {segment.name}
                              </span>
                            </div>
                            <Badge
                              variant="outline"
                              className="text-[10px] shrink-0"
                            >
                              {segment.totalContacts} contacts
                            </Badge>
                          </div>
                          {segment.description && (
                            <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                              {segment.description}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>

          {/* EXCLUSION RULES (SUPPRESSION LISTS / TAGS / SEGMENTS) */}
          <div className="mt-6 pt-4 border-t">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    Exclusions (Suppression Groups)
                  </span>
                  {totalExclusionsSelected > 0 && (
                    <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                      {totalExclusionsSelected} excluded
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Contacts matching any excluded list, tag, or segment will be skipped even if matched above.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowExclusions((prev) => !prev)}
                className="text-xs w-fit"
              >
                {showExclusions ? "Hide Exclusions" : "Configure Exclusions"}
              </Button>
            </div>

            {showExclusions && (
              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    label: "Exclude Lists",
                    items: data?.options.lists || [],
                    selected: exclusionListIds,
                    setter: setExclusionListIds,
                  },
                  {
                    label: "Exclude Tags",
                    items: data?.options.tags || [],
                    selected: exclusionTagIds,
                    setter: setExclusionTagIds,
                  },
                  {
                    label: "Exclude Segments",
                    items: data?.options.segments || [],
                    selected: exclusionSegmentIds,
                    setter: setExclusionSegmentIds,
                  },
                ].map((group) => (
                  <div
                    key={group.label}
                    className="rounded-lg border p-3 bg-muted/20 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {group.label}
                      </span>
                      {group.selected.length > 0 && (
                        <span className="text-[11px] font-medium text-destructive">
                          {group.selected.length} active
                        </span>
                      )}
                    </div>
                    {group.items.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-2">
                        None available.
                      </p>
                    ) : (
                      <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                        {group.items.map((item) => {
                          const isExcluded = group.selected.includes(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              disabled={isLocked}
                              onClick={() =>
                                toggleExclusionId(item.id, group.setter)
                              }
                              className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border text-left text-xs transition-colors ${
                                isExcluded
                                  ? "border-destructive/50 bg-destructive/10 text-destructive font-medium"
                                  : "border-border bg-background hover:bg-muted/50 text-foreground"
                              } ${isLocked ? "opacity-60 cursor-not-allowed" : ""}`}
                            >
                              <span className="truncate">{item.name}</span>
                              <span className="text-[10px] shrink-0 opacity-75">
                                {item.totalContacts}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SUMMARY PILLS OF ALL SELECTED */}
          {totalSourcesSelected > 0 && (
            <div className="mt-6 pt-4 border-t space-y-2">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Selected Sources ({totalSourcesSelected})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {selectedListIds.map((id) => {
                  const list = data?.options.lists.find((l) => l.id === id);
                  return (
                    <Badge
                      key={id}
                      variant="secondary"
                      className="text-[11px] pl-2 pr-1 py-0.5 gap-1 font-normal"
                    >
                      <ListIcon className="h-3 w-3 text-muted-foreground" />
                      {list?.name || id}
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleList(id);
                          }}
                          className="hover:bg-muted-foreground/20 rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </Badge>
                  );
                })}
                {selectedTagIds.map((id) => {
                  const tag = data?.options.tags.find((t) => t.id === id);
                  return (
                    <Badge
                      key={id}
                      variant="secondary"
                      className="text-[11px] pl-2 pr-1 py-0.5 gap-1 font-normal"
                    >
                      <TagIcon className="h-3 w-3 text-muted-foreground" />
                      {tag?.name || id}
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTag(id);
                          }}
                          className="hover:bg-muted-foreground/20 rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </Badge>
                  );
                })}
                {selectedSegmentIds.map((id) => {
                  const seg = data?.options.segments.find((s) => s.id === id);
                  return (
                    <Badge
                      key={id}
                      variant="secondary"
                      className="text-[11px] pl-2 pr-1 py-0.5 gap-1 font-normal"
                    >
                      <Sparkles className="h-3 w-3 text-primary" />
                      {seg?.name || id}
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSegment(id);
                          }}
                          className="hover:bg-muted-foreground/20 rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </Badge>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP NAVIGATION ACTIONS */}
          <div className="flex items-center justify-between pt-6 border-t mt-6">
            <Button
              variant="outline"
              size="sm"
              onClick={onPrevStep}
              className="text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5 mr-1" />
              Previous: Details
            </Button>

            <div className="flex items-center gap-2">
              {!isLocked && hasChanges && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSaveAudience(false)}
                  disabled={isSaving || totalSourcesSelected === 0}
                  className="text-sm"
                >
                  {isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  ) : null}
                  Save Snapshot
                </Button>
              )}

              <Button
                size="sm"
                onClick={() => {
                  if (isLocked) {
                    onNextStep();
                  } else {
                    handleSaveAudience(true);
                  }
                }}
                disabled={isSaving || (!isLocked && totalSourcesSelected === 0)}
                className="text-sm"
              >
                {isSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5 mr-1.5" />
                )}
                Save &amp; Continue to Content
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* PREVIEW AUDIENCE MODAL DIALOG */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col p-6">
          <DialogHeader className="pb-2">
            <div className="flex items-center justify-between gap-4">
              <div>
                <DialogTitle className="text-base">
                  Audience Preview
                </DialogTitle>
                <DialogDescription className="text-sm mt-0.5">
                  Live preview of resolved contacts matching your selected
                  lists, tags, and segments.
                </DialogDescription>
              </div>
              <Badge variant="outline" className="text-sm font-mono">
                {previewData?.meta.total ?? 0} Total Matching
              </Badge>
            </div>
          </DialogHeader>

          {/* Search bar inside modal */}
          <div className="relative my-2">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search recipients by email, name, or company..."
              value={previewSearch}
              onChange={(e) => {
                setPreviewSearch(e.target.value);
                setPreviewPage(1);
                fetchPreview(1, e.target.value);
              }}
              className="h-8 pl-8 text-sm"
            />
          </div>

          {/* Contacts Table / Content */}
          <div className="flex-1 overflow-y-auto min-h-[300px] border rounded-lg">
            {isPreviewLoading ? (
              <div className="p-4 space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : !previewData || previewData.data.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
                <Users className="h-8 w-8 mb-2 opacity-40" />
                <p className="text-sm font-medium">
                  No contacts match the audience criteria.
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Ensure the selected lists, tags, and segments contain active,
                  subscribed contacts.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-muted/50 border-b sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold text-muted-foreground">
                      Contact
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-muted-foreground">
                      Status
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-muted-foreground">
                      Matched Sources
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-muted-foreground">
                      Added
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {previewData.data.map((contact) => (
                    <tr key={contact.id} className="hover:bg-muted/30">
                      <td className="py-2 px-3">
                        <div className="font-medium text-foreground">
                          {contact.firstName || contact.lastName
                            ? `${contact.firstName || ""} ${contact.lastName || ""}`.trim()
                            : contact.email}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {contact.email}
                          {contact.company && ` • ${contact.company}`}
                        </div>
                      </td>
                      <td className="py-2 px-3">
                        <Badge
                          variant="outline"
                          className="text-[10px] text-emerald-600 dark:text-emerald-400 border-emerald-500/20 bg-emerald-500/5"
                        >
                          {contact.status}
                        </Badge>
                      </td>
                      <td className="py-2 px-3">
                        <div className="flex flex-wrap gap-1">
                          {contact.sources.map((src, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="text-[10px] py-0 px-1.5 font-normal"
                            >
                              {src.type === "LIST" && "List: "}
                              {src.type === "TAG" && "Tag: "}
                              {src.type === "SEGMENT" && "Segment: "}
                              {src.name}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-muted-foreground text-[11px]">
                        {new Date(contact.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Modal Pagination Footer */}
          <DialogFooter className="flex items-center justify-between border-t pt-3 mt-2 sm:justify-between">
            <span className="text-[11px] text-muted-foreground">
              Page {previewData?.meta.page ?? 1} of{" "}
              {previewData?.meta.totalPages ?? 1}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const newPage = previewPage - 1;
                  setPreviewPage(newPage);
                  fetchPreview(newPage, previewSearch);
                }}
                disabled={previewPage <= 1 || isPreviewLoading}
                className="h-7 text-sm px-2.5"
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const newPage = previewPage + 1;
                  setPreviewPage(newPage);
                  fetchPreview(newPage, previewSearch);
                }}
                disabled={
                  !previewData ||
                  previewPage >= previewData.meta.totalPages ||
                  isPreviewLoading
                }
                className="h-7 text-sm px-2.5"
              >
                Next
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
