"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, ArrowRight, Eye, Wand2, Loader2 } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { toast } from "@repo/ui/hooks/use-toast";
import {
  type CompiledTemplatePreset,
  getTemplatePresets,
} from "@repo/validation";
import { createTemplateFromPreset } from "../../lib/actions/templates";
import { EmailThumbnailFrame } from "./email-thumbnail-frame";
import { TemplateGalleryDialog } from "./template-gallery-dialog";

const FEATURED_PRESET_IDS = [
  "saas-product-launch",
  "black-friday-vip",
  "curated-digest",
  "welcome-onboarding",
];

/**
 * Curated modern pre-built starter showcase displayed at the top of /templates.
 * Lets users preview or spawn any starter straight into the Figma visual studio.
 */
export function FeaturedPresetsStrip() {
  const router = useRouter();
  const allPresets = useMemo(() => getTemplatePresets(), []);
  const featuredPresets = useMemo(() => {
    const map = new Map(allPresets.map((p) => [p.id, p]));
    return FEATURED_PRESET_IDS.map((id) => map.get(id)).filter(
      (p): p is CompiledTemplatePreset => Boolean(p),
    );
  }, [allPresets]);

  const [galleryOpen, setGalleryOpen] = useState(false);
  const [inspectPresetId, setInspectPresetId] = useState<string | null>(null);
  const [creatingId, setCreatingId] = useState<string | null>(null);

  const handleQuickUse = async (preset: CompiledTemplatePreset) => {
    setCreatingId(preset.id);
    try {
      const res = await createTemplateFromPreset({
        presetId: preset.id,
        status: "DRAFT",
      });
      if (res.success && res.data) {
        toast.success(`Created "${res.data.name}" in your templates.`);
        router.push(`/templates/${res.data.id}/builder`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to create template from preset.");
      }
    } catch {
      toast.error("Unexpected error while creating template.");
    } finally {
      setCreatingId(null);
    }
  };

  return (
    <section className="rounded-xl border bg-card/70 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-primary/10 text-primary">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Modern Pre-Built Starter Library
            </h2>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary tabular-nums">
              {allPresets.length} Designs
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Start with conversion-ready enterprise templates and customize every
            element visually like Figma.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 text-xs gap-1.5 shrink-0"
          onClick={() => {
            setInspectPresetId(null);
            setGalleryOpen(true);
          }}
        >
          Browse All {allPresets.length} Templates
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {featuredPresets.map((preset) => {
          const isCreating = creatingId === preset.id;
          return (
            <div
              key={preset.id}
              className="group rounded-lg border bg-background overflow-hidden flex flex-col hover:border-primary/40 hover:shadow-sm transition-all"
            >
              <div
                className="relative cursor-pointer"
                onClick={() => {
                  setInspectPresetId(preset.id);
                  setGalleryOpen(true);
                }}
              >
                <EmailThumbnailFrame
                  html={preset.htmlContent}
                  title={preset.name}
                  heightClassName="h-[155px]"
                />
                <div className="absolute top-2 left-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-white/95 text-slate-900 border border-border shadow-xs">
                    {preset.badge}
                  </span>
                </div>
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-slate-900 text-xs font-semibold shadow">
                    <Eye className="h-3 w-3" />
                    Preview
                  </span>
                </div>
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                <div>
                  <h3 className="text-sm font-semibold text-foreground line-clamp-1">
                    {preset.name}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                    {preset.subject}
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={isCreating}
                  onClick={() => handleQuickUse(preset)}
                  className="w-full h-8 text-xs font-medium gap-1.5"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Opening Studio...
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-3 w-3" />
                      Customize in Studio
                    </>
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <TemplateGalleryDialog
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        initialPresetId={inspectPresetId}
      />
    </section>
  );
}
