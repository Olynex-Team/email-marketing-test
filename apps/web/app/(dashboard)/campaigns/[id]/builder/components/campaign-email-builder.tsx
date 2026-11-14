"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Save,
  Loader2,
  ArrowLeft,
  Monitor,
  Smartphone,
  Eye,
  FileCode,
  LayoutTemplate,
  Layers,
  Sliders,
  Plus,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  RotateCcw,
  Heading,
  Type,
  SquareCheck,
  Image as ImageIcon,
  Minus,
  Maximize2,
  Sparkles,
  GripVertical,
  Search,
  ChevronDown,
  ChevronRight,
  Check,
  X,
  Mail,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Badge } from "@repo/ui/components/badge";
import { toast } from "@repo/ui/hooks/use-toast";
import {
  type BuilderSection,
  type BuilderContent,
  type BuilderSettings,
  type SectionType,
  createDefaultSection,
  getDefaultStarterBuilderContent,
  generateEmailHtml,
} from "@repo/validation";
import { updateCampaignContent } from "../../../../../../lib/actions/campaigns";
import type { CampaignContent, CampaignStatus } from "../../../types";
import { CAMPAIGN_STATUS_COLORS, CAMPAIGN_STATUS_LABELS } from "../../../utils";

interface CampaignEmailBuilderProps {
  campaignId: string;
  campaignName: string;
  campaignStatus: CampaignStatus;
  initialContent?: CampaignContent | null;
}

type CategoryType = "all" | "headers" | "content" | "media" | "structure";

interface CatalogItem {
  type: SectionType;
  label: string;
  category: CategoryType;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SECTION_CATALOG: CatalogItem[] = [
  {
    type: "hero",
    label: "Hero Banner",
    category: "headers",
    description: "Header with title, description, and action button",
    icon: Sparkles,
  },
  {
    type: "heading",
    label: "Heading",
    category: "headers",
    description: "Custom title or sub-header text (H1, H2, H3)",
    icon: Heading,
  },
  {
    type: "paragraph",
    label: "Paragraph",
    category: "content",
    description: "Multi-line body copy and announcements",
    icon: Type,
  },
  {
    type: "button",
    label: "Button",
    category: "media",
    description: "Call-to-action link button with custom styling",
    icon: SquareCheck,
  },
  {
    type: "image",
    label: "Image",
    category: "media",
    description: "Responsive photo, graphic, or banner with link",
    icon: ImageIcon,
  },
  {
    type: "divider",
    label: "Divider",
    category: "structure",
    description: "Horizontal separator line with custom styling",
    icon: Minus,
  },
  {
    type: "spacer",
    label: "Spacer",
    category: "structure",
    description: "Custom vertical whitespace block (8px–120px)",
    icon: Maximize2,
  },
  {
    type: "footer",
    label: "Footer",
    category: "structure",
    description: "Company info, address & unsubscribe link",
    icon: LayoutTemplate,
  },
];

const CATEGORIES: Array<{ id: CategoryType; label: string }> = [
  { id: "all", label: "All" },
  { id: "headers", label: "Headers" },
  { id: "content", label: "Text" },
  { id: "media", label: "Media" },
  { id: "structure", label: "Layout" },
];

export function CampaignEmailBuilder({
  campaignId,
  campaignName,
  campaignStatus,
  initialContent,
}: CampaignEmailBuilderProps) {
  const router = useRouter();
  const isLocked = campaignStatus !== "DRAFT" && campaignStatus !== "READY";

  // Content state initialization
  const initialBuilderContent: BuilderContent = useMemo(() => {
    if (
      initialContent?.builderContent &&
      Array.isArray(initialContent.builderContent.sections) &&
      initialContent.builderContent.sections.length > 0
    ) {
      return initialContent.builderContent;
    }
    return getDefaultStarterBuilderContent();
  }, [initialContent]);

  const [subject, setSubject] = useState(
    initialContent?.subject || campaignName,
  );
  const [previewText, setPreviewText] = useState(
    initialContent?.previewText || "",
  );
  const [sections, setSections] = useState<BuilderSection[]>(
    initialBuilderContent.sections,
  );
  const [settings, setSettings] = useState<BuilderSettings>(
    initialBuilderContent.settings || {
      backgroundColor: "#f4f4f5",
      contentWidth: 600,
      fontFamily: "sans-serif",
    },
  );
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    initialBuilderContent.sections[0]?.id || null,
  );
  const [collapsedSectionIds, setCollapsedSectionIds] = useState<Set<string>>(
    new Set(),
  );

  // Baseline tracking for unsaved dirty state
  const [savedBaselineJson, setSavedBaselineJson] = useState<string>(
    JSON.stringify({
      subject: initialContent?.subject || campaignName,
      previewText: initialContent?.previewText || "",
      sections: initialBuilderContent.sections,
      settings: initialBuilderContent.settings,
    }),
  );

  // UI state
  const [viewMode, setViewMode] = useState<"builder" | "preview" | "html">(
    "builder",
  );
  const [deviceMode, setDeviceMode] = useState<"desktop" | "mobile">("desktop");
  const [activeInspectorTab, setActiveInspectorTab] = useState<
    "section" | "canvas" | "meta"
  >("section");
  const [isSaving, setIsSaving] = useState(false);
  const [hasCopiedHtml, setHasCopiedHtml] = useState(false);

  // Section Library Search & Category filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>("all");

  // DnD Active state
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [activeLibraryType, setActiveLibraryType] =
    useState<SectionType | null>(null);

  // Sensors for Drag and Drop
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Dirty State check
  const currentBaselineJson = JSON.stringify({
    subject,
    previewText,
    sections,
    settings,
  });
  const isDirty = currentBaselineJson !== savedBaselineJson;

  const selectedSection = useMemo(
    () => sections.find((s) => s.id === selectedSectionId) || null,
    [sections, selectedSectionId],
  );

  // Filtered Catalog
  const filteredCatalog = useMemo(() => {
    return SECTION_CATALOG.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.category === selectedCategory;
      const matchesSearch =
        searchQuery.trim() === "" ||
        item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.type.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  // Real-time generated HTML
  const generatedHtml = useMemo(() => {
    return generateEmailHtml({
      version: 1,
      sections,
      settings,
    });
  }, [sections, settings]);

  // Section Management Handlers
  const handleAddSection = (type: SectionType, insertIndex?: number) => {
    if (isLocked) return;
    const newSection = createDefaultSection(type);
    setSections((prev) => {
      if (typeof insertIndex === "number" && insertIndex >= 0) {
        const copy = [...prev];
        copy.splice(insertIndex, 0, newSection);
        return copy;
      }
      return [...prev, newSection];
    });
    setSelectedSectionId(newSection.id);
    setActiveInspectorTab("section");
    toast.success(`Added ${newSection.type} section.`);
  };

  const handleDuplicateSection = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isLocked) return;
    const index = sections.findIndex((s) => s.id === id);
    if (index === -1) return;

    const source = sections[index]!;
    const duplicated: BuilderSection = {
      ...JSON.parse(JSON.stringify(source)),
      id: `sec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    };

    setSections((prev) => {
      const copy = [...prev];
      copy.splice(index + 1, 0, duplicated);
      return copy;
    });
    setSelectedSectionId(duplicated.id);
    toast.success("Section duplicated.");
  };

  const handleDeleteSection = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isLocked) return;
    if (sections.length <= 1) {
      toast.error("Campaign content must contain at least one section.");
      return;
    }

    setSections((prev) => prev.filter((s) => s.id !== id));
    if (selectedSectionId === id) {
      const remaining = sections.filter((s) => s.id !== id);
      setSelectedSectionId(remaining[0]?.id || null);
    }
    toast.success("Section deleted.");
  };

  const handleMoveSection = (
    id: string,
    direction: "up" | "down",
    e?: React.MouseEvent,
  ) => {
    e?.stopPropagation();
    if (isLocked) return;
    const index = sections.findIndex((s) => s.id === id);
    if (index === -1) return;
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === sections.length - 1) return;

    const newIndex = direction === "up" ? index - 1 : index + 1;
    setSections((prev) => arrayMove(prev, index, newIndex));
  };

  const handleToggleCollapse = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCollapsedSectionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleUpdateSection = (updated: BuilderSection) => {
    if (isLocked) return;
    setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  // Reset to last saved state
  const handleReset = () => {
    if (!isDirty) return;
    const parsed = JSON.parse(savedBaselineJson) as {
      subject: string;
      previewText: string;
      sections: BuilderSection[];
      settings: BuilderSettings;
    };
    setSubject(parsed.subject);
    setPreviewText(parsed.previewText);
    setSections(parsed.sections);
    setSettings(parsed.settings);
    setSelectedSectionId(parsed.sections[0]?.id || null);
    toast.success("Reverted to last saved version.");
  };

  // Save handler
  const handleSave = useCallback(
    async (returnToWizard = false) => {
      if (isLocked) {
        toast.error(
          "Campaign content cannot be modified in its current state.",
        );
        return;
      }

      if (sections.length === 0) {
        toast.error(
          "Cannot save empty content. Please add at least one section.",
        );
        return;
      }

      setIsSaving(true);
      try {
        const payload: BuilderContent = {
          version: 1,
          sections,
          settings,
        };

        const res = await updateCampaignContent(campaignId, {
          subject,
          previewText: previewText.trim() || null,
          builderContent: payload,
          editorMode: "BUILDER",
        });

        if (res.success) {
          setSavedBaselineJson(
            JSON.stringify({ subject, previewText, sections, settings }),
          );
          toast.success("Campaign email content saved successfully.");
          if (returnToWizard) {
            router.push(`/campaigns/${campaignId}/wizard`);
          } else {
            router.refresh();
          }
        } else {
          toast.error(res.error || "Failed to save campaign content.");
        }
      } catch {
        toast.error("An unexpected error occurred while saving.");
      } finally {
        setIsSaving(false);
      }
    },
    [isLocked, sections, settings, subject, previewText, campaignId, router],
  );

  // Keyboard shortcut: Ctrl+S / Cmd+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSave(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave]);

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(generatedHtml);
      setHasCopiedHtml(true);
      toast.success("Generated email HTML copied to clipboard.");
      setTimeout(() => setHasCopiedHtml(false), 2000);
    } catch {
      toast.error("Failed to copy to clipboard.");
    }
  };

  // DnD Event Handlers
  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const activeId = String(active.id);

    if (activeId.startsWith("lib-")) {
      const type = activeId.replace("lib-", "") as SectionType;
      setActiveLibraryType(type);
      setActiveDragId(null);
    } else {
      setActiveDragId(activeId);
      setActiveLibraryType(null);
      setSelectedSectionId(activeId);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);
    setActiveLibraryType(null);

    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    // Case 1: Dragging from Section Library onto Canvas
    if (activeId.startsWith("lib-")) {
      const type = activeId.replace("lib-", "") as SectionType;
      if (overId === "canvas-drop-area") {
        handleAddSection(type);
      } else {
        const overIndex = sections.findIndex((s) => s.id === overId);
        if (overIndex !== -1) {
          handleAddSection(type, overIndex);
        } else {
          handleAddSection(type);
        }
      }
      return;
    }

    // Case 2: Reordering Sections on the Canvas
    if (activeId !== overId) {
      const oldIndex = sections.findIndex((s) => s.id === activeId);
      const newIndex = sections.findIndex((s) => s.id === overId);

      if (oldIndex !== -1 && newIndex !== -1) {
        setSections((items) => arrayMove(items, oldIndex, newIndex));
        toast.success("Section reordered.");
      }
    }
  };

  const activeDraggingSection = useMemo(() => {
    if (!activeDragId) return null;
    return sections.find((s) => s.id === activeDragId) || null;
  }, [activeDragId, sections]);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex flex-col h-[calc(100vh-4rem)] bg-background text-foreground overflow-hidden">
        {/* ========================================================================= */}
        {/* TOP TOOLBAR & HEADER */}
        {/* ========================================================================= */}
        <header className="h-14 border-b bg-card/60 backdrop-blur-md px-4 flex items-center justify-between shrink-0 z-20 gap-3">
          {/* Left: Back & Campaign Meta */}
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="h-8 px-2 text-muted-foreground hover:text-foreground"
            >
              <Link href={`/campaigns/${campaignId}/wizard`}>
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                <span className="hidden sm:inline text-sm font-medium">
                  Campaign Wizard
                </span>
              </Link>
            </Button>

            <div className="h-4 w-px bg-border hidden sm:block" />

            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1 rounded-md bg-primary/10 text-primary shrink-0">
                <Mail className="h-3.5 w-3.5" />
              </div>
              <span className="text-sm font-semibold truncate max-w-[140px] sm:max-w-[220px]">
                {campaignName}
              </span>
              <Badge
                variant="outline"
                className={`text-[10px] px-1.5 py-0 uppercase font-semibold ${
                  CAMPAIGN_STATUS_COLORS[campaignStatus] || ""
                }`}
              >
                {CAMPAIGN_STATUS_LABELS[campaignStatus] || campaignStatus}
              </Badge>
              {isDirty && (
                <span
                  className="h-2 w-2 rounded-full bg-amber-500 animate-pulse"
                  title="Unsaved changes"
                />
              )}
            </div>
          </div>

          {/* Center: View & Device Mode Controls */}
          <div className="flex items-center gap-1.5 bg-muted/60 p-0.5 rounded-lg border">
            <button
              onClick={() => setViewMode("builder")}
              className={`flex items-center gap-1 px-2.5 py-1 text-sm font-medium rounded-md transition-colors ${
                viewMode === "builder"
                  ? "bg-background shadow-xs text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Builder</span>
            </button>
            <button
              onClick={() => setViewMode("preview")}
              className={`flex items-center gap-1 px-2.5 py-1 text-sm font-medium rounded-md transition-colors ${
                viewMode === "preview"
                  ? "bg-background shadow-xs text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Preview</span>
            </button>
            <button
              onClick={() => setViewMode("html")}
              className={`flex items-center gap-1 px-2.5 py-1 text-sm font-medium rounded-md transition-colors ${
                viewMode === "html"
                  ? "bg-background shadow-xs text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <FileCode className="h-3.5 w-3.5" />
              <span className="hidden md:inline">HTML</span>
            </button>

            {viewMode !== "html" && (
              <>
                <div className="h-3 w-px bg-border mx-1" />
                <button
                  onClick={() => setDeviceMode("desktop")}
                  className={`p-1 rounded-md transition-colors ${
                    deviceMode === "desktop"
                      ? "bg-background shadow-xs text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  title="Desktop Preview"
                >
                  <Monitor className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setDeviceMode("mobile")}
                  className={`p-1 rounded-md transition-colors ${
                    deviceMode === "mobile"
                      ? "bg-background shadow-xs text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  title="Mobile Preview (375px)"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            {isDirty && !isLocked && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="h-8 text-sm text-muted-foreground hover:text-destructive hidden lg:inline-flex"
                title="Discard unsaved changes"
              >
                <RotateCcw className="h-3 w-3 mr-1" />
                Revert
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSave(false)}
              disabled={isSaving || isLocked || !isDirty}
              className="h-8 text-sm font-medium"
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              ) : (
                <Save className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
              )}
              Save
            </Button>

            <Button
              size="sm"
              onClick={() => handleSave(true)}
              disabled={isSaving || isLocked}
              className="h-8 text-sm font-medium"
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              ) : (
                <Check className="h-3.5 w-3.5 mr-1.5" />
              )}
              Done &amp; Return
            </Button>
          </div>
        </header>

        {/* ========================================================================= */}
        {/* MAIN BUILDER WORKSPACE */}
        {/* ========================================================================= */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* 1. LEFT PANEL: SECTION LIBRARY (Builder Mode Only) */}
          {viewMode === "builder" && (
            <aside className="w-64 border-r bg-card/40 flex flex-col shrink-0 z-10">
              <div className="p-3 border-b space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-primary" />
                    <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                      Section Library
                    </h3>
                  </div>
                  <Badge
                    variant="secondary"
                    className="text-[10px] px-1.5 py-0 font-normal"
                  >
                    {filteredCatalog.length}
                  </Badge>
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search sections..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-8 pl-8 text-sm"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {/* Category Pills */}
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors ${
                        selectedCategory === cat.id
                          ? "bg-primary text-primary-foreground font-semibold"
                          : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Draggable Catalog Items */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {filteredCatalog.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">
                    No sections match your search.
                  </div>
                ) : (
                  filteredCatalog.map((item) => (
                    <DraggableLibraryItem
                      key={item.type}
                      item={item}
                      onAdd={() => handleAddSection(item.type)}
                      isLocked={isLocked}
                    />
                  ))
                )}
              </div>
            </aside>
          )}

          {/* 2. CENTER: CANVAS / PREVIEW / HTML VIEW */}
          <main className="flex-1 flex flex-col bg-muted/30 overflow-y-auto relative items-center p-4 sm:p-6">
            {viewMode === "builder" && (
              <div
                className={`w-full transition-all duration-200 flex flex-col items-center`}
                style={{
                  maxWidth:
                    deviceMode === "mobile"
                      ? "375px"
                      : `${Math.max(settings.contentWidth || 600, 480)}px`,
                }}
              >
                {/* Subject Line Pill */}
                <div className="w-full mb-3 flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-card/80 border shadow-xs text-sm text-muted-foreground">
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-semibold text-foreground shrink-0">
                      Subject:
                    </span>
                    <span className="truncate">
                      {subject || "Untitled Subject"}
                    </span>
                  </div>
                  {previewText && (
                    <span className="text-[11px] text-muted-foreground truncate hidden sm:inline">
                      • {previewText}
                    </span>
                  )}
                </div>

                <DroppableCanvasArea
                  sections={sections}
                  settings={settings}
                  selectedSectionId={selectedSectionId}
                  collapsedSectionIds={collapsedSectionIds}
                  onSelectSection={(id) => {
                    setSelectedSectionId(id);
                    setActiveInspectorTab("section");
                  }}
                  onDuplicateSection={handleDuplicateSection}
                  onDeleteSection={handleDeleteSection}
                  onMoveSection={handleMoveSection}
                  onToggleCollapse={handleToggleCollapse}
                  isLocked={isLocked}
                />
              </div>
            )}

            {viewMode === "preview" && (
              <div
                className="w-full flex flex-col items-center transition-all duration-200"
                style={{
                  maxWidth:
                    deviceMode === "mobile"
                      ? "375px"
                      : `${Math.max(settings.contentWidth || 600, 480)}px`,
                }}
              >
                {/* Email Client Wrapper Preview */}
                <div className="w-full rounded-t-xl bg-card border border-b-0 p-4 space-y-1.5 shadow-xs">
                  <div className="text-sm font-semibold text-foreground truncate">
                    {subject || "Untitled Subject"}
                  </div>
                  {previewText && (
                    <div className="text-[11px] text-muted-foreground truncate">
                      {previewText}
                    </div>
                  )}
                </div>

                <iframe
                  srcDoc={generatedHtml}
                  title="Live Responsive Email Preview"
                  className="w-full bg-white border rounded-b-xl overflow-hidden shadow-md"
                  style={{ minHeight: "620px" }}
                  sandbox="allow-same-origin"
                />
              </div>
            )}

            {viewMode === "html" && (
              <div className="w-full max-w-4xl flex-1 flex flex-col bg-card rounded-xl border shadow-xs overflow-hidden">
                <div className="p-3 border-b flex items-center justify-between bg-muted/40">
                  <div className="flex items-center gap-2">
                    <FileCode className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold">
                      Generated Responsive Email HTML
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyHtml}
                    className="h-7 text-sm"
                  >
                    {hasCopiedHtml ? (
                      <Check className="h-3 w-3 mr-1 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3 mr-1" />
                    )}
                    {hasCopiedHtml ? "Copied!" : "Copy HTML"}
                  </Button>
                </div>
                <pre className="flex-1 p-4 text-sm font-mono bg-zinc-950 text-zinc-100 overflow-auto whitespace-pre-wrap select-all">
                  {generatedHtml}
                </pre>
              </div>
            )}
          </main>

          {/* 3. RIGHT PANEL: PROPERTIES INSPECTOR (Builder Mode Only) */}
          {viewMode === "builder" && (
            <aside className="w-80 border-l bg-card/40 flex flex-col shrink-0 z-10">
              {/* Tab Selector */}
              <div className="p-2 border-b flex items-center gap-1 bg-muted/30">
                <button
                  onClick={() => setActiveInspectorTab("section")}
                  className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${
                    activeInspectorTab === "section"
                      ? "bg-background shadow-xs text-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Section
                </button>
                <button
                  onClick={() => setActiveInspectorTab("canvas")}
                  className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${
                    activeInspectorTab === "canvas"
                      ? "bg-background shadow-xs text-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Canvas
                </button>
                <button
                  onClick={() => setActiveInspectorTab("meta")}
                  className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${
                    activeInspectorTab === "meta"
                      ? "bg-background shadow-xs text-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Subject
                </button>
              </div>

              {/* Inspector Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {activeInspectorTab === "meta" && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-semibold">
                        Subject Line *
                      </Label>
                      <Input
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Catchy email subject..."
                        className="text-sm h-8"
                        disabled={isLocked}
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Shown in recipients&apos; inbox overview.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-sm font-semibold">
                        Preview Text (Preheader)
                      </Label>
                      <Input
                        value={previewText}
                        onChange={(e) => setPreviewText(e.target.value)}
                        placeholder="Short summary preview..."
                        className="text-sm h-8"
                        disabled={isLocked}
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Snippet shown next to subject line before opening.
                      </p>
                    </div>
                  </div>
                )}

                {activeInspectorTab === "canvas" && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-semibold">
                        Canvas Background Color
                      </Label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={settings.backgroundColor || "#f4f4f5"}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              backgroundColor: e.target.value,
                            }))
                          }
                          className="h-8 w-10 p-0.5 border rounded cursor-pointer"
                          disabled={isLocked}
                        />
                        <Input
                          value={settings.backgroundColor || "#f4f4f5"}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              backgroundColor: e.target.value,
                            }))
                          }
                          className="text-sm h-8 font-mono"
                          disabled={isLocked}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-sm font-semibold">
                        Email Width (px)
                      </Label>
                      <Input
                        type="number"
                        min={480}
                        max={800}
                        step={10}
                        value={settings.contentWidth || 600}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            contentWidth: parseInt(e.target.value, 10) || 600,
                          }))
                        }
                        className="text-sm h-8"
                        disabled={isLocked}
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Standard email width is 600px.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-sm font-semibold">
                        Font Family
                      </Label>
                      <select
                        value={settings.fontFamily || "sans-serif"}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            fontFamily: e.target.value,
                          }))
                        }
                        className="w-full h-8 text-sm border rounded-md px-2 bg-background"
                        disabled={isLocked}
                      >
                        <option value="sans-serif">Modern Sans-Serif</option>
                        <option value="Arial, sans-serif">Arial</option>
                        <option value="'Helvetica Neue', Helvetica, sans-serif">
                          Helvetica
                        </option>
                        <option value="Georgia, serif">Georgia</option>
                        <option value="'Courier New', monospace">
                          Courier
                        </option>
                      </select>
                    </div>
                  </div>
                )}

                {activeInspectorTab === "section" && selectedSection && (
                  <SectionPropertiesEditor
                    section={selectedSection}
                    onUpdate={handleUpdateSection}
                    isLocked={isLocked}
                  />
                )}

                {activeInspectorTab === "section" && !selectedSection && (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    Select a section on the canvas to edit its properties.
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>

        {/* Drag Overlay Indicator */}
        <DragOverlay>
          {activeLibraryType ? (
            <div className="p-3 bg-card border-2 border-primary rounded-lg shadow-lg opacity-90 text-sm font-semibold flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" />
              <span>Add {activeLibraryType} section</span>
            </div>
          ) : activeDraggingSection ? (
            <div className="p-4 bg-card border-2 border-primary rounded-lg shadow-xl opacity-95 text-sm font-semibold">
              Reordering {activeDraggingSection.type} section
            </div>
          ) : null}
        </DragOverlay>
      </div>
    </DndContext>
  );
}

// ---------------------------------------------------------------------------
// SUB-COMPONENTS: DRAGGABLE CATALOG ITEM
// ---------------------------------------------------------------------------
function DraggableLibraryItem({
  item,
  onAdd,
  isLocked,
}: {
  item: CatalogItem;
  onAdd: () => void;
  isLocked: boolean;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `lib-${item.type}`,
    disabled: isLocked,
  });

  const Icon = item.icon;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`group p-2.5 rounded-lg border bg-card hover:border-primary/50 hover:shadow-xs transition-all cursor-grab active:cursor-grabbing flex items-start gap-2.5 ${
        isDragging ? "opacity-40 border-dashed border-primary" : ""
      }`}
    >
      <div className="p-1.5 rounded-md bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0 mt-0.5">
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className="text-sm font-semibold text-foreground truncate">
            {item.label}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onAdd();
            }}
            disabled={isLocked}
            className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
            title="Add Section"
          >
            <Plus className="h-3 w-3" />
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
          {item.description}
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SUB-COMPONENTS: DROPPABLE CANVAS AREA
// ---------------------------------------------------------------------------
function DroppableCanvasArea({
  sections,
  settings,
  selectedSectionId,
  collapsedSectionIds,
  onSelectSection,
  onDuplicateSection,
  onDeleteSection,
  onMoveSection,
  onToggleCollapse,
  isLocked,
}: {
  sections: BuilderSection[];
  settings: BuilderSettings;
  selectedSectionId: string | null;
  collapsedSectionIds: Set<string>;
  onSelectSection: (id: string) => void;
  onDuplicateSection: (id: string, e?: React.MouseEvent) => void;
  onDeleteSection: (id: string, e?: React.MouseEvent) => void;
  onMoveSection: (id: string, dir: "up" | "down", e?: React.MouseEvent) => void;
  onToggleCollapse: (id: string, e?: React.MouseEvent) => void;
  isLocked: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: "canvas-drop-area",
  });

  return (
    <div
      ref={setNodeRef}
      className={`w-full rounded-xl border p-4 space-y-3 min-h-[400px] transition-colors shadow-xs ${
        isOver ? "border-primary/80 ring-2 ring-primary/20" : "border-border"
      }`}
      style={{ backgroundColor: settings.backgroundColor || "#f4f4f5" }}
    >
      <SortableContext
        items={sections.map((s) => s.id)}
        strategy={verticalListSortingStrategy}
      >
        {sections.map((section, index) => (
          <SortableCanvasSection
            key={section.id}
            section={section}
            index={index}
            totalSections={sections.length}
            isSelected={section.id === selectedSectionId}
            isCollapsed={collapsedSectionIds.has(section.id)}
            onSelect={() => onSelectSection(section.id)}
            onDuplicate={(e) => onDuplicateSection(section.id, e)}
            onDelete={(e) => onDeleteSection(section.id, e)}
            onMove={(dir, e) => onMoveSection(section.id, dir, e)}
            onToggleCollapse={(e) => onToggleCollapse(section.id, e)}
            isLocked={isLocked}
          />
        ))}
      </SortableContext>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SUB-COMPONENTS: SORTABLE CANVAS SECTION
// ---------------------------------------------------------------------------
function SortableCanvasSection({
  section,
  index,
  totalSections,
  isSelected,
  isCollapsed,
  onSelect,
  onDuplicate,
  onDelete,
  onMove,
  onToggleCollapse,
  isLocked,
}: {
  section: BuilderSection;
  index: number;
  totalSections: number;
  isSelected: boolean;
  isCollapsed: boolean;
  onSelect: () => void;
  onDuplicate: (e?: React.MouseEvent) => void;
  onDelete: (e?: React.MouseEvent) => void;
  onMove: (dir: "up" | "down", e?: React.MouseEvent) => void;
  onToggleCollapse: (e?: React.MouseEvent) => void;
  isLocked: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id, disabled: isLocked });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`group relative rounded-lg border transition-all ${
        isSelected
          ? "border-primary ring-2 ring-primary/20 shadow-md bg-card"
          : "border-border/80 hover:border-primary/50 bg-card/90 shadow-xs"
      } ${isDragging ? "opacity-30" : ""}`}
    >
      {/* Header bar on each canvas block */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b bg-muted/40 text-sm">
        <div className="flex items-center gap-2">
          <button
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground p-0.5 rounded"
            title="Drag to reorder"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
          <span className="font-semibold uppercase tracking-wider text-[10px] text-muted-foreground">
            {section.type}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={(e) => onMove("up", e)}
            disabled={index === 0 || isLocked}
            className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30"
            title="Move Up"
          >
            <ArrowUp className="h-3 w-3" />
          </button>
          <button
            onClick={(e) => onMove("down", e)}
            disabled={index === totalSections - 1 || isLocked}
            className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30"
            title="Move Down"
          >
            <ArrowDown className="h-3 w-3" />
          </button>
          <button
            onClick={onDuplicate}
            disabled={isLocked}
            className="p-1 rounded text-muted-foreground hover:text-foreground"
            title="Duplicate Section"
          >
            <Copy className="h-3 w-3" />
          </button>
          <button
            onClick={onDelete}
            disabled={isLocked}
            className="p-1 rounded text-muted-foreground hover:text-destructive"
            title="Delete Section"
          >
            <Trash2 className="h-3 w-3" />
          </button>
          <button
            onClick={onToggleCollapse}
            className="p-1 rounded text-muted-foreground hover:text-foreground ml-1"
            title={isCollapsed ? "Expand" : "Collapse"}
          >
            {isCollapsed ? (
              <ChevronRight className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>
        </div>
      </div>

      {/* Render Section Preview */}
      {!isCollapsed && (
        <div className="p-4">
          <SectionRenderer section={section} />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// SUB-COMPONENTS: SECTION RENDERER FOR CANVAS
// ---------------------------------------------------------------------------
function SectionRenderer({ section }: { section: BuilderSection }) {
  switch (section.type) {
    case "hero":
      return (
        <div
          className="rounded-lg p-6 text-center space-y-3"
          style={{
            backgroundColor: section.backgroundColor || "#2563eb",
            color: section.textColor || "#ffffff",
            textAlign: section.alignment || "center",
          }}
        >
          <h2 className="text-xl font-bold">{section.title}</h2>
          <p className="text-sm opacity-90">{section.description}</p>
          {section.buttonText && (
            <div className="pt-2">
              <span
                className="inline-block px-4 py-2 rounded-md text-sm font-semibold"
                style={{
                  backgroundColor: section.buttonBgColor || "#ffffff",
                  color: section.buttonTextColor || "#2563eb",
                }}
              >
                {section.buttonText}
              </span>
            </div>
          )}
        </div>
      );

    case "heading":
      return (
        <div style={{ textAlign: section.alignment || "left" }}>
          <span
            className={`font-bold block ${
              section.level === "h1"
                ? "text-2xl"
                : section.level === "h3"
                  ? "text-base"
                  : "text-lg"
            }`}
            style={{ color: section.textColor || "inherit" }}
          >
            {section.text}
          </span>
        </div>
      );

    case "paragraph":
      return (
        <div
          className="text-sm leading-relaxed"
          style={{
            textAlign: section.alignment || "left",
            color: section.textColor || "inherit",
          }}
        >
          {section.text}
        </div>
      );

    case "button":
      return (
        <div style={{ textAlign: section.alignment || "center" }}>
          <span
            className="inline-block px-4 py-2 rounded-md text-sm font-semibold shadow-xs"
            style={{
              backgroundColor: section.backgroundColor || "#2563eb",
              color: section.textColor || "#ffffff",
            }}
          >
            {section.text}
          </span>
        </div>
      );

    case "image":
      return (
        <div style={{ textAlign: section.alignment || "center" }}>
          {section.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={section.url}
              alt={section.alt || "Image"}
              className="rounded max-h-60 mx-auto object-cover"
              style={{ width: section.width ? `${section.width}px` : "auto" }}
            />
          ) : (
            <div className="p-8 border border-dashed rounded-lg bg-muted/40 text-center text-sm text-muted-foreground">
              <ImageIcon className="h-6 w-6 mx-auto mb-1 opacity-40" />
              <span>Image Placeholder</span>
            </div>
          )}
        </div>
      );

    case "divider":
      return (
        <hr
          style={{
            borderColor: section.color || "#e5e7eb",
            borderTopWidth: `${section.thickness || 1}px`,
          }}
          className="my-1"
        />
      );

    case "spacer":
      return (
        <div
          style={{ height: `${section.height || 24}px` }}
          className="w-full bg-muted/20 border border-dashed border-muted-foreground/20 rounded flex items-center justify-center text-[10px] text-muted-foreground"
        >
          Spacer ({section.height || 24}px)
        </div>
      );

    case "footer":
      return (
        <div
          className="p-4 rounded text-center space-y-1 text-[11px]"
          style={{
            backgroundColor: section.backgroundColor || "#f9fafb",
            color: section.textColor || "#6b7280",
          }}
        >
          <p className="font-medium">{section.companyName || "Your Company"}</p>
          <p>{section.address || "123 Business Street, Suite 100"}</p>
          <p className="text-[10px] underline pt-1">
            {section.unsubscribeText || "Unsubscribe from these emails"}
          </p>
        </div>
      );

    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// SUB-COMPONENTS: PROPERTIES EDITOR
// ---------------------------------------------------------------------------
function SectionPropertiesEditor({
  section,
  onUpdate,
  isLocked,
}: {
  section: BuilderSection;
  onUpdate: (updated: BuilderSection) => void;
  isLocked: boolean;
}) {
  const handleChange = (key: string, value: unknown) => {
    onUpdate({ ...section, [key]: value });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b">
        <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          {section.type} Properties
        </span>
      </div>

      {section.type === "hero" && (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-sm">Title</Label>
            <Input
              value={section.title}
              onChange={(e) => handleChange("title", e.target.value)}
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Description</Label>
            <Input
              value={section.description}
              onChange={(e) => handleChange("description", e.target.value)}
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Button Text</Label>
            <Input
              value={section.buttonText}
              onChange={(e) => handleChange("buttonText", e.target.value)}
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Button URL</Label>
            <Input
              value={section.buttonUrl}
              onChange={(e) => handleChange("buttonUrl", e.target.value)}
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[11px]">Background</Label>
              <input
                type="color"
                value={section.backgroundColor || "#2563eb"}
                onChange={(e) =>
                  handleChange("backgroundColor", e.target.value)
                }
                className="w-full h-7 rounded border cursor-pointer"
                disabled={isLocked}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Text Color</Label>
              <input
                type="color"
                value={section.textColor || "#ffffff"}
                onChange={(e) => handleChange("textColor", e.target.value)}
                className="w-full h-7 rounded border cursor-pointer"
                disabled={isLocked}
              />
            </div>
          </div>
        </div>
      )}

      {section.type === "heading" && (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-sm">Heading Text</Label>
            <Input
              value={section.text}
              onChange={(e) => handleChange("text", e.target.value)}
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Level</Label>
            <select
              value={section.level || "h2"}
              onChange={(e) => handleChange("level", e.target.value)}
              className="w-full h-8 text-sm border rounded px-2 bg-background"
              disabled={isLocked}
            >
              <option value="h1">H1 (Large)</option>
              <option value="h2">H2 (Medium)</option>
              <option value="h3">H3 (Small)</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Alignment</Label>
            <select
              value={section.alignment || "left"}
              onChange={(e) => handleChange("alignment", e.target.value)}
              className="w-full h-8 text-sm border rounded px-2 bg-background"
              disabled={isLocked}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>
        </div>
      )}

      {section.type === "paragraph" && (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-sm">Body Text</Label>
            <textarea
              value={section.text}
              onChange={(e) => handleChange("text", e.target.value)}
              rows={4}
              className="w-full p-2 text-sm border rounded bg-background resize-y"
              disabled={isLocked}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Alignment</Label>
            <select
              value={section.alignment || "left"}
              onChange={(e) => handleChange("alignment", e.target.value)}
              className="w-full h-8 text-sm border rounded px-2 bg-background"
              disabled={isLocked}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>
        </div>
      )}

      {section.type === "button" && (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-sm">Button Label</Label>
            <Input
              value={section.text}
              onChange={(e) => handleChange("text", e.target.value)}
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Destination URL</Label>
            <Input
              value={section.url}
              onChange={(e) => handleChange("url", e.target.value)}
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Alignment</Label>
            <select
              value={section.alignment || "center"}
              onChange={(e) => handleChange("alignment", e.target.value)}
              className="w-full h-8 text-sm border rounded px-2 bg-background"
              disabled={isLocked}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>
        </div>
      )}

      {section.type === "image" && (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-sm">Image URL</Label>
            <Input
              value={section.url}
              onChange={(e) => handleChange("url", e.target.value)}
              placeholder="https://..."
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Alt Text</Label>
            <Input
              value={section.alt || ""}
              onChange={(e) => handleChange("alt", e.target.value)}
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Link URL (optional)</Label>
            <Input
              value={section.linkUrl || ""}
              onChange={(e) => handleChange("linkUrl", e.target.value)}
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
        </div>
      )}

      {section.type === "divider" && (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-sm">Thickness (px)</Label>
            <Input
              type="number"
              min={1}
              max={10}
              value={section.thickness || 1}
              onChange={(e) =>
                handleChange("thickness", parseInt(e.target.value, 10) || 1)
              }
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
        </div>
      )}

      {section.type === "spacer" && (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-sm">Height (px)</Label>
            <Input
              type="number"
              min={8}
              max={120}
              value={section.height || 24}
              onChange={(e) =>
                handleChange("height", parseInt(e.target.value, 10) || 24)
              }
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
        </div>
      )}

      {section.type === "footer" && (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-sm">Company Name</Label>
            <Input
              value={section.companyName || ""}
              onChange={(e) => handleChange("companyName", e.target.value)}
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Address</Label>
            <Input
              value={section.address || ""}
              onChange={(e) => handleChange("address", e.target.value)}
              className="text-sm h-8"
              disabled={isLocked}
            />
          </div>
        </div>
      )}
    </div>
  );
}
