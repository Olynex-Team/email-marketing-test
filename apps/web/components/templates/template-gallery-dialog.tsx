"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Sparkles,
  Monitor,
  Smartphone,
  Moon,
  Sun,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Eye,
  Wand2,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Badge } from "@repo/ui/components/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@repo/ui/components/dialog";
import { toast } from "@repo/ui/hooks/use-toast";
import {
  type CompiledTemplatePreset,
  type TemplatePresetCategory,
  analyzeEmailQuality,
  getTemplatePresets,
} from "@repo/validation";
import { createTemplateFromPreset } from "../../lib/actions/templates";
import { EmailThumbnailFrame } from "./email-thumbnail-frame";

export interface TemplateGalleryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPresetId?: string | null;
  /** Optional custom selector (e.g. Campaign Wizard applying design straight to campaign content). */
  onSelectPreset?: (preset: CompiledTemplatePreset) => Promise<void> | void;
  selectButtonLabel?: string;
  title?: string;
  description?: string;
}

const CATEGORY_LABELS: Record<TemplatePresetCategory, string> = {
  announcement: "Announcement",
  promotional: "Promotional",
  newsletter: "Newsletter",
  onboarding: "Onboarding",
  event: "Event",
  engagement: "Social Proof",
  retention: "Retention",
  minimal: "Founder Note",
};

export function TemplateGalleryDialog({
  open,
  onOpenChange,
  initialPresetId = null,
  onSelectPreset,
  selectButtonLabel = "Use This Design",
  title = "Pre-Built Modern Template Library",
  description = "Production-tested, mobile-responsive designs ready to customize in the visual studio.",
}: TemplateGalleryDialogProps) {
  const router = useRouter();
  const presets = useMemo(() => getTemplatePresets(), []);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    TemplatePresetCategory | "all"
  >("all");
  const [inspectingPreset, setInspectingPreset] =
    useState<CompiledTemplatePreset | null>(null);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop",
  );
  const [darkMode, setDarkMode] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSearchQuery("");
      setSelectedCategory("all");
      setInspectingPreset(null);
      setPreviewDevice("desktop");
      setDarkMode(false);
      return;
    }

    if (initialPresetId) {
      const match = presets.find((p) => p.id === initialPresetId) || null;
      setInspectingPreset(match);
    } else {
      setInspectingPreset(null);
    }
  }, [open, initialPresetId, presets]);

  const categories = useMemo(() => {
    const present = Array.from(new Set(presets.map((p) => p.category)));
    return present;
  }, [presets]);

  const filteredPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return presets.filter((preset) => {
      if (
        selectedCategory !== "all" &&
        preset.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.description.toLowerCase().includes(q) ||
        preset.badge.toLowerCase().includes(q) ||
        preset.subject.toLowerCase().includes(q) ||
        CATEGORY_LABELS[preset.category].toLowerCase().includes(q)
      );
    });
  }, [presets, selectedCategory, searchQuery]);

  const handleUsePreset = async (preset: CompiledTemplatePreset) => {
    setApplyingId(preset.id);
    try {
      if (onSelectPreset) {
        await onSelectPreset(preset);
        onOpenChange(false);
        return;
      }

      const res = await createTemplateFromPreset({
        presetId: preset.id,
        status: "DRAFT",
      });

      if (res.success && res.data) {
        toast.success(`Created "${res.data.name}" from pre-built design.`);
        onOpenChange(false);
        router.push(`/templates/${res.data.id}/builder`);
        router.refresh();
      } else {
        toast.error(res.error || "Unable to create template from preset.");
      }
    } catch {
      toast.error("Unexpected error while creating template.");
    } finally {
      setApplyingId(null);
    }
  };

  const inspectingQuality = useMemo(() => {
    if (!inspectingPreset) return null;
    return analyzeEmailQuality({
      subject: inspectingPreset.subject,
      previewText: inspectingPreset.previewText,
      htmlContent: inspectingPreset.htmlContent,
      textContent: inspectingPreset.textContent,
      builderContent: inspectingPreset.builderContent,
    });
  }, [inspectingPreset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[95vw] h-[88vh] p-0 gap-0 flex flex-col overflow-hidden">
        {inspectingPreset ? (
          <>
            {/* Inspect Header */}
            <DialogHeader className="px-6 py-4 border-b shrink-0 flex flex-row items-center justify-between gap-4 space-y-0">
              <div className="flex items-center gap-3 min-w-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2.5 gap-1.5"
                  onClick={() => setInspectingPreset(null)}
                >
                  <ArrowLeft className="h-4 w-4" />
                  All Designs
                </Button>
                <div className="h-5 w-px bg-border" />
                <div className="min-w-0">
                  <DialogTitle className="text-base truncate">
                    {inspectingPreset.name}
                  </DialogTitle>
                  <DialogDescription className="text-xs truncate">
                    Subject: {inspectingPreset.subject}
                  </DialogDescription>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center rounded-lg border bg-muted/40 p-0.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      previewDevice === "desktop" ? "secondary" : "ghost"
                    }
                    className="h-7 px-2.5 text-xs gap-1"
                    onClick={() => setPreviewDevice("desktop")}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    Desktop
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      previewDevice === "mobile" ? "secondary" : "ghost"
                    }
                    className="h-7 px-2.5 text-xs gap-1"
                    onClick={() => setPreviewDevice("mobile")}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Mobile
                  </Button>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 px-2.5 text-xs gap-1"
                  onClick={() => setDarkMode((d) => !d)}
                  title="Simulate dark mode email client"
                >
                  {darkMode ? (
                    <Sun className="h-3.5 w-3.5" />
                  ) : (
                    <Moon className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {darkMode ? "Light" : "Dark"}
                  </span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  disabled={applyingId === inspectingPreset.id}
                  onClick={() => handleUsePreset(inspectingPreset)}
                  className="h-8 gap-1.5"
                >
                  {applyingId === inspectingPreset.id ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Preparing...
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-3.5 w-3.5" />
                      {selectButtonLabel}
                    </>
                  )}
                </Button>
              </div>
            </DialogHeader>

            {/* Inspect Body */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
              <div
                className={`lg:col-span-8 overflow-y-auto p-6 flex justify-center items-start transition-colors ${
                  darkMode ? "bg-zinc-950" : "bg-muted/40"
                }`}
              >
                <div
                  className="rounded-xl border shadow-lg overflow-hidden bg-white transition-all duration-200"
                  style={{
                    width: previewDevice === "desktop" ? "640px" : "375px",
                    maxWidth: "100%",
                  }}
                >
                  <iframe
                    title={inspectingPreset.name}
                    srcDoc={inspectingPreset.htmlContent}
                    sandbox=""
                    className="w-full border-0 block"
                    style={{
                      height: "740px",
                      filter: darkMode
                        ? "invert(0.92) hue-rotate(180deg)"
                        : undefined,
                    }}
                  />
                </div>
              </div>

              <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l bg-card p-5 overflow-y-auto space-y-5">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="text-[11px]">
                      {CATEGORY_LABELS[inspectingPreset.category]}
                    </Badge>
                    <Badge variant="outline" className="text-[11px]">
                      {inspectingPreset.badge}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {inspectingPreset.description}
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/20 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Blocks</span>
                    <span className="font-semibold">
                      {inspectingPreset.builderContent.sections.length} modular
                      blocks
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Read time</span>
                    <span className="font-semibold">
                      {inspectingPreset.estimatedReadTime}
                    </span>
                  </div>
                  {inspectingQuality && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          Inbox Score
                        </span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {inspectingQuality.score}/100 (Grade{" "}
                          {inspectingQuality.grade})
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          HTML Size (Gmail 102KB limit)
                        </span>
                        <span className="font-semibold">
                          {inspectingQuality.htmlSizeKb} KB
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Envelope Defaults
                  </h4>
                  <div className="rounded-lg border p-3 space-y-2 text-xs">
                    <div>
                      <span className="text-muted-foreground block text-[11px]">
                        Subject Line
                      </span>
                      <span className="font-medium text-foreground">
                        {inspectingPreset.subject}
                      </span>
                    </div>
                    <div className="pt-1 border-t">
                      <span className="text-muted-foreground block text-[11px]">
                        Preview / Preheader
                      </span>
                      <span className="text-foreground">
                        {inspectingPreset.previewText}
                      </span>
                    </div>
                  </div>
                </div>

                {inspectingQuality && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Built-In Deliverability Checks
                    </h4>
                    <div className="space-y-1.5">
                      {inspectingQuality.checks.slice(0, 5).map((chk) => (
                        <div
                          key={chk.id}
                          className="flex items-start gap-2 rounded-md border px-2.5 py-2 text-xs"
                        >
                          <CheckCircle2
                            className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                              chk.status === "pass"
                                ? "text-emerald-600"
                                : "text-amber-500"
                            }`}
                          />
                          <div>
                            <p className="font-medium leading-tight">
                              {chk.label}
                            </p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              {chk.detail}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </>
        ) : (
          <>
            {/* Gallery List Header */}
            <DialogHeader className="px-6 py-4 border-b shrink-0 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <DialogTitle className="flex items-center gap-2 text-lg">
                    <Sparkles className="h-4 w-4 text-primary" />
                    {title}
                  </DialogTitle>
                  <DialogDescription className="text-xs mt-0.5">
                    {description}
                  </DialogDescription>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search designs, promos, digest..."
                    className="pl-8 h-8 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors border ${
                    selectedCategory === "all"
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background hover:bg-muted text-muted-foreground"
                  }`}
                >
                  All ({presets.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors border ${
                      selectedCategory === cat
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background hover:bg-muted text-muted-foreground"
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </DialogHeader>

            {/* Gallery Cards Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto p-6 bg-muted/20">
              {filteredPresets.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
                  <p className="text-sm font-medium">
                    No matching template designs
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Try clearing your search or selecting a different category.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredPresets.map((preset) => {
                    const quality = analyzeEmailQuality({
                      subject: preset.subject,
                      previewText: preset.previewText,
                      htmlContent: preset.htmlContent,
                      textContent: preset.textContent,
                      builderContent: preset.builderContent,
                    });
                    const isBusy = applyingId === preset.id;

                    return (
                      <div
                        key={preset.id}
                        className="group rounded-xl border bg-card shadow-xs hover:shadow-md hover:border-primary/40 transition-all overflow-hidden flex flex-col"
                      >
                        <div
                          className="relative cursor-pointer"
                          onClick={() => setInspectingPreset(preset)}
                        >
                          <EmailThumbnailFrame
                            html={preset.htmlContent}
                            title={preset.name}
                            heightClassName="h-[210px]"
                          />
                          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                            <span
                              className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/95 text-slate-900 shadow-xs border"
                              style={{ borderColor: `${preset.accentColor}40` }}
                            >
                              {CATEGORY_LABELS[preset.category]}
                            </span>
                          </div>
                          <div className="absolute top-2.5 right-2.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/95 text-white shadow-xs">
                              Grade {quality.grade} · {quality.htmlSizeKb}KB
                            </span>
                          </div>
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-slate-900 text-xs font-semibold shadow-lg">
                              <Eye className="h-3.5 w-3.5" />
                              Inspect Design
                            </span>
                          </div>
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-sm font-semibold text-foreground leading-snug line-clamp-1">
                                {preset.name}
                              </h3>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                              {preset.description}
                            </p>
                          </div>

                          <div className="space-y-3 pt-1">
                            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <Layers className="h-3 w-3" />
                                {preset.builderContent.sections.length} blocks
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {preset.estimatedReadTime}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="flex-1 h-8 text-xs gap-1"
                                onClick={() => setInspectingPreset(preset)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Preview
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                disabled={isBusy}
                                className="flex-1 h-8 text-xs gap-1"
                                onClick={() => handleUsePreset(preset)}
                              >
                                {isBusy ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    Creating...
                                  </>
                                ) : (
                                  <>
                                    <Wand2 className="h-3.5 w-3.5" />
                                    {selectButtonLabel}
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
