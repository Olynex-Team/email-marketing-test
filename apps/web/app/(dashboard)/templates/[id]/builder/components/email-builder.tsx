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
  Download,
  Check,
  ChevronsUpDown,
  Palette,
  X,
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
  getDefaultStarterBuilderContent,
  generateEmailHtml,
} from "@repo/validation";
import { updateTemplateBuilder } from "../../../../../../lib/actions/templates";
import type { Template } from "../../../types";
import { TEMPLATE_STATUS_COLORS } from "../../../utils";

interface EmailBuilderProps {
  template: Template;
  initialBuilderContent?: BuilderContent | null;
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

export function EmailBuilder({
  template,
  initialBuilderContent,
}: EmailBuilderProps) {
  const router = useRouter();
  const isArchived = template.status === "ARCHIVED";

  // Initialize state
  const initialContent: BuilderContent = useMemo(() => {
    if (
      initialBuilderContent &&
      Array.isArray(initialBuilderContent.sections) &&
      initialBuilderContent.sections.length > 0
    ) {
      return initialBuilderContent;
    }
    return getDefaultStarterBuilderContent();
  }, [initialBuilderContent]);

  const [sections, setSections] = useState<BuilderSection[]>(
    initialContent.sections,
  );
  const [settings, setSettings] = useState<BuilderSettings>(
    initialContent.settings || {
      backgroundColor: "#f4f4f5",
      contentWidth: 600,
      fontFamily: "sans-serif",
    },
  );
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    initialContent.sections[0]?.id || null,
  );
  const [collapsedSectionIds, setCollapsedSectionIds] = useState<Set<string>>(
    new Set(),
  );

  // Baseline tracking for unsaved dirty state
  const [savedBaselineJson, setSavedBaselineJson] = useState<string>(
    JSON.stringify({
      sections: initialContent.sections,
      settings: initialContent.settings,
    }),
  );

  // UI state
  const [viewMode, setViewMode] = useState<"builder" | "preview" | "html">(
    "builder",
  );
  const [deviceMode, setDeviceMode] = useState<"desktop" | "mobile">("desktop");
  const [activeInspectorTab, setActiveInspectorTab] = useState<
    "section" | "canvas"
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
  const currentBaselineJson = JSON.stringify({ sections, settings });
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
    toast.success(`Added ${type.toUpperCase()} block.`);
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
    toast.success("Section removed.");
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
    toast.success(`Duplicated ${original.type} section.`);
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
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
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

  // Reset to last saved state
  const handleReset = () => {
    if (!isDirty) return;
    const parsed = JSON.parse(savedBaselineJson) as {
      sections: BuilderSection[];
      settings: BuilderSettings;
    };
    setSections(parsed.sections);
    setSettings(parsed.settings);
    setSelectedSectionId(parsed.sections[0]?.id || null);
    toast.success("Reverted to last saved version.");
  };

  // Save handler
  const handleSave = useCallback(async () => {
    if (isArchived) {
      toast.error("Archived templates cannot be edited.");
      return;
    }

    if (sections.length === 0) {
      toast.error(
        "Cannot save an empty template. Please add at least one section.",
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

      const res = await updateTemplateBuilder(template.id, payload);

      if (res.success) {
        setSavedBaselineJson(JSON.stringify({ sections, settings }));
        toast.success("Template and responsive HTML saved successfully.");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to save template.");
      }
    } catch {
      toast.error("An unexpected error occurred while saving.");
    } finally {
      setIsSaving(false);
    }
  }, [isArchived, sections, settings, template.id, router]);

  // Keyboard shortcut: Ctrl+S / Cmd+S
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

  const handleExportHtmlFile = () => {
    try {
      const blob = new Blob([generatedHtml], {
        type: "text/html;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${template.name.toLowerCase().replace(/[^a-z0-9]/g, "-") || "template"}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("Exported HTML email file.");
    } catch {
      toast.error("Failed to export HTML file.");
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
      <div className="flex flex-col h-[calc(100vh-6rem)] min-h-[720px] w-full bg-background overflow-hidden border rounded-xl shadow-xs">
        {/* Top Toolbar */}
        <header className="h-14 border-b bg-card px-4 flex items-center justify-between gap-3 shrink-0 z-10">
          {/* Left: Back Link & Template Meta */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={`/templates/${template.id}`}
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-md hover:bg-muted"
              title="Back to Template Overview"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2 truncate">
              <h1 className="text-base font-semibold text-foreground truncate max-w-[180px] sm:max-w-[300px]">
                {template.name}
              </h1>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                  TEMPLATE_STATUS_COLORS[template.status] || ""
                }`}
              >
                {template.status}
              </span>
              {isDirty && !isArchived && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Unsaved
                </span>
              )}
            </div>
          </div>

          {/* Center: View Mode & Device Controls */}
          <div className="flex items-center gap-2">
            {/* Mode Switcher */}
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
                <span className="hidden md:inline">Live Preview</span>
              </Button>
              <Button
                type="button"
                variant={viewMode === "html" ? "secondary" : "ghost"}
                size="sm"
                className="h-7 px-2.5 text-sm gap-1.5"
                onClick={() => setViewMode("html")}
              >
                <FileCode className="h-3.5 w-3.5" />
                <span className="hidden md:inline">HTML View</span>
              </Button>
            </div>

            {/* Device Switcher (Preview Mode only) */}
            {viewMode === "preview" && (
              <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border">
                <Button
                  type="button"
                  variant={deviceMode === "desktop" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-2 text-sm gap-1"
                  onClick={() => setDeviceMode("desktop")}
                  title="Desktop View (680px)"
                >
                  <Monitor className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant={deviceMode === "mobile" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-2 text-sm gap-1"
                  onClick={() => setDeviceMode("mobile")}
                  title="Mobile View (375px)"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            {viewMode === "html" && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleExportHtmlFile}
                  className="h-8 text-sm gap-1.5 hidden sm:inline-flex"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export .html
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyHtml}
                  className="h-8 text-sm gap-1.5"
                >
                  {hasCopiedHtml ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy HTML
                    </>
                  )}
                </Button>
              </>
            )}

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

            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isSaving || isArchived}
              className="h-8 text-sm gap-1.5 min-w-[96px]"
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
          </div>
        </header>

        {/* Archived Warning Banner */}
        {isArchived && (
          <div className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-sm shrink-0">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="flex-1">
              <span className="font-semibold">
                Template is archived (read-only).
              </span>{" "}
              Restore the template to active status to add or edit sections.
            </div>
          </div>
        )}

        {/* Main Workspace Body */}
        <div className="flex-1 flex overflow-hidden">
          {viewMode === "builder" && (
            <>
              {/* LEFT SIDEBAR: Section Library */}
              <aside className="w-72 border-r bg-card flex flex-col shrink-0 overflow-hidden">
                {/* Header */}
                <div className="p-3 border-b bg-muted/20 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground uppercase tracking-wider">
                      <Layers className="h-3.5 w-3.5 text-primary" />
                      Section Library
                    </div>
                    <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded font-mono">
                      {filteredCatalog.length} blocks
                    </span>
                  </div>

                  {/* Search input */}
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

                  {/* Category Pills */}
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

                {/* Catalog Items */}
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

              {/* CENTER: Interactive Canvas */}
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

              {/* RIGHT SIDEBAR: Properties Inspector */}
              <aside className="w-80 border-l bg-card flex flex-col shrink-0 overflow-hidden">
                {/* Inspector Tabs */}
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
                    Canvas Style
                  </Button>
                </div>

                <div className="p-4 flex-1 overflow-y-auto">
                  {activeInspectorTab === "canvas" ? (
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
                    />
                  ) : (
                    <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
                      <Sliders className="h-8 w-8 text-muted-foreground/40 mb-2" />
                      <p className="text-sm font-medium">No Block Selected</p>
                      <p className="text-[11px] mt-1">
                        Click any block on the canvas to configure its
                        properties and appearance.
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
                      : `${settings.contentWidth || 600}px`,
                  minHeight: "560px",
                }}
              >
                <iframe
                  srcDoc={generatedHtml}
                  title="Live Responsive Email Preview"
                  className="w-full border-0"
                  style={{ minHeight: "560px", height: "100%" }}
                  sandbox="allow-same-origin"
                />
              </div>
            </div>
          )}

          {/* HTML VIEW (READ-ONLY) */}
          {viewMode === "html" && (
            <div className="flex-1 bg-slate-950 text-slate-100 flex flex-col overflow-hidden">
              <div className="p-3 px-4 border-b border-slate-800 bg-slate-900 flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 text-slate-300">
                  <FileCode className="h-4 w-4 text-primary" />
                  <span className="font-mono font-medium">
                    Generated Email HTML (Read-Only)
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  {generatedHtml.length.toLocaleString()} characters
                </span>
              </div>
              <div className="flex-1 p-4 overflow-auto font-mono text-sm leading-relaxed select-text">
                <pre className="whitespace-pre-wrap">{generatedHtml}</pre>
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
// Canvas Drop Area & Sortable Container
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
  const { setNodeRef, isOver } = useDroppable({
    id: "canvas-drop-area",
  });

  return (
    <main
      ref={setNodeRef}
      className={`flex-1 bg-slate-100 dark:bg-slate-900/60 overflow-y-auto p-4 sm:p-6 flex flex-col items-center justify-start transition-colors ${
        isOver ? "bg-primary/5 ring-2 ring-primary/20 ring-inset" : ""
      }`}
    >
      <div className="w-full max-w-[640px] flex flex-col gap-3">
        {/* Canvas Toolbar */}
        {sections.length > 0 && (
          <div className="flex items-center justify-between px-1 text-sm text-muted-foreground">
            <span className="font-medium text-[11px]">
              {sections.length} {sections.length === 1 ? "section" : "sections"}{" "}
              on canvas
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

        {/* Empty Canvas State */}
        {sections.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed rounded-xl bg-card">
            <div className="p-4 rounded-full bg-primary/10 text-primary mb-3">
              <LayoutTemplate className="h-8 w-8" />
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
// Sortable Section Item Card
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
      {/* Section Header Bar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b bg-muted/40 text-[11px] rounded-t-lg">
        {/* Left: Drag Handle, Collapse Toggle & Section Info */}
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
            title={isCollapsed ? "Expand section" : "Collapse section"}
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

        {/* Right: Section Actions */}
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

      {/* Visual Section Body Preview on Canvas */}
      {!isCollapsed && (
        <div className="p-4 overflow-hidden">
          <CanvasSectionPreview section={section} />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Canvas Section Preview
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
            {settings.contentWidth || 600}px
          </span>
        </div>
        <input
          type="range"
          min={480}
          max={750}
          step={10}
          value={settings.contentWidth || 600}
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
            value={settings.backgroundColor || "#f4f4f5"}
            onChange={(e) =>
              onChange({ ...settings, backgroundColor: e.target.value })
            }
            disabled={disabled}
            className="h-7 w-7 rounded cursor-pointer border p-0.5"
          />
          <Input
            value={settings.backgroundColor || "#f4f4f5"}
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
          <option value="'Courier New', Courier, monospace">Monospace</option>
        </select>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Properties Panel Editor
// ---------------------------------------------------------------------------

function SectionPropertyEditor({
  section,
  onChange,
  disabled,
}: {
  section: BuilderSection;
  onChange: (updated: BuilderSection) => void;
  disabled?: boolean;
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
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Banner Background</Label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={section.backgroundColor}
                  onChange={(e) =>
                    onChange({ ...section, backgroundColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 w-7 rounded cursor-pointer border p-0.5"
                />
                <Input
                  value={section.backgroundColor}
                  onChange={(e) =>
                    onChange({ ...section, backgroundColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Text Color</Label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={section.textColor}
                  onChange={(e) =>
                    onChange({ ...section, textColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 w-7 rounded cursor-pointer border p-0.5"
                />
                <Input
                  value={section.textColor}
                  onChange={(e) =>
                    onChange({ ...section, textColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 text-sm font-mono"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Text Alignment</Label>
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
                placeholder="e.g. Get Started"
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Button Link URL</Label>
              <Input
                value={section.buttonUrl}
                onChange={(e) =>
                  onChange({ ...section, buttonUrl: e.target.value })
                }
                disabled={disabled}
                placeholder="https://example.com"
                className="h-8 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-[11px]">Button Background</Label>
                <div className="flex items-center gap-1">
                  <input
                    type="color"
                    value={section.buttonBgColor}
                    onChange={(e) =>
                      onChange({ ...section, buttonBgColor: e.target.value })
                    }
                    disabled={disabled}
                    className="h-7 w-7 rounded border p-0.5"
                  />
                  <Input
                    value={section.buttonBgColor}
                    onChange={(e) =>
                      onChange({ ...section, buttonBgColor: e.target.value })
                    }
                    disabled={disabled}
                    className="h-7 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Button Text Color</Label>
                <div className="flex items-center gap-1">
                  <input
                    type="color"
                    value={section.buttonTextColor}
                    onChange={(e) =>
                      onChange({ ...section, buttonTextColor: e.target.value })
                    }
                    disabled={disabled}
                    className="h-7 w-7 rounded border p-0.5"
                  />
                  <Input
                    value={section.buttonTextColor}
                    onChange={(e) =>
                      onChange({ ...section, buttonTextColor: e.target.value })
                    }
                    disabled={disabled}
                    className="h-7 text-sm font-mono"
                  />
                </div>
              </div>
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

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Text Color</Label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={section.textColor}
                onChange={(e) =>
                  onChange({ ...section, textColor: e.target.value })
                }
                disabled={disabled}
                className="h-7 w-7 rounded cursor-pointer border p-0.5"
              />
              <Input
                value={section.textColor}
                onChange={(e) =>
                  onChange({ ...section, textColor: e.target.value })
                }
                disabled={disabled}
                className="h-7 text-sm font-mono"
              />
            </div>
          </div>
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

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Text Color</Label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={section.textColor}
                onChange={(e) =>
                  onChange({ ...section, textColor: e.target.value })
                }
                disabled={disabled}
                className="h-7 w-7 rounded cursor-pointer border p-0.5"
              />
              <Input
                value={section.textColor}
                onChange={(e) =>
                  onChange({ ...section, textColor: e.target.value })
                }
                disabled={disabled}
                className="h-7 text-sm font-mono"
              />
            </div>
          </div>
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
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Background</Label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={section.backgroundColor}
                  onChange={(e) =>
                    onChange({ ...section, backgroundColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 w-7 rounded cursor-pointer border p-0.5"
                />
                <Input
                  value={section.backgroundColor}
                  onChange={(e) =>
                    onChange({ ...section, backgroundColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Text Color</Label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={section.textColor}
                  onChange={(e) =>
                    onChange({ ...section, textColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 w-7 rounded cursor-pointer border p-0.5"
                />
                <Input
                  value={section.textColor}
                  onChange={(e) =>
                    onChange({ ...section, textColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 text-sm font-mono"
                />
              </div>
            </div>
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
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Line Color</Label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={section.color}
                onChange={(e) =>
                  onChange({ ...section, color: e.target.value })
                }
                disabled={disabled}
                className="h-7 w-7 rounded cursor-pointer border p-0.5"
              />
              <Input
                value={section.color}
                onChange={(e) =>
                  onChange({ ...section, color: e.target.value })
                }
                disabled={disabled}
                className="h-7 text-sm font-mono"
              />
            </div>
          </div>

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
            <Label className="text-sm font-medium">Physical Address</Label>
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
            <Label className="text-sm font-medium">Unsubscribe Link Text</Label>
            <Input
              value={section.unsubscribeText}
              onChange={(e) =>
                onChange({ ...section, unsubscribeText: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Unsubscribe URL / Tag</Label>
            <Input
              value={section.unsubscribeUrl}
              onChange={(e) =>
                onChange({ ...section, unsubscribeUrl: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Background</Label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={section.backgroundColor}
                  onChange={(e) =>
                    onChange({ ...section, backgroundColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 w-7 rounded cursor-pointer border p-0.5"
                />
                <Input
                  value={section.backgroundColor}
                  onChange={(e) =>
                    onChange({ ...section, backgroundColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Text Color</Label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={section.textColor}
                  onChange={(e) =>
                    onChange({ ...section, textColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 w-7 rounded cursor-pointer border p-0.5"
                />
                <Input
                  value={section.textColor}
                  onChange={(e) =>
                    onChange({ ...section, textColor: e.target.value })
                  }
                  disabled={disabled}
                  className="h-7 text-sm font-mono"
                />
              </div>
            </div>
          </div>
        </div>
      );
  }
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
