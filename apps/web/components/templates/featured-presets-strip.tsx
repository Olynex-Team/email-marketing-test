"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, Loader2, ChevronDown, ChevronUp } from "lucide-react";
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

interface FeaturedPresetsStripProps {
  /** Optional external gallery handler so pages can share one modal instance. */
  onOpenGallery?: (presetId?: string | null) => void;
}

/**
 * Quiet, editorial starter template strip shown above saved workspace templates.
 */
export function FeaturedPresetsStrip({
  onOpenGallery,
}: FeaturedPresetsStripProps = {}) {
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
  const [collapsed, setCollapsed] = useState(false);

  const openGalleryModal = (presetId: string | null = null) => {
    if (onOpenGallery) {
      onOpenGallery(presetId);
      return;
    }
    setInspectPresetId(presetId);
    setGalleryOpen(true);
  };

  const handleQuickUse = async (
    e: React.MouseEvent,
    preset: CompiledTemplatePreset,
  ) => {
    e.stopPropagation();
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
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Start from a template
          </h2>
          <span className="text-sm text-muted-foreground">
            Curated starter layouts ({allPresets.length} available)
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2.5 text-sm text-muted-foreground hover:text-foreground gap-1"
            onClick={() => setCollapsed((prev) => !prev)}
          >
            {collapsed ? (
              <>
                Show
                <ChevronDown className="h-4 w-4" />
              </>
            ) : (
              <>
                Hide
                <ChevronUp className="h-4 w-4" />
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-3 text-sm font-medium text-primary hover:text-primary gap-1"
            onClick={() => openGalleryModal(null)}
          >
            View gallery
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {!collapsed && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredPresets.map((preset) => {
            const isCreating = creatingId === preset.id;
            return (
              <div
                key={preset.id}
                onClick={() => openGalleryModal(preset.id)}
                className="group cursor-pointer rounded-xl border border-border bg-card overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div className="relative">
                  <EmailThumbnailFrame
                    html={preset.htmlContent}
                    title={preset.name}
                    heightClassName="h-[220px]"
                  />

                  {/* Subtle hover actions tucked cleanly at bottom edge */}
                  <div
                    className={`absolute inset-x-3 bottom-3 flex items-center justify-end gap-1.5 transition-opacity duration-150 ${
                      isCreating
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                    }`}
                  >
                    <Button
                      type="button"
                      variant="secondary"
                      size="xs"
                      className="h-7 px-2.5 text-xs bg-card/95 border border-border shadow-xs hover:bg-card"
                      onClick={(e) => {
                        e.stopPropagation();
                        openGalleryModal(preset.id);
                      }}
                    >
                      <Eye className="h-3 w-3" />
                      Preview
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      disabled={isCreating}
                      className="h-7 px-2.5 text-xs shadow-xs"
                      onClick={(e) => handleQuickUse(e, preset)}
                    >
                      {isCreating ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Opening
                        </>
                      ) : (
                        "Use template"
                      )}
                    </Button>
                  </div>
                </div>

                <div className="px-4 py-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                      {preset.name}
                    </h3>
                    <p className="text-sm text-muted-foreground truncate mt-0.5">
                      {preset.badge} · {preset.estimatedReadTime}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!onOpenGallery && (
        <TemplateGalleryDialog
          open={galleryOpen}
          onOpenChange={setGalleryOpen}
          initialPresetId={inspectPresetId}
        />
      )}
    </section>
  );
}
