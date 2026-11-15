"use client";

import React, { useState, useMemo } from "react";
import { useDraggable } from "@dnd-kit/core";
import {
  Search,
  Layers,
  LayoutGrid,
  Sparkles,
  Plus,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  FileText,
} from "lucide-react";
import { Input } from "@repo/ui/components/input";
import { Button } from "@repo/ui/components/button";
import { Badge } from "@repo/ui/components/badge";
import type {
  BuilderSection,
  CompiledTemplatePreset,
  SectionType,
} from "@repo/validation";
import { getTemplatePresets } from "@repo/validation";
import {
  EMAIL_SECTION_CATALOG,
  STUDIO_BLOCK_CATEGORIES,
  getSectionLabel,
  getSectionSummary,
  type EmailCatalogItem,
  type StudioBlockCategory,
} from "./constants";

interface LeftStudioSidebarProps {
  sections: BuilderSection[];
  selectedSectionId: string | null;
  disabled: boolean;
  onAddSection: (type: SectionType) => void;
  onSelectSection: (id: string) => void;
  onDeleteSection: (id: string) => void;
  onDuplicateSection: (id: string) => void;
  onMoveSection: (id: string, direction: "up" | "down") => void;
  onApplyPreset: (preset: CompiledTemplatePreset) => void;
}

export function LeftStudioSidebar({
  sections,
  selectedSectionId,
  disabled,
  onAddSection,
  onSelectSection,
  onDeleteSection,
  onDuplicateSection,
  onMoveSection,
  onApplyPreset,
}: LeftStudioSidebarProps) {
  const [activeTab, setActiveTab] = useState<"blocks" | "layers" | "presets">(
    "blocks",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<StudioBlockCategory>("all");

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EMAIL_SECTION_CATALOG.filter((item) => {
      const catMatch =
        selectedCategory === "all" || item.category === selectedCategory;
      const qMatch =
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [searchQuery, selectedCategory]);

  const presets = useMemo(() => getTemplatePresets(), []);

  return (
    <aside className="w-[272px] shrink-0 border-r bg-card flex flex-col overflow-hidden">
      {/* Studio Left Tabs */}
      <div className="grid grid-cols-3 border-b bg-muted/30 p-1 gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab("blocks")}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all ${
            activeTab === "blocks"
              ? "bg-background text-foreground shadow-2xs font-semibold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span>Blocks</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("layers")}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all ${
            activeTab === "layers"
              ? "bg-background text-foreground shadow-2xs font-semibold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>Layers</span>
          <span className="rounded-full bg-muted px-1.5 text-[10px] font-mono">
            {sections.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("presets")}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all ${
            activeTab === "presets"
              ? "bg-background text-foreground shadow-2xs font-semibold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Presets</span>
        </button>
      </div>

      {/* Tab 1: Block Library */}
      {activeTab === "blocks" && (
        <>
          <div className="p-3 border-b space-y-2.5 shrink-0">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search components..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 pl-8 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {STUDIO_BLOCK_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2 py-0.5 text-[11px] rounded-full transition-colors ${
                    selectedCategory === cat.id
                      ? "bg-primary text-primary-foreground font-semibold"
                      : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {filteredCatalog.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                No blocks match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              filteredCatalog.map((item) => (
                <DraggableCatalogTile
                  key={item.type}
                  item={item}
                  disabled={disabled}
                  onAdd={() => onAddSection(item.type)}
                />
              ))
            )}
          </div>
        </>
      )}

      {/* Tab 2: Figma-like Layers Outline */}
      {activeTab === "layers" && (
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <div className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <FileText className="h-3.5 w-3.5" />
            <span>Email Frame ({sections.length} layers)</span>
          </div>

          {sections.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-lg m-2">
              Canvas is empty. Add blocks from the Blocks tab or apply a Preset.
            </div>
          ) : (
            sections.map((section, idx) => {
              const isSelected = section.id === selectedSectionId;
              const catalogMeta = EMAIL_SECTION_CATALOG.find(
                (c) => c.type === section.type,
              );
              const Icon = catalogMeta?.icon || LayoutGrid;
              return (
                <div
                  key={section.id}
                  onClick={() => {
                    onSelectSection(section.id);
                    const el = document.getElementById(
                      `canvas-section-${section.id}`,
                    );
                    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                  }}
                  className={`group flex items-center justify-between gap-1.5 rounded-lg px-2 py-1.5 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-primary/10 text-primary border border-primary/25"
                      : "hover:bg-muted/60 text-foreground border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {getSectionLabel(section.type)}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {getSectionSummary(section)}
                      </div>
                    </div>
                  </div>

                  {!disabled && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`flex items-center gap-0.5 shrink-0 ${
                        isSelected
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100"
                      } transition-opacity`}
                    >
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveSection(section.id, "up")}
                        className="p-1 rounded hover:bg-background disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sections.length - 1}
                        onClick={() => onMoveSection(section.id, "down")}
                        className="p-1 rounded hover:bg-background disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateSection(section.id)}
                        className="p-1 rounded hover:bg-background"
                        title="Duplicate"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSection(section.id)}
                        className="p-1 rounded hover:bg-destructive/15 text-destructive"
                        title="Delete"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 3: Built-In Modern Presets Switcher */}
      {activeTab === "presets" && (
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
          <div className="px-1 text-[11px] text-muted-foreground leading-relaxed">
            Swap in an agency-grade design layout anytime. Uses Undo history so
            you can revert cleanly.
          </div>

          {presets.map((preset) => (
            <div
              key={preset.id}
              className="rounded-xl border bg-background p-3 space-y-2 hover:border-primary/50 transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                    <span className="text-xs font-bold truncate">
                      {preset.name}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 mt-1">
                    {preset.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <Badge variant="secondary" className="text-[10px]">
                  {preset.badge}
                </Badge>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={disabled}
                  onClick={() => onApplyPreset(preset)}
                  className="h-6 px-2.5 text-[11px]"
                >
                  Apply Layout
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}

function DraggableCatalogTile({
  item,
  disabled,
  onAdd,
}: {
  item: EmailCatalogItem;
  disabled: boolean;
  onAdd: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `lib-${item.type}`,
    disabled,
  });

  const Icon = item.icon;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={() => {
        if (!disabled) onAdd();
      }}
      className={`group flex items-center gap-2.5 p-2 rounded-lg border bg-background hover:border-primary/50 hover:bg-primary/[0.03] transition-all cursor-grab active:cursor-grabbing ${
        isDragging ? "opacity-40" : ""
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      <div className="p-1.5 rounded-md bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-semibold text-foreground flex items-center justify-between gap-1">
          <span className="truncate">{item.label}</span>
          <Plus className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
        </div>
        <p className="text-[11px] text-muted-foreground line-clamp-1">
          {item.description}
        </p>
      </div>
    </div>
  );
}
