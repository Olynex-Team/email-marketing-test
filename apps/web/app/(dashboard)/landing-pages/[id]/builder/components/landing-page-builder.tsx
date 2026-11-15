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
  Tablet,
  Smartphone,
  Eye,
  Layers,
  Sliders,
  Plus,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  AlertTriangle,
  RotateCcw,
  Heading,
  AlignLeft,
  AlignCenter,
  AlignRight,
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
  ChevronsUpDown,
  Palette,
  X,
  Globe,
  Archive,
  LayoutGrid,
  HelpCircle,
  Code,
  FileText,
  Send,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { toast } from "@repo/ui/hooks/use-toast";
import {
  type BuilderSection,
  type BuilderContent,
  type BuilderSettings,
  type SectionType,
  createDefaultSection,
  sanitizeHtml,
} from "@repo/validation";
import {
  updateLandingPageBuilder,
  publishLandingPage,
  archiveLandingPage,
} from "../../../../../../lib/actions/landing-pages";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface LandingPageFormOption {
  id: string;
  publicId?: string | null;
  name: string;
  status: string;
}

interface LandingPageBuilderProps {
  landingPage: {
    id: string;
    name: string;
    slug: string;
    status: string;
  };
  versionId: string;
  initialBuilderContent: any;
  initialSeo: any;
  initialBranding: any;
  availableForms?: LandingPageFormOption[];
}

type CategoryType =
  | "all"
  | "headers"
  | "content"
  | "media"
  | "structure"
  | "interactive";

interface CatalogItem {
  type: SectionType;
  label: string;
  category: CategoryType;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

type DeviceMode = "desktop" | "tablet" | "mobile";

// ---------------------------------------------------------------------------
// Block Catalog (Landing Page specific)
// ---------------------------------------------------------------------------

const LP_STATUS_COLORS: Record<string, string> = {
  DRAFT:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
  PUBLISHED:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
  ARCHIVED:
    "bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
};

const SECTION_CATALOG: CatalogItem[] = [
  {
    type: "hero",
    label: "Hero Banner",
    category: "headers",
    description: "Full-width header with title, description, and CTA",
    icon: Sparkles,
  },
  {
    type: "heading",
    label: "Heading",
    category: "headers",
    description: "Section title or sub-header (H1, H2, H3)",
    icon: Heading,
  },
  {
    type: "paragraph",
    label: "Text",
    category: "content",
    description: "Rich text paragraph for body copy",
    icon: Type,
  },
  {
    type: "button",
    label: "Button",
    category: "media",
    description: "Call-to-action button with custom styling",
    icon: SquareCheck,
  },
  {
    type: "image",
    label: "Image",
    category: "media",
    description: "Responsive image, photo, or banner",
    icon: ImageIcon,
  },
  {
    type: "divider",
    label: "Divider",
    category: "structure",
    description: "Horizontal separator line",
    icon: Minus,
  },
  {
    type: "spacer",
    label: "Spacer",
    category: "structure",
    description: "Vertical whitespace (8px–120px)",
    icon: Maximize2,
  },
  {
    type: "features",
    label: "Features",
    category: "interactive",
    description: "Feature grid with title, description, and icon",
    icon: LayoutGrid,
  },
  {
    type: "faq",
    label: "FAQ",
    category: "interactive",
    description: "Frequently asked questions accordion",
    icon: HelpCircle,
  },
  {
    type: "form",
    label: "Form Embed",
    category: "interactive",
    description: "Embed an existing Web Form",
    icon: FileText,
  },
  {
    type: "html",
    label: "Custom HTML",
    category: "interactive",
    description: "Raw HTML block for embeds or custom code",
    icon: Code,
  },
];

const CATEGORIES: Array<{ id: CategoryType; label: string }> = [
  { id: "all", label: "All" },
  { id: "headers", label: "Headers" },
  { id: "content", label: "Text" },
  { id: "media", label: "Media" },
  { id: "structure", label: "Layout" },
  { id: "interactive", label: "Interactive" },
];

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function LandingPageBuilder({
  landingPage,
  initialBuilderContent,
  initialSeo,
  availableForms = [],
}: LandingPageBuilderProps) {
  const router = useRouter();
  const isArchived = landingPage.status === "ARCHIVED";

  // Parse initial content
  const initialContent: BuilderContent = useMemo(() => {
    if (
      initialBuilderContent &&
      typeof initialBuilderContent === "object" &&
      Array.isArray(initialBuilderContent.sections) &&
      initialBuilderContent.sections.length > 0
    ) {
      return initialBuilderContent as BuilderContent;
    }
    return {
      version: 1,
      sections: [],
      settings: {
        backgroundColor: "#ffffff",
        contentWidth: 800,
        fontFamily: "sans-serif",
      },
    };
  }, [initialBuilderContent]);

  const [sections, setSections] = useState<BuilderSection[]>(
    initialContent.sections,
  );
  const [settings, setSettings] = useState<BuilderSettings>(
    initialContent.settings || {
      backgroundColor: "#ffffff",
      contentWidth: 800,
      fontFamily: "sans-serif",
    },
  );
  const [seo, setSeo] = useState<{
    title: string;
    description: string;
    ogImage: string;
  }>({
    title: initialSeo?.title || landingPage.name || "",
    description: initialSeo?.description || "",
    ogImage: initialSeo?.ogImage || "",
  });
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    initialContent.sections[0]?.id || null,
  );
  const [collapsedSectionIds, setCollapsedSectionIds] = useState<Set<string>>(
    new Set(),
  );

  // Baseline tracking for dirty state
  const [savedBaselineJson, setSavedBaselineJson] = useState<string>(
    JSON.stringify({
      sections: initialContent.sections,
      settings: initialContent.settings,
      seo: {
        title: initialSeo?.title || landingPage.name || "",
        description: initialSeo?.description || "",
        ogImage: initialSeo?.ogImage || "",
      },
    }),
  );

  // UI State
  const [viewMode, setViewMode] = useState<"builder" | "preview">("builder");
  const [deviceMode, setDeviceMode] = useState<DeviceMode>("desktop");
  const [activeInspectorTab, setActiveInspectorTab] = useState<
    "section" | "canvas" | "seo"
  >("section");
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);

  // Search & Category
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>("all");

  // DnD
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [activeLibraryType, setActiveLibraryType] =
    useState<SectionType | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Derived state
  const currentBaselineJson = JSON.stringify({ sections, settings, seo });
  const isDirty = currentBaselineJson !== savedBaselineJson;

  const selectedSection = useMemo(
    () => sections.find((s) => s.id === selectedSectionId) || null,
    [sections, selectedSectionId],
  );

  const filteredCatalog = useMemo(() => {
    return SECTION_CATALOG.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.category === selectedCategory;
      const matchesSearch =
        searchQuery.trim() === "" ||
        item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  // -------------------------------------------------------------------------
  // Section Management
  // -------------------------------------------------------------------------

  const handleAddSection = (type: SectionType, insertIndex?: number) => {
    if (isArchived) return;
    const newSection = createDefaultSection(type);
    if (
      insertIndex !== undefined &&
      insertIndex >= 0 &&
      insertIndex <= sections.length
    ) {
      const next = [...sections];
      next.splice(insertIndex, 0, newSection);
      setSections(next);
    } else {
      setSections((prev) => [...prev, newSection]);
    }
    setSelectedSectionId(newSection.id);
    setActiveInspectorTab("section");
    toast.success(`Added ${type} block.`);
  };

  const handleDeleteSection = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (isArchived) return;
    setSections((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      if (selectedSectionId === id) {
        setSelectedSectionId(filtered[0]?.id || null);
      }
      return filtered;
    });
    toast.success("Block removed.");
  };

  const handleDuplicateSection = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (isArchived) return;
    const index = sections.findIndex((s) => s.id === id);
    if (index === -1) return;
    const original = sections[index]!;
    const duplicated: BuilderSection = {
      ...original,
      id: `sec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    };
    const nextSections = [...sections];
    nextSections.splice(index + 1, 0, duplicated);
    setSections(nextSections);
    setSelectedSectionId(duplicated.id);
    toast.success(`Duplicated ${original.type} block.`);
  };

  const handleMoveUp = (index: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (isArchived || index <= 0) return;
    const next = [...sections];
    const item = next[index]!;
    next[index] = next[index - 1]!;
    next[index - 1] = item;
    setSections(next);
  };

  const handleMoveDown = (index: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (isArchived || index >= sections.length - 1) return;
    const next = [...sections];
    const item = next[index]!;
    next[index] = next[index + 1]!;
    next[index + 1] = item;
    setSections(next);
  };

  const handleToggleCollapse = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCollapsedSectionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleCollapseAll = () => {
    if (collapsedSectionIds.size === sections.length) {
      setCollapsedSectionIds(new Set());
    } else {
      setCollapsedSectionIds(new Set(sections.map((s) => s.id)));
    }
  };

  const handleUpdateSection = (updated: BuilderSection) => {
    if (isArchived) return;
    setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleReset = () => {
    if (!isDirty) return;
    const parsed = JSON.parse(savedBaselineJson) as {
      sections: BuilderSection[];
      settings: BuilderSettings;
      seo?: { title: string; description: string; ogImage: string };
    };
    setSections(parsed.sections);
    setSettings(parsed.settings);
    if (parsed.seo) setSeo(parsed.seo);
    setSelectedSectionId(parsed.sections[0]?.id || null);
    toast.success("Reverted to last saved version.");
  };

  // -------------------------------------------------------------------------
  // Save / Publish / Archive
  // -------------------------------------------------------------------------

  const handleSave = useCallback(async () => {
    if (isArchived) {
      toast.error("Archived pages cannot be edited.");
      return;
    }
    setIsSaving(true);
    try {
      const payload = {
        builderContent: { version: 1, sections, settings },
        seo,
      };
      const res = await updateLandingPageBuilder(landingPage.id, payload);
      if (res.success) {
        setSavedBaselineJson(JSON.stringify({ sections, settings, seo }));
        toast.success("Draft saved successfully.");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to save draft.");
      }
    } catch {
      toast.error("An unexpected error occurred while saving.");
    } finally {
      setIsSaving(false);
    }
  }, [isArchived, sections, settings, seo, landingPage.id, router]);

  const handlePublish = useCallback(async () => {
    if (isArchived) return;
    // Save first, then publish
    setIsPublishing(true);
    try {
      // Ensure latest draft is saved
      const savePayload = {
        builderContent: { version: 1, sections, settings },
        seo,
      };
      const saveRes = await updateLandingPageBuilder(
        landingPage.id,
        savePayload,
      );
      if (!saveRes.success) {
        toast.error(saveRes.error || "Failed to save before publishing.");
        return;
      }

      const pubRes = await publishLandingPage(landingPage.id);
      if (pubRes.success) {
        setSavedBaselineJson(JSON.stringify({ sections, settings }));
        toast.success("Landing page published!");
        router.refresh();
      } else {
        toast.error(pubRes.error || "Failed to publish.");
      }
    } catch {
      toast.error("An unexpected error occurred while publishing.");
    } finally {
      setIsPublishing(false);
    }
  }, [isArchived, sections, settings, landingPage.id, router]);

  const handleArchive = useCallback(async () => {
    setIsArchiving(true);
    try {
      const res = await archiveLandingPage(landingPage.id);
      if (res.success) {
        toast.success("Landing page archived.");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to archive.");
      }
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsArchiving(false);
    }
  }, [landingPage.id, router]);

  // Ctrl+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave]);

  // -------------------------------------------------------------------------
  // DnD Handlers
  // -------------------------------------------------------------------------

  const handleDragStart = (event: DragStartEvent) => {
    const activeId = String(event.active.id);
    if (activeId.startsWith("lib-")) {
      setActiveLibraryType(activeId.replace("lib-", "") as SectionType);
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

    if (activeId.startsWith("lib-")) {
      const type = activeId.replace("lib-", "") as SectionType;
      if (overId === "canvas-drop-area") {
        handleAddSection(type);
      } else {
        const overIndex = sections.findIndex((s) => s.id === overId);
        handleAddSection(type, overIndex !== -1 ? overIndex : undefined);
      }
      return;
    }

    if (activeId !== overId) {
      const oldIndex = sections.findIndex((s) => s.id === activeId);
      const newIndex = sections.findIndex((s) => s.id === overId);
      if (oldIndex !== -1 && newIndex !== -1) {
        setSections((items) => arrayMove(items, oldIndex, newIndex));
        toast.success("Block reordered.");
      }
    }
  };

  const activeDraggingSection = useMemo(() => {
    if (!activeDragId) return null;
    return sections.find((s) => s.id === activeDragId) || null;
  }, [activeDragId, sections]);

  // -------------------------------------------------------------------------
  // Preview HTML Generation
  // -------------------------------------------------------------------------

  const previewHtml = useMemo(() => {
    return generateLandingPageHtml(sections, settings);
  }, [sections, settings]);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex flex-col h-full w-full bg-background overflow-hidden">
        {/* ============ TOP TOOLBAR ============ */}
        <header className="h-14 border-b bg-card px-4 flex items-center justify-between gap-3 shrink-0 z-10">
          {/* Left: Back & Meta */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/landing-pages"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-md hover:bg-muted"
              title="Back to Landing Pages"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2 truncate">
              <h1 className="text-base font-semibold text-foreground truncate max-w-[180px] sm:max-w-[300px]">
                {landingPage.name}
              </h1>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${LP_STATUS_COLORS[landingPage.status] || ""}`}
              >
                {landingPage.status}
              </span>
              {isDirty && !isArchived && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Unsaved
                </span>
              )}
            </div>
          </div>

          {/* Center: View & Device Controls */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border">
              <Button
                type="button"
                variant={viewMode === "builder" ? "secondary" : "ghost"}
                size="sm"
                className="h-7 px-2.5 text-sm gap-1.5"
                onClick={() => setViewMode("builder")}
              >
                <Sliders className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Canvas</span>
              </Button>
              <Button
                type="button"
                variant={viewMode === "preview" ? "secondary" : "ghost"}
                size="sm"
                className="h-7 px-2.5 text-sm gap-1.5"
                onClick={() => setViewMode("preview")}
              >
                <Eye className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Preview</span>
              </Button>
            </div>

            {/* Device Switcher */}
            {viewMode === "preview" && (
              <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border">
                <Button
                  type="button"
                  variant={deviceMode === "desktop" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-2 text-sm"
                  onClick={() => setDeviceMode("desktop")}
                  title="Desktop (1280px)"
                >
                  <Monitor className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant={deviceMode === "tablet" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-2 text-sm"
                  onClick={() => setDeviceMode("tablet")}
                  title="Tablet (768px)"
                >
                  <Tablet className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant={deviceMode === "mobile" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-2 text-sm"
                  onClick={() => setDeviceMode("mobile")}
                  title="Mobile (375px)"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReset}
              disabled={!isDirty || isSaving || isArchived}
              className="h-8 text-sm gap-1.5 hidden sm:inline-flex"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>

            {!isArchived && landingPage.status !== "ARCHIVED" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleArchive}
                disabled={isArchiving || isSaving || isPublishing}
                className="h-8 text-sm gap-1.5 hidden lg:inline-flex"
              >
                {isArchiving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Archive className="h-3.5 w-3.5" />
                )}
                Archive
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSave}
              disabled={isSaving || isArchived}
              className="h-8 text-sm gap-1.5 min-w-[80px]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  Save
                </>
              )}
            </Button>

            {!isArchived && (
              <Button
                type="button"
                size="sm"
                onClick={handlePublish}
                disabled={isPublishing || isSaving || isArchived}
                className="h-8 text-sm gap-1.5 min-w-[96px]"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Publishing...
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Publish
                  </>
                )}
              </Button>
            )}
          </div>
        </header>

        {/* Archived Warning */}
        {isArchived && (
          <div className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-sm shrink-0">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="flex-1">
              <span className="font-semibold">
                Landing page is archived (read-only).
              </span>{" "}
              Restore it to make changes.
            </div>
          </div>
        )}

        {/* Slug Info Bar */}
        <div className="h-8 border-b bg-muted/30 px-4 flex items-center gap-2 text-[11px] text-muted-foreground shrink-0">
          <Globe className="h-3 w-3" />
          <span>Public URL:</span>
          <code className="font-mono bg-muted px-1.5 py-0.5 rounded text-foreground">
            /public/pages/{landingPage.slug}
          </code>
        </div>

        {/* ============ MAIN WORKSPACE ============ */}
        <div className="flex-1 flex overflow-hidden">
          {viewMode === "builder" && (
            <>
              {/* LEFT SIDEBAR: Block Palette */}
              <aside className="w-72 border-r bg-card flex flex-col shrink-0 overflow-hidden">
                <div className="p-3 border-b bg-muted/20 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground uppercase tracking-wider">
                      <Layers className="h-3.5 w-3.5 text-primary" />
                      Block Library
                    </div>
                    <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded font-mono">
                      {filteredCatalog.length} blocks
                    </span>
                  </div>

                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search blocks..."
                      className="h-8 pl-8 pr-7 text-sm bg-background"
                      disabled={isArchived}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2 top-2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors ${
                          selectedCategory === cat.id
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 p-3 overflow-y-auto space-y-2">
                  {filteredCatalog.length === 0 ? (
                    <div className="p-6 text-center text-sm text-muted-foreground">
                      No blocks match your search.
                    </div>
                  ) : (
                    filteredCatalog.map((item) => (
                      <LibraryDraggableItem
                        key={item.type}
                        item={item}
                        onAdd={() => handleAddSection(item.type)}
                        disabled={isArchived}
                      />
                    ))
                  )}
                </div>
              </aside>

              {/* CENTER: Canvas */}
              <CanvasDropArea
                sections={sections}
                selectedSectionId={selectedSectionId}
                collapsedSectionIds={collapsedSectionIds}
                isArchived={isArchived}
                onSelectSection={(id) => {
                  setSelectedSectionId(id);
                  setActiveInspectorTab("section");
                }}
                onDeleteSection={handleDeleteSection}
                onDuplicateSection={handleDuplicateSection}
                onMoveUp={handleMoveUp}
                onMoveDown={handleMoveDown}
                onToggleCollapse={handleToggleCollapse}
                onToggleCollapseAll={handleToggleCollapseAll}
                onAddSection={handleAddSection}
              />

              {/* RIGHT SIDEBAR: Property Inspector */}
              <aside className="w-80 border-l bg-card flex flex-col shrink-0 overflow-hidden">
                <div className="p-2 border-b bg-muted/20 flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      activeInspectorTab === "section" ? "secondary" : "ghost"
                    }
                    onClick={() => setActiveInspectorTab("section")}
                    className="flex-1 h-7 text-sm gap-1.5"
                  >
                    <Sliders className="h-3 w-3" />
                    Block Properties
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      activeInspectorTab === "canvas" ? "secondary" : "ghost"
                    }
                    onClick={() => setActiveInspectorTab("canvas")}
                    className="flex-1 h-7 text-sm gap-1.5"
                  >
                    <Palette className="h-3 w-3" />
                    Style
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      activeInspectorTab === "seo" ? "secondary" : "ghost"
                    }
                    onClick={() => setActiveInspectorTab("seo")}
                    className="flex-1 h-7 text-sm gap-1.5"
                  >
                    <Globe className="h-3 w-3" />
                    SEO
                  </Button>
                </div>

                <div className="p-4 flex-1 overflow-y-auto">
                  {activeInspectorTab === "seo" ? (
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">SEO Title</Label>
                        <Input
                          value={seo.title}
                          onChange={(e) =>
                            setSeo({ ...seo, title: e.target.value })
                          }
                          disabled={isArchived}
                          placeholder={landingPage.name}
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">
                          Meta Description
                        </Label>
                        <textarea
                          rows={3}
                          value={seo.description}
                          onChange={(e) =>
                            setSeo({ ...seo, description: e.target.value })
                          }
                          disabled={isArchived}
                          placeholder="Brief summary for search engines and social previews..."
                          className="w-full p-2 text-sm rounded-md border bg-background resize-none focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium">
                          Open Graph Image URL
                        </Label>
                        <Input
                          type="url"
                          value={seo.ogImage}
                          onChange={(e) =>
                            setSeo({ ...seo, ogImage: e.target.value })
                          }
                          disabled={isArchived}
                          placeholder="https://..."
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>
                  ) : activeInspectorTab === "canvas" ? (
                    <CanvasSettingsEditor
                      settings={settings}
                      onChange={setSettings}
                      disabled={isArchived}
                    />
                  ) : selectedSection ? (
                    <SectionPropertyEditor
                      section={selectedSection}
                      onChange={handleUpdateSection}
                      disabled={isArchived}
                      availableForms={availableForms}
                    />
                  ) : (
                    <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
                      <Sliders className="h-8 w-8 text-muted-foreground/40 mb-2" />
                      <p className="text-sm font-medium">No Block Selected</p>
                      <p className="text-[11px] mt-1">
                        Click any block on the canvas to configure its
                        properties.
                      </p>
                    </div>
                  )}
                </div>
              </aside>
            </>
          )}

          {/* PREVIEW VIEW */}
          {viewMode === "preview" && (
            <div className="flex-1 bg-slate-100 dark:bg-slate-950 p-6 flex flex-col items-center justify-start overflow-y-auto">
              <div
                className="bg-white rounded-lg shadow-xl overflow-hidden transition-all duration-300 w-full"
                style={{
                  maxWidth:
                    deviceMode === "mobile"
                      ? "375px"
                      : deviceMode === "tablet"
                        ? "768px"
                        : `${settings.contentWidth || 800}px`,
                  minHeight: "560px",
                }}
              >
                <iframe
                  srcDoc={previewHtml}
                  title="Landing Page Preview"
                  className="w-full border-0"
                  style={{ minHeight: "560px", height: "100%" }}
                  sandbox="allow-same-origin"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Drag Overlay Ghost */}
      <DragOverlay>
        {activeLibraryType ? (
          <div className="p-3 rounded-lg border-2 border-primary bg-card shadow-2xl flex items-center gap-2.5 opacity-90 w-56">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold capitalize">
              {activeLibraryType} block
            </span>
          </div>
        ) : activeDraggingSection ? (
          <div className="p-3 rounded-lg border-2 border-primary bg-card shadow-2xl flex items-center justify-between gap-3 opacity-95 w-80">
            <div className="flex items-center gap-2">
              <GripVertical className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold capitalize">
                {activeDraggingSection.type} block
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground">Moving...</span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

// ---------------------------------------------------------------------------
// Library Draggable Item
// ---------------------------------------------------------------------------

function LibraryDraggableItem({
  item,
  onAdd,
  disabled,
}: {
  item: CatalogItem;
  onAdd: () => void;
  disabled?: boolean;
}) {
  const Icon = item.icon;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `lib-${item.type}`,
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onAdd}
      className={`w-full text-left p-2.5 rounded-lg border border-border/80 bg-background hover:bg-accent/60 hover:border-primary/40 hover:shadow-xs transition-all flex items-start gap-3 group cursor-grab active:cursor-grabbing select-none ${
        isDragging ? "opacity-40 border-primary ring-2 ring-primary/20" : ""
      } ${disabled ? "opacity-50 cursor-not-allowed pointer-events-none" : ""}`}
    >
      <div className="p-2 rounded-md bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-foreground flex items-center justify-between">
          <span>{item.label}</span>
          <Plus className="h-3 w-3 text-muted-foreground group-hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
        <p className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5">
          {item.description}
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Canvas Drop Area
// ---------------------------------------------------------------------------

function CanvasDropArea({
  sections,
  selectedSectionId,
  collapsedSectionIds,
  isArchived,
  onSelectSection,
  onDeleteSection,
  onDuplicateSection,
  onMoveUp,
  onMoveDown,
  onToggleCollapse,
  onToggleCollapseAll,
  onAddSection,
}: {
  sections: BuilderSection[];
  selectedSectionId: string | null;
  collapsedSectionIds: Set<string>;
  isArchived: boolean;
  onSelectSection: (id: string) => void;
  onDeleteSection: (id: string, e?: React.MouseEvent) => void;
  onDuplicateSection: (id: string, e?: React.MouseEvent) => void;
  onMoveUp: (idx: number, e?: React.MouseEvent) => void;
  onMoveDown: (idx: number, e?: React.MouseEvent) => void;
  onToggleCollapse: (id: string, e?: React.MouseEvent) => void;
  onToggleCollapseAll: () => void;
  onAddSection: (type: SectionType) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: "canvas-drop-area" });

  return (
    <main
      ref={setNodeRef}
      className={`flex-1 bg-slate-100 dark:bg-slate-900/60 overflow-y-auto p-4 sm:p-6 flex flex-col items-center justify-start transition-colors ${
        isOver ? "bg-primary/5 ring-2 ring-primary/20 ring-inset" : ""
      }`}
    >
      <div className="w-full max-w-[720px] flex flex-col gap-3">
        {sections.length > 0 && (
          <div className="flex items-center justify-between px-1 text-sm text-muted-foreground">
            <span className="font-medium text-[11px]">
              {sections.length} {sections.length === 1 ? "block" : "blocks"} on
              canvas
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onToggleCollapseAll}
              className="h-6 text-[11px] px-2 gap-1"
            >
              <ChevronsUpDown className="h-3 w-3" />
              {collapsedSectionIds.size === sections.length
                ? "Expand All"
                : "Collapse All"}
            </Button>
          </div>
        )}

        {sections.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed rounded-xl bg-card">
            <div className="p-4 rounded-full bg-primary/10 text-primary mb-3">
              <Layers className="h-8 w-8" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              Canvas is empty
            </h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">
              Drag blocks from the library on the left or click below to start
              with a Hero section.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => onAddSection("hero")}
              disabled={isArchived}
              className="mt-4 text-sm gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Hero Block
            </Button>
          </div>
        ) : (
          <SortableContext
            items={sections.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            {sections.map((section, idx) => (
              <SortableSectionItem
                key={section.id}
                section={section}
                index={idx}
                totalCount={sections.length}
                isSelected={section.id === selectedSectionId}
                isCollapsed={collapsedSectionIds.has(section.id)}
                isArchived={isArchived}
                onSelect={() => onSelectSection(section.id)}
                onDelete={(e) => onDeleteSection(section.id, e)}
                onDuplicate={(e) => onDuplicateSection(section.id, e)}
                onMoveUp={(e) => onMoveUp(idx, e)}
                onMoveDown={(e) => onMoveDown(idx, e)}
                onToggleCollapse={(e) => onToggleCollapse(section.id, e)}
              />
            ))}
          </SortableContext>
        )}
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Sortable Section Item
// ---------------------------------------------------------------------------

function SortableSectionItem({
  section,
  index,
  totalCount,
  isSelected,
  isCollapsed,
  isArchived,
  onSelect,
  onDelete,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  onToggleCollapse,
}: {
  section: BuilderSection;
  index: number;
  totalCount: number;
  isSelected: boolean;
  isCollapsed: boolean;
  isArchived: boolean;
  onSelect: () => void;
  onDelete: (e?: React.MouseEvent) => void;
  onDuplicate: (e?: React.MouseEvent) => void;
  onMoveUp: (e?: React.MouseEvent) => void;
  onMoveDown: (e?: React.MouseEvent) => void;
  onToggleCollapse: (e?: React.MouseEvent) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: section.id,
    disabled: isArchived,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`group relative bg-white dark:bg-card rounded-lg border transition-all cursor-pointer shadow-xs ${
        isSelected
          ? "ring-2 ring-primary border-primary shadow-md"
          : "border-border hover:border-primary/50"
      }`}
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b bg-muted/40 text-[11px] rounded-t-lg">
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-background cursor-grab active:cursor-grabbing"
            title="Drag to reorder"
            onClick={(e) => e.stopPropagation()}
            disabled={isArchived}
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-0.5 rounded text-muted-foreground hover:text-foreground"
            title={isCollapsed ? "Expand" : "Collapse"}
          >
            {isCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
          <span className="capitalize font-semibold">{section.type}</span>
          <span className="text-[10px] font-mono text-muted-foreground">
            #{index + 1}
          </span>
        </div>

        <div
          className="flex items-center gap-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={index === 0 || isArchived}
            onClick={onMoveUp}
            className="h-6 w-6 p-0 hover:bg-background"
            title="Move Up"
          >
            <ArrowUp className="h-3 w-3" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={index === totalCount - 1 || isArchived}
            onClick={onMoveDown}
            className="h-6 w-6 p-0 hover:bg-background"
            title="Move Down"
          >
            <ArrowDown className="h-3 w-3" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isArchived}
            onClick={onDuplicate}
            className="h-6 w-6 p-0 hover:bg-background"
            title="Duplicate"
          >
            <Copy className="h-3 w-3" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isArchived}
            onClick={onDelete}
            className="h-6 w-6 p-0 hover:bg-destructive/10 text-destructive"
            title="Delete"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Body Preview */}
      {!isCollapsed && (
        <div className="p-4 overflow-hidden">
          <CanvasSectionPreview section={section} />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Canvas Section Preview (visual representation on the canvas)
// ---------------------------------------------------------------------------

function CanvasSectionPreview({ section }: { section: BuilderSection }) {
  switch (section.type) {
    case "hero":
      return (
        <div
          className="p-6 rounded-md text-center"
          style={{
            backgroundColor: section.backgroundColor,
            color: section.textColor,
            textAlign: section.alignment,
          }}
        >
          <h2 className="text-xl font-bold mb-2">{section.title}</h2>
          <p className="text-sm opacity-90 mb-4 whitespace-pre-wrap">
            {section.description}
          </p>
          {section.buttonText && (
            <div style={{ textAlign: section.alignment }}>
              <span
                className="inline-block px-5 py-2 text-sm font-semibold rounded-md shadow-xs"
                style={{
                  backgroundColor: section.buttonBgColor,
                  color: section.buttonTextColor,
                }}
              >
                {section.buttonText}
              </span>
            </div>
          )}
        </div>
      );

    case "heading": {
      const sizeClass =
        section.level === "h1"
          ? "text-2xl"
          : section.level === "h3"
            ? "text-base"
            : "text-lg";
      return (
        <div style={{ textAlign: section.alignment }}>
          <h2
            className={`font-bold ${sizeClass}`}
            style={{ color: section.textColor || "#111827" }}
          >
            {section.text || "Heading text"}
          </h2>
        </div>
      );
    }

    case "paragraph":
      return (
        <div style={{ textAlign: section.alignment }}>
          <p
            className="text-sm leading-relaxed whitespace-pre-wrap"
            style={{ color: section.textColor || "#374151" }}
          >
            {section.text || "Paragraph text goes here..."}
          </p>
        </div>
      );

    case "button":
      return (
        <div style={{ textAlign: section.alignment }}>
          <span
            className="inline-block px-5 py-2 text-sm font-semibold shadow-xs"
            style={{
              backgroundColor: section.backgroundColor,
              color: section.textColor,
              borderRadius: `${section.borderRadius ?? 6}px`,
            }}
          >
            {section.text || "Button Text"}
          </span>
        </div>
      );

    case "image":
      return (
        <div style={{ textAlign: section.alignment }}>
          {section.url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={section.url}
              alt={section.alt || ""}
              className="rounded-md object-cover max-h-64 inline-block"
              style={{ maxWidth: "100%", width: `${section.width}px` }}
            />
          ) : (
            <div className="h-32 bg-muted flex items-center justify-center text-sm text-muted-foreground rounded-md border border-dashed">
              No image URL set
            </div>
          )}
        </div>
      );

    case "divider":
      return (
        <div style={{ padding: `${section.margin / 2}px 0` }}>
          <hr
            style={{
              borderColor: section.color,
              borderWidth: `${section.thickness}px`,
              borderStyle: "solid",
            }}
          />
        </div>
      );

    case "spacer":
      return (
        <div
          className="bg-muted/40 border border-dashed border-muted-foreground/20 rounded flex items-center justify-center text-[10px] text-muted-foreground font-mono"
          style={{ height: `${section.height}px` }}
        >
          {section.height}px Spacer
        </div>
      );

    case "features":
      return (
        <div style={{ backgroundColor: section.backgroundColor }}>
          <div
            className={`grid gap-4`}
            style={{ gridTemplateColumns: `repeat(${section.columns}, 1fr)` }}
          >
            {section.features.map(
              (
                feat: { title: string; description: string; icon?: string },
                idx: number,
              ) => (
                <div
                  key={idx}
                  className="p-4 border rounded-md text-center bg-white dark:bg-card"
                >
                  {feat.icon && (
                    <div className="text-2xl mb-2">{feat.icon}</div>
                  )}
                  <h4
                    className="text-sm font-semibold mb-1"
                    style={{ color: section.textColor }}
                  >
                    {feat.title}
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    {feat.description}
                  </p>
                </div>
              ),
            )}
          </div>
        </div>
      );

    case "faq":
      return (
        <div
          className="space-y-2"
          style={{ backgroundColor: section.backgroundColor }}
        >
          {section.faqs.map(
            (faq: { question: string; answer: string }, idx: number) => (
              <div
                key={idx}
                className="border rounded-md p-3 bg-white dark:bg-card"
              >
                <h4
                  className="text-sm font-semibold mb-1"
                  style={{ color: section.textColor }}
                >
                  Q: {faq.question}
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  {faq.answer}
                </p>
              </div>
            ),
          )}
        </div>
      );

    case "form":
      return (
        <div
          className="border-2 border-dashed rounded-md flex items-center justify-center"
          style={{
            backgroundColor: section.backgroundColor,
            padding: `${section.padding}px`,
            borderRadius: `${section.borderRadius}px`,
          }}
        >
          <div className="text-center text-muted-foreground">
            <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm font-medium">
              {section.formId
                ? `Embedded Form: ${section.formId}`
                : "No form selected"}
            </p>
            <p className="text-[10px] mt-0.5">
              Configure the Form ID in the property inspector
            </p>
          </div>
        </div>
      );

    case "html":
      return (
        <div className="border rounded-md bg-slate-50 dark:bg-slate-900 p-3">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-2">
            <Code className="h-3 w-3" />
            Custom HTML Block
          </div>
          <pre className="text-[11px] font-mono text-foreground overflow-hidden whitespace-pre-wrap max-h-24">
            {section.content || "<div>Custom HTML</div>"}
          </pre>
        </div>
      );

    case "footer":
      return (
        <div
          className="p-4 rounded-md text-center text-sm border"
          style={{
            backgroundColor: section.backgroundColor,
            color: section.textColor,
          }}
        >
          <p className="font-semibold text-foreground mb-1">
            {section.companyName}
          </p>
          <p className="text-[11px] mb-2">{section.address}</p>
          <p className="text-[11px] underline opacity-80">
            {section.unsubscribeText}
          </p>
        </div>
      );

    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Canvas Settings Editor
// ---------------------------------------------------------------------------

function CanvasSettingsEditor({
  settings,
  onChange,
  disabled,
}: {
  settings: BuilderSettings;
  onChange: (updated: BuilderSettings) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Content Max Width</Label>
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {settings.contentWidth || 800}px
          </span>
        </div>
        <input
          type="range"
          min={480}
          max={1200}
          step={10}
          value={settings.contentWidth || 800}
          onChange={(e) =>
            onChange({ ...settings, contentWidth: Number(e.target.value) })
          }
          disabled={disabled}
          className="w-full cursor-pointer accent-primary"
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Page Background Color</Label>
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            value={settings.backgroundColor || "#ffffff"}
            onChange={(e) =>
              onChange({ ...settings, backgroundColor: e.target.value })
            }
            disabled={disabled}
            className="h-7 w-7 rounded cursor-pointer border p-0.5"
          />
          <Input
            value={settings.backgroundColor || "#ffffff"}
            onChange={(e) =>
              onChange({ ...settings, backgroundColor: e.target.value })
            }
            disabled={disabled}
            className="h-7 text-sm font-mono"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Font Family</Label>
        <select
          value={settings.fontFamily || "sans-serif"}
          onChange={(e) =>
            onChange({ ...settings, fontFamily: e.target.value })
          }
          disabled={disabled}
          className="w-full h-8 px-2 rounded-md border bg-background text-sm"
        >
          <option value="sans-serif">System Sans-Serif</option>
          <option value="Arial, Helvetica, sans-serif">
            Arial / Helvetica
          </option>
          <option value="'Segoe UI', Tahoma, Geneva, Verdana, sans-serif">
            Segoe UI
          </option>
          <option value="Georgia, serif">Georgia</option>
          <option value="'Inter', sans-serif">Inter</option>
        </select>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section Property Editor
// ---------------------------------------------------------------------------

function SectionPropertyEditor({
  section,
  onChange,
  disabled,
  availableForms = [],
}: {
  section: BuilderSection;
  onChange: (updated: BuilderSection) => void;
  disabled?: boolean;
  availableForms?: LandingPageFormOption[];
}) {
  switch (section.type) {
    case "hero":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Hero Title</Label>
            <Input
              value={section.title}
              onChange={(e) => onChange({ ...section, title: e.target.value })}
              disabled={disabled}
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Description</Label>
            <textarea
              value={section.description}
              onChange={(e) =>
                onChange({ ...section, description: e.target.value })
              }
              disabled={disabled}
              rows={3}
              className="w-full p-2 text-sm rounded-md border bg-background resize-none focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ColorField
              label="Background"
              value={section.backgroundColor}
              onChange={(val) => onChange({ ...section, backgroundColor: val })}
              disabled={disabled}
            />
            <ColorField
              label="Text Color"
              value={section.textColor}
              onChange={(val) => onChange({ ...section, textColor: val })}
              disabled={disabled}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Alignment</Label>
            <AlignmentPicker
              value={section.alignment}
              onChange={(val) => onChange({ ...section, alignment: val })}
              disabled={disabled}
            />
          </div>
          <div className="pt-2 border-t space-y-3">
            <div className="text-sm font-semibold text-foreground">
              Action Button
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Button Text</Label>
              <Input
                value={section.buttonText}
                onChange={(e) =>
                  onChange({ ...section, buttonText: e.target.value })
                }
                disabled={disabled}
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Button URL</Label>
              <Input
                value={section.buttonUrl}
                onChange={(e) =>
                  onChange({ ...section, buttonUrl: e.target.value })
                }
                disabled={disabled}
                className="h-8 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ColorField
                label="Btn Background"
                value={section.buttonBgColor}
                onChange={(val) => onChange({ ...section, buttonBgColor: val })}
                disabled={disabled}
              />
              <ColorField
                label="Btn Text Color"
                value={section.buttonTextColor}
                onChange={(val) =>
                  onChange({ ...section, buttonTextColor: val })
                }
                disabled={disabled}
              />
            </div>
          </div>
        </div>
      );

    case "heading":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Heading Text</Label>
            <Input
              value={section.text}
              onChange={(e) => onChange({ ...section, text: e.target.value })}
              disabled={disabled}
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Heading Level</Label>
            <div className="grid grid-cols-3 gap-1 bg-muted/60 p-0.5 rounded-lg border">
              {(["h1", "h2", "h3"] as const).map((lvl) => (
                <Button
                  key={lvl}
                  type="button"
                  size="sm"
                  variant={section.level === lvl ? "secondary" : "ghost"}
                  onClick={() => onChange({ ...section, level: lvl })}
                  disabled={disabled}
                  className="h-7 text-sm uppercase font-mono"
                >
                  {lvl}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Alignment</Label>
            <AlignmentPicker
              value={section.alignment}
              onChange={(val) => onChange({ ...section, alignment: val })}
              disabled={disabled}
            />
          </div>
          <ColorField
            label="Text Color"
            value={section.textColor}
            onChange={(val) => onChange({ ...section, textColor: val })}
            disabled={disabled}
          />
        </div>
      );

    case "paragraph":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Paragraph Text</Label>
            <textarea
              value={section.text}
              onChange={(e) => onChange({ ...section, text: e.target.value })}
              disabled={disabled}
              rows={6}
              className="w-full p-2.5 text-sm rounded-md border bg-background resize-none focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Alignment</Label>
            <AlignmentPicker
              value={section.alignment}
              onChange={(val) => onChange({ ...section, alignment: val })}
              disabled={disabled}
            />
          </div>
          <ColorField
            label="Text Color"
            value={section.textColor}
            onChange={(val) => onChange({ ...section, textColor: val })}
            disabled={disabled}
          />
        </div>
      );

    case "button":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Button Label</Label>
            <Input
              value={section.text}
              onChange={(e) => onChange({ ...section, text: e.target.value })}
              disabled={disabled}
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Destination URL</Label>
            <Input
              value={section.url}
              onChange={(e) => onChange({ ...section, url: e.target.value })}
              disabled={disabled}
              placeholder="https://example.com"
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Alignment</Label>
            <AlignmentPicker
              value={section.alignment}
              onChange={(val) => onChange({ ...section, alignment: val })}
              disabled={disabled}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ColorField
              label="Background"
              value={section.backgroundColor}
              onChange={(val) => onChange({ ...section, backgroundColor: val })}
              disabled={disabled}
            />
            <ColorField
              label="Text Color"
              value={section.textColor}
              onChange={(val) => onChange({ ...section, textColor: val })}
              disabled={disabled}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <Label className="text-sm font-medium">Border Radius</Label>
              <span className="text-muted-foreground">
                {section.borderRadius ?? 6}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              value={section.borderRadius ?? 6}
              onChange={(e) =>
                onChange({ ...section, borderRadius: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full cursor-pointer accent-primary"
            />
          </div>
        </div>
      );

    case "image":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Image URL</Label>
            <Input
              value={section.url}
              onChange={(e) => onChange({ ...section, url: e.target.value })}
              disabled={disabled}
              placeholder="https://example.com/image.jpg"
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Alt Text</Label>
            <Input
              value={section.alt}
              onChange={(e) => onChange({ ...section, alt: e.target.value })}
              disabled={disabled}
              placeholder="Image description"
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Link URL (Optional)</Label>
            <Input
              value={section.linkUrl || ""}
              onChange={(e) =>
                onChange({ ...section, linkUrl: e.target.value || null })
              }
              disabled={disabled}
              placeholder="https://example.com"
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <Label className="text-sm font-medium">Display Width</Label>
              <span className="text-muted-foreground">{section.width}px</span>
            </div>
            <input
              type="range"
              min={100}
              max={600}
              step={10}
              value={section.width}
              onChange={(e) =>
                onChange({ ...section, width: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full cursor-pointer accent-primary"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Alignment</Label>
            <AlignmentPicker
              value={section.alignment}
              onChange={(val) => onChange({ ...section, alignment: val })}
              disabled={disabled}
            />
          </div>
        </div>
      );

    case "divider":
      return (
        <div className="space-y-4">
          <ColorField
            label="Line Color"
            value={section.color}
            onChange={(val) => onChange({ ...section, color: val })}
            disabled={disabled}
          />
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <Label className="text-sm font-medium">Thickness</Label>
              <span className="text-muted-foreground">
                {section.thickness}px
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={8}
              value={section.thickness}
              onChange={(e) =>
                onChange({ ...section, thickness: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full cursor-pointer accent-primary"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <Label className="text-sm font-medium">Vertical Margin</Label>
              <span className="text-muted-foreground">{section.margin}px</span>
            </div>
            <input
              type="range"
              min={8}
              max={48}
              step={4}
              value={section.margin}
              onChange={(e) =>
                onChange({ ...section, margin: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full cursor-pointer accent-primary"
            />
          </div>
        </div>
      );

    case "spacer":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <Label className="text-sm font-medium">Height</Label>
              <span className="text-muted-foreground">{section.height}px</span>
            </div>
            <input
              type="range"
              min={8}
              max={100}
              step={4}
              value={section.height}
              onChange={(e) =>
                onChange({ ...section, height: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full cursor-pointer accent-primary"
            />
          </div>
        </div>
      );

    case "features":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <Label className="text-sm font-medium">Columns</Label>
              <span className="text-muted-foreground">{section.columns}</span>
            </div>
            <input
              type="range"
              min={1}
              max={4}
              value={section.columns}
              onChange={(e) =>
                onChange({ ...section, columns: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full cursor-pointer accent-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ColorField
              label="Background"
              value={section.backgroundColor}
              onChange={(val) => onChange({ ...section, backgroundColor: val })}
              disabled={disabled}
            />
            <ColorField
              label="Text Color"
              value={section.textColor}
              onChange={(val) => onChange({ ...section, textColor: val })}
              disabled={disabled}
            />
          </div>
          <div className="pt-2 border-t space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">
                Features ({section.features.length})
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-6 text-[11px] px-2 gap-1"
                disabled={disabled}
                onClick={() =>
                  onChange({
                    ...section,
                    features: [
                      ...section.features,
                      {
                        title: `Feature ${section.features.length + 1}`,
                        description: "Description",
                      },
                    ],
                  })
                }
              >
                <Plus className="h-3 w-3" /> Add
              </Button>
            </div>
            {section.features.map(
              (
                feat: { title: string; description: string; icon?: string },
                idx: number,
              ) => (
                <div
                  key={idx}
                  className="space-y-1.5 p-2 border rounded-md bg-muted/20"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-muted-foreground">
                      Feature #{idx + 1}
                    </span>
                    {section.features.length > 1 && (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          onChange({
                            ...section,
                            features: section.features.filter(
                              (_: unknown, i: number) => i !== idx,
                            ),
                          })
                        }
                        className="text-destructive hover:text-destructive/80 p-0.5"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <Input
                    value={feat.title}
                    onChange={(e) => {
                      const updated = [...section.features];
                      updated[idx] = {
                        title: e.target.value,
                        description: feat.description,
                        icon: feat.icon,
                      };
                      onChange({ ...section, features: updated });
                    }}
                    disabled={disabled}
                    placeholder="Feature title"
                    className="h-7 text-sm"
                  />
                  <Input
                    value={feat.description}
                    onChange={(e) => {
                      const updated = [...section.features];
                      updated[idx] = {
                        title: feat.title,
                        description: e.target.value,
                        icon: feat.icon,
                      };
                      onChange({ ...section, features: updated });
                    }}
                    disabled={disabled}
                    placeholder="Feature description"
                    className="h-7 text-sm"
                  />
                  <Input
                    value={feat.icon || ""}
                    onChange={(e) => {
                      const updated = [...section.features];
                      updated[idx] = {
                        title: feat.title,
                        description: feat.description,
                        icon: e.target.value,
                      };
                      onChange({ ...section, features: updated });
                    }}
                    disabled={disabled}
                    placeholder="Icon emoji (e.g. 🚀)"
                    className="h-7 text-sm"
                  />
                </div>
              ),
            )}
          </div>
        </div>
      );

    case "faq":
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <ColorField
              label="Background"
              value={section.backgroundColor}
              onChange={(val) => onChange({ ...section, backgroundColor: val })}
              disabled={disabled}
            />
            <ColorField
              label="Text Color"
              value={section.textColor}
              onChange={(val) => onChange({ ...section, textColor: val })}
              disabled={disabled}
            />
          </div>
          <div className="pt-2 border-t space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">
                FAQs ({section.faqs.length})
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-6 text-[11px] px-2 gap-1"
                disabled={disabled}
                onClick={() =>
                  onChange({
                    ...section,
                    faqs: [
                      ...section.faqs,
                      { question: "New question?", answer: "Answer here." },
                    ],
                  })
                }
              >
                <Plus className="h-3 w-3" /> Add
              </Button>
            </div>
            {section.faqs.map(
              (faq: { question: string; answer: string }, idx: number) => (
                <div
                  key={idx}
                  className="space-y-1.5 p-2 border rounded-md bg-muted/20"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-muted-foreground">
                      FAQ #{idx + 1}
                    </span>
                    {section.faqs.length > 1 && (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          onChange({
                            ...section,
                            faqs: section.faqs.filter(
                              (_: unknown, i: number) => i !== idx,
                            ),
                          })
                        }
                        className="text-destructive hover:text-destructive/80 p-0.5"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <Input
                    value={faq.question}
                    onChange={(e) => {
                      const updated = [...section.faqs];
                      updated[idx] = {
                        question: e.target.value,
                        answer: faq.answer,
                      };
                      onChange({ ...section, faqs: updated });
                    }}
                    disabled={disabled}
                    placeholder="Question"
                    className="h-7 text-sm"
                  />
                  <textarea
                    value={faq.answer}
                    onChange={(e) => {
                      const updated = [...section.faqs];
                      updated[idx] = {
                        question: faq.question,
                        answer: e.target.value,
                      };
                      onChange({ ...section, faqs: updated });
                    }}
                    disabled={disabled}
                    rows={2}
                    placeholder="Answer"
                    className="w-full p-2 text-sm rounded-md border bg-background resize-none focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              ),
            )}
          </div>
        </div>
      );

    case "form":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Select Web Form</Label>
            {availableForms.length > 0 && (
              <select
                value={section.formId || ""}
                onChange={(e) =>
                  onChange({ ...section, formId: e.target.value || null })
                }
                disabled={disabled}
                className="flex h-8 w-full rounded-md border border-input bg-background px-2.5 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">-- Choose a Form --</option>
                {availableForms.map((f) => {
                  const valueId = f.publicId || f.id;
                  return (
                    <option key={f.id} value={valueId}>
                      {f.name} ({f.status})
                    </option>
                  );
                })}
              </select>
            )}
            <Label className="text-xs text-muted-foreground block pt-1">
              Form Public ID / ID
            </Label>
            <Input
              value={section.formId || ""}
              onChange={(e) =>
                onChange({ ...section, formId: e.target.value || null })
              }
              disabled={disabled}
              placeholder="Select above or paste Web Form ID"
              className="h-8 text-sm font-mono"
            />
          </div>
          <ColorField
            label="Background"
            value={section.backgroundColor}
            onChange={(val) => onChange({ ...section, backgroundColor: val })}
            disabled={disabled}
          />
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <Label className="text-sm font-medium">Padding</Label>
              <span className="text-muted-foreground">{section.padding}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={64}
              step={4}
              value={section.padding}
              onChange={(e) =>
                onChange({ ...section, padding: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full cursor-pointer accent-primary"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <Label className="text-sm font-medium">Border Radius</Label>
              <span className="text-muted-foreground">
                {section.borderRadius}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              value={section.borderRadius}
              onChange={(e) =>
                onChange({ ...section, borderRadius: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full cursor-pointer accent-primary"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <Label className="text-sm font-medium">Max Width</Label>
              <span className="text-muted-foreground">
                {section.maxWidth}px
              </span>
            </div>
            <input
              type="range"
              min={300}
              max={800}
              step={10}
              value={section.maxWidth}
              onChange={(e) =>
                onChange({ ...section, maxWidth: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full cursor-pointer accent-primary"
            />
          </div>
        </div>
      );

    case "html":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">HTML Content</Label>
            <textarea
              value={section.content}
              onChange={(e) =>
                onChange({ ...section, content: e.target.value })
              }
              disabled={disabled}
              rows={10}
              className="w-full p-2.5 text-sm font-mono rounded-md border bg-background resize-none focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed"
              placeholder="<div>Your custom HTML here</div>"
            />
            <p className="text-[10px] text-muted-foreground">
              ⚠ Custom HTML is rendered as-is. Ensure your markup is safe and
              well-formed.
            </p>
          </div>
        </div>
      );

    case "footer":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Company Name</Label>
            <Input
              value={section.companyName}
              onChange={(e) =>
                onChange({ ...section, companyName: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Address</Label>
            <textarea
              value={section.address}
              onChange={(e) =>
                onChange({ ...section, address: e.target.value })
              }
              disabled={disabled}
              rows={2}
              className="w-full p-2 text-sm rounded-md border bg-background resize-none focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Unsubscribe Text</Label>
            <Input
              value={section.unsubscribeText}
              onChange={(e) =>
                onChange({ ...section, unsubscribeText: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ColorField
              label="Background"
              value={section.backgroundColor}
              onChange={(val) => onChange({ ...section, backgroundColor: val })}
              disabled={disabled}
            />
            <ColorField
              label="Text Color"
              value={section.textColor}
              onChange={(val) => onChange({ ...section, textColor: val })}
              disabled={disabled}
            />
          </div>
        </div>
      );

    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Reusable Color Field
// ---------------------------------------------------------------------------

function ColorField({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{label}</Label>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="h-7 w-7 rounded cursor-pointer border p-0.5"
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="h-7 text-sm font-mono"
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Reusable Alignment Picker
// ---------------------------------------------------------------------------

function AlignmentPicker({
  value,
  onChange,
  disabled,
}: {
  value: "left" | "center" | "right";
  onChange: (val: "left" | "center" | "right") => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-3 gap-1 bg-muted/60 p-0.5 rounded-lg border">
      <Button
        type="button"
        size="sm"
        variant={value === "left" ? "secondary" : "ghost"}
        onClick={() => onChange("left")}
        disabled={disabled}
        className="h-7 px-2"
        title="Align Left"
      >
        <AlignLeft className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        size="sm"
        variant={value === "center" ? "secondary" : "ghost"}
        onClick={() => onChange("center")}
        disabled={disabled}
        className="h-7 px-2"
        title="Align Center"
      >
        <AlignCenter className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        size="sm"
        variant={value === "right" ? "secondary" : "ghost"}
        onClick={() => onChange("right")}
        disabled={disabled}
        className="h-7 px-2"
        title="Align Right"
      >
        <AlignRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Landing Page Preview HTML Generator
// ---------------------------------------------------------------------------

function generateLandingPageHtml(
  sections: BuilderSection[],
  settings: BuilderSettings,
): string {
  const maxW = settings.contentWidth || 800;
  const bg = settings.backgroundColor || "#ffffff";
  const font = settings.fontFamily || "sans-serif";

  const sectionHtml = sections
    .map((section) => {
      switch (section.type) {
        case "hero":
          return `<div style="background:${section.backgroundColor};color:${section.textColor};padding:48px 24px;text-align:${section.alignment};">
            <h1 style="font-size:32px;font-weight:700;margin:0 0 12px;">${escapeHtml(section.title)}</h1>
            <p style="font-size:16px;opacity:0.9;margin:0 0 24px;">${escapeHtml(section.description)}</p>
            ${section.buttonText ? `<a href="${escapeHtml(section.buttonUrl)}" style="display:inline-block;padding:12px 28px;font-size:15px;font-weight:600;color:${section.buttonTextColor};background:${section.buttonBgColor};border-radius:6px;text-decoration:none;">${escapeHtml(section.buttonText)}</a>` : ""}
          </div>`;

        case "heading": {
          const sizes: Record<string, string> = {
            h1: "32px",
            h2: "24px",
            h3: "20px",
          };
          return `<div style="padding:16px 24px;text-align:${section.alignment};">
            <${section.level} style="font-size:${sizes[section.level] || "24px"};font-weight:700;margin:0;color:${section.textColor};">${escapeHtml(section.text)}</${section.level}>
          </div>`;
        }

        case "paragraph":
          return `<div style="padding:8px 24px;text-align:${section.alignment};">
            <p style="font-size:16px;line-height:1.7;color:${section.textColor};margin:0;">${escapeHtml(section.text)}</p>
          </div>`;

        case "button":
          return `<div style="padding:16px 24px;text-align:${section.alignment};">
            <a href="${escapeHtml(section.url)}" style="display:inline-block;padding:12px 28px;font-size:15px;font-weight:600;color:${section.textColor};background:${section.backgroundColor};border-radius:${section.borderRadius ?? 6}px;text-decoration:none;">${escapeHtml(section.text)}</a>
          </div>`;

        case "image":
          return `<div style="padding:16px 24px;text-align:${section.alignment};">
            ${section.linkUrl ? `<a href="${escapeHtml(section.linkUrl)}" target="_blank">` : ""}
            <img src="${escapeHtml(section.url)}" alt="${escapeHtml(section.alt)}" style="max-width:100%;width:${section.width}px;border-radius:8px;" />
            ${section.linkUrl ? "</a>" : ""}
          </div>`;

        case "divider":
          return `<div style="padding:${section.margin / 2}px 24px;">
            <hr style="border:none;border-top:${section.thickness}px solid ${section.color};margin:0;" />
          </div>`;

        case "spacer":
          return `<div style="height:${section.height}px;"></div>`;

        case "features":
          return `<div style="padding:24px;background:${section.backgroundColor};">
            <div style="display:grid;grid-template-columns:repeat(${section.columns},1fr);gap:16px;">
              ${section.features
                .map(
                  (f: {
                    title: string;
                    description: string;
                    icon?: string;
                  }) => `<div style="text-align:center;padding:16px;border:1px solid #e5e7eb;border-radius:8px;">
                ${f.icon ? `<div style="font-size:24px;margin-bottom:8px;">${escapeHtml(f.icon)}</div>` : ""}
                <h4 style="font-size:16px;font-weight:600;margin:0 0 4px;color:${section.textColor};">${escapeHtml(f.title)}</h4>
                <p style="font-size:14px;color:#6b7280;margin:0;">${escapeHtml(f.description)}</p>
              </div>`,
                )
                .join("")}
            </div>
          </div>`;

        case "faq":
          return `<div style="padding:24px;background:${section.backgroundColor};">
            ${section.faqs
              .map(
                (f: {
                  question: string;
                  answer: string;
                }) => `<details style="border:1px solid #e5e7eb;border-radius:8px;padding:12px 16px;margin-bottom:8px;">
              <summary style="font-size:15px;font-weight:600;cursor:pointer;color:${section.textColor};">${escapeHtml(f.question)}</summary>
              <p style="font-size:14px;color:#6b7280;margin:8px 0 0;">${escapeHtml(f.answer)}</p>
            </details>`,
              )
              .join("")}
          </div>`;

        case "form":
          return `<div style="padding:${section.padding}px;text-align:${section.alignment};background:${section.backgroundColor};border-radius:${section.borderRadius}px;">
            <div style="max-width:${section.maxWidth}px;margin:0 auto;padding:32px;border:2px dashed #d1d5db;border-radius:8px;color:#9ca3af;text-align:center;">
              <p style="font-size:14px;margin:0;">📝 Form Embed (ID: ${section.formId || "Not set"})</p>
            </div>
          </div>`;

        case "html":
          return sanitizeHtml(section.content || "");

        case "footer":
          return `<div style="padding:24px;text-align:center;background:${section.backgroundColor};color:${section.textColor};">
            <p style="font-size:14px;font-weight:600;margin:0 0 4px;">${escapeHtml(section.companyName)}</p>
            <p style="font-size:12px;margin:0 0 8px;">${escapeHtml(section.address)}</p>
            <a href="${escapeHtml(section.unsubscribeUrl)}" style="font-size:12px;color:${section.textColor};opacity:0.8;">${escapeHtml(section.unsubscribeText)}</a>
          </div>`;

        default:
          return "";
      }
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: ${font}; background: ${bg}; color: #111827; -webkit-font-smoothing: antialiased; }
    img { display: block; max-width: 100%; }
    a { color: inherit; }
  </style>
</head>
<body>
  <div style="max-width:${maxW}px;margin:0 auto;">
    ${sectionHtml}
  </div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
