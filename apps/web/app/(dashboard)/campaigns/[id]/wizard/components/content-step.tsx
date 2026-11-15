"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  LayoutTemplate,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Check,
  Search,
  RotateCcw,
  Sliders,
  Monitor,
  Smartphone,
  Copy,
  AlertCircle,
  ExternalLink,
  Plus,
  Eye,
  Mail,
  Save,
  Wand2,
} from "lucide-react";
import type { CompiledTemplatePreset } from "@repo/validation";
import { TemplateGalleryDialog } from "../../../../../../components/templates";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Badge } from "@repo/ui/components/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@repo/ui/components/card";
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
  getCampaignContent,
  updateCampaignContent,
  selectCampaignTemplate,
  resetCampaignContent,
} from "../../../../../../lib/actions/campaigns";
import type { Campaign, CampaignContentData } from "../../../types";

interface ContentStepProps {
  campaign: Campaign;
  onNextStep: () => void;
  onPrevStep: () => void;
}

export function ContentStep({
  campaign,
  onNextStep,
  onPrevStep,
}: ContentStepProps) {
  const [data, setData] = useState<CampaignContentData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSelectingTemplate, setIsSelectingTemplate] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Template picking state
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [showPresetGallery, setShowPresetGallery] = useState(false);
  const [templateSearchQuery, setTemplateSearchQuery] = useState("");
  const [selectedTemplateFilter, setSelectedTemplateFilter] = useState<
    "all" | "BUILDER" | "HTML"
  >("all");
  const [templateToConfirm, setTemplateToConfirm] = useState<{
    id?: string | null;
    name: string;
    isBlank?: boolean;
    preset?: CompiledTemplatePreset;
  } | null>(null);

  // Content form state
  const [subject, setSubject] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [hasSubjectChanges, setHasSubjectChanges] = useState(false);

  // Preview tab & device state
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop",
  );
  const [previewViewMode, setPreviewViewMode] = useState<"visual" | "html">(
    "visual",
  );
  const [hasCopiedHtml, setHasCopiedHtml] = useState(false);

  // Confirmation dialogs
  const [showResetDialog, setShowResetDialog] = useState(false);

  const isLocked = campaign.status !== "DRAFT" && campaign.status !== "READY";

  // Fetch campaign content on mount
  const fetchContent = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getCampaignContent(campaign.id);
      if (res.success && res.data) {
        setData(res.data);
        if (res.data.content) {
          setSubject(res.data.content.subject || campaign.name);
          setPreviewText(res.data.content.previewText || "");
        } else {
          // If no content is configured yet, open template picker by default
          setShowTemplatePicker(true);
        }
      } else {
        toast.error(res.error || "Failed to load campaign content.");
      }
    } catch {
      toast.error("An unexpected error occurred while loading content.");
    } finally {
      setIsLoading(false);
    }
  }, [campaign.id, campaign.name]);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  // Handle template selection execution
  const handleApplyTemplate = async (
    templateId: string | null,
    isBlank = false,
  ) => {
    setIsSelectingTemplate(true);
    try {
      const res = await selectCampaignTemplate(campaign.id, {
        templateId: isBlank ? null : templateId,
        isBlank,
      });

      if (res.success && res.data) {
        toast.success(
          isBlank
            ? "Started with blank email template."
            : "Template snapshot applied to campaign.",
        );
        setShowTemplatePicker(false);
        setTemplateToConfirm(null);
        await fetchContent();
      } else {
        toast.error(res.error || "Failed to apply template.");
      }
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsSelectingTemplate(false);
    }
  };

  const handleApplyPreset = async (preset: CompiledTemplatePreset) => {
    setIsSelectingTemplate(true);
    try {
      const res = await updateCampaignContent(campaign.id, {
        subject: preset.subject,
        previewText: preset.previewText,
        builderContent: preset.builderContent,
        editorMode: "BUILDER",
      });
      if (res.success && res.data) {
        toast.success(`Applied "${preset.name}" to campaign.`);
        setShowPresetGallery(false);
        setShowTemplatePicker(false);
        setTemplateToConfirm(null);
        await fetchContent();
      } else {
        toast.error(res.error || "Failed to apply design preset.");
      }
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsSelectingTemplate(false);
    }
  };

  // Handle Reset to template defaults
  const handleResetToTemplate = async () => {
    setIsResetting(true);
    try {
      const res = await resetCampaignContent(campaign.id);
      if (res.success && res.data) {
        toast.success("Reset campaign content to original template defaults.");
        setShowResetDialog(false);
        await fetchContent();
      } else {
        toast.error(res.error || "Failed to reset content.");
      }
    } catch {
      toast.error("An unexpected error occurred while resetting content.");
    } finally {
      setIsResetting(false);
    }
  };

  // Save Subject & Preview Text
  const handleSaveEnvelope = async () => {
    if (!subject.trim()) {
      toast.error("Subject line is required.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await updateCampaignContent(campaign.id, {
        subject: subject.trim(),
        previewText: previewText.trim() || null,
      });

      if (res.success) {
        setHasSubjectChanges(false);
        toast.success("Email subject and preview text updated.");
        await fetchContent();
      } else {
        toast.error(res.error || "Failed to update subject line.");
      }
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsSaving(false);
    }
  };

  // Copy HTML to clipboard
  const handleCopyHtml = async () => {
    if (!data?.content?.htmlContent) return;
    try {
      await navigator.clipboard.writeText(data.content.htmlContent);
      setHasCopiedHtml(true);
      toast.success("HTML email code copied to clipboard.");
      setTimeout(() => setHasCopiedHtml(false), 2000);
    } catch {
      toast.error("Failed to copy HTML.");
    }
  };

  // Filtered template library list
  const filteredTemplates = useMemo(() => {
    if (!data?.templates) return [];
    return data.templates.filter((tpl) => {
      const matchesSearch =
        templateSearchQuery.trim() === "" ||
        tpl.name.toLowerCase().includes(templateSearchQuery.toLowerCase()) ||
        tpl.subject.toLowerCase().includes(templateSearchQuery.toLowerCase());
      const matchesType =
        selectedTemplateFilter === "all" || tpl.type === selectedTemplateFilter;
      return matchesSearch && matchesType;
    });
  }, [data?.templates, templateSearchQuery, selectedTemplateFilter]);

  const activeContent = data?.content;
  const sectionCount =
    activeContent?.builderContent &&
    Array.isArray(activeContent.builderContent.sections)
      ? activeContent.builderContent.sections.length
      : 0;

  // Next step validation
  const handleProceedNext = async () => {
    if (!activeContent) {
      toast.error(
        "Please select a template or start from blank before proceeding.",
      );
      setShowTemplatePicker(true);
      return;
    }

    if (!subject.trim()) {
      toast.error("Please provide a subject line for your campaign.");
      return;
    }

    if (hasSubjectChanges) {
      await handleSaveEnvelope();
    }

    onNextStep();
  };

  if (isLoading) {
    return (
      <Card className="border shadow-xs">
        <CardHeader>
          <Skeleton className="h-6 w-48 mb-2" />
          <Skeleton className="h-4 w-96" />
        </CardHeader>
        <CardContent className="space-y-6 pt-2">
          <Skeleton className="h-28 w-full rounded-xl" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-24 rounded-lg" />
            <Skeleton className="h-24 rounded-lg" />
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 1. TEMPLATE SELECTION VIEW (When no content or "Change Template" clicked) */}
      {/* ========================================================================= */}
      {showTemplatePicker ? (
        <Card className="border shadow-xs">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <LayoutTemplate className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">
                  Select Campaign Template
                </CardTitle>
              </div>
              <CardDescription className="text-sm mt-1">
                Choose a pre-designed email template from your library or start
                from a blank canvas.
              </CardDescription>
            </div>
            {activeContent && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowTemplatePicker(false)}
                className="text-sm h-8 text-muted-foreground hover:text-foreground self-start sm:self-auto"
              >
                Cancel &amp; Keep Current
              </Button>
            )}
          </CardHeader>

          <CardContent className="space-y-6 pt-2">
            {/* Blank & Pre-Built Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div
                onClick={() => {
                  if (activeContent) {
                    setTemplateToConfirm({
                      name: "Blank Template",
                      isBlank: true,
                    });
                  } else {
                    handleApplyTemplate(null, true);
                  }
                }}
                className="group border-2 border-dashed border-primary/40 hover:border-primary rounded-xl p-5 bg-primary/5 hover:bg-primary/10 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="p-2.5 rounded-lg bg-primary/10 text-primary w-fit group-hover:scale-105 transition-transform">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">
                    Start from Blank
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Clean slate with starter hero and body sections. Customize
                    layout freely in the visual builder.
                  </p>
                </div>
                <Button
                  size="sm"
                  disabled={isSelectingTemplate}
                  className="mt-4 text-sm font-semibold w-full"
                >
                  {isSelectingTemplate ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Create Blank Email
                </Button>
              </div>

              <div
                onClick={() => setShowPresetGallery(true)}
                className="group border rounded-xl p-5 bg-gradient-to-br from-primary/5 via-card to-card hover:border-primary/60 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="p-2.5 rounded-lg bg-primary/10 text-primary w-fit group-hover:scale-105 transition-transform">
                    <Wand2 className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">
                    Pre-Built Designs
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Choose from 8 curated modern templates (launches, promos,
                    digests, events) and customize visually.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="mt-4 text-sm font-semibold w-full"
                >
                  <Wand2 className="h-3.5 w-3.5 mr-1.5" />
                  Browse 8 Presets
                </Button>
              </div>

              {/* Template Library Search & Summary info */}
              <div className="lg:col-span-2 flex flex-col justify-between border rounded-xl p-5 bg-card/60">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                      Template Library ({data?.templates.length || 0} available)
                    </span>
                    <Link
                      href="/templates"
                      target="_blank"
                      className="text-sm text-primary hover:underline flex items-center gap-1 font-medium"
                    >
                      Manage Library
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>

                  {/* Search and Filters */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                      <Input
                        placeholder="Search templates by name or subject..."
                        value={templateSearchQuery}
                        onChange={(e) => setTemplateSearchQuery(e.target.value)}
                        className="h-8 pl-8 text-sm"
                      />
                    </div>
                    <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border shrink-0">
                      <button
                        onClick={() => setSelectedTemplateFilter("all")}
                        className={`px-2.5 py-1 text-sm rounded-md font-medium transition-colors ${
                          selectedTemplateFilter === "all"
                            ? "bg-background shadow-xs text-foreground font-semibold"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        All
                      </button>
                      <button
                        onClick={() => setSelectedTemplateFilter("BUILDER")}
                        className={`px-2.5 py-1 text-sm rounded-md font-medium transition-colors ${
                          selectedTemplateFilter === "BUILDER"
                            ? "bg-background shadow-xs text-foreground font-semibold"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Visual
                      </button>
                      <button
                        onClick={() => setSelectedTemplateFilter("HTML")}
                        className={`px-2.5 py-1 text-sm rounded-md font-medium transition-colors ${
                          selectedTemplateFilter === "HTML"
                            ? "bg-background shadow-xs text-foreground font-semibold"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        HTML
                      </button>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground mt-3">
                  <span className="font-semibold text-foreground">
                    Independent Snapshot:
                  </span>{" "}
                  Selecting a template copies its content into this campaign.
                  Modifying this campaign will never change the original
                  template.
                </p>
              </div>
            </div>

            {/* Template Cards Grid */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Available Templates
              </h4>

              {filteredTemplates.length === 0 ? (
                <div className="p-8 text-center border border-dashed rounded-xl bg-muted/20">
                  <LayoutTemplate className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
                  <p className="text-sm font-medium text-foreground">
                    No templates found matching your filter.
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Try searching for another keyword or create a new template
                    in the Templates module.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredTemplates.map((template) => (
                    <div
                      key={template.id}
                      className="border rounded-xl p-4 bg-card hover:border-primary/60 hover:shadow-xs transition-all flex flex-col justify-between gap-3 group"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                            {template.name}
                          </h4>
                          <Badge
                            variant="outline"
                            className="text-[10px] uppercase font-semibold shrink-0"
                          >
                            {template.type === "BUILDER" ? "Visual" : "HTML"}
                          </Badge>
                        </div>

                        <div className="space-y-1">
                          <p className="text-sm text-foreground/80 font-medium truncate">
                            {template.subject || "No subject set"}
                          </p>
                          {template.previewText && (
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              {template.previewText}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t flex items-center justify-between gap-2">
                        <span className="text-[10px] text-muted-foreground">
                          Updated{" "}
                          {new Date(template.updatedAt).toLocaleDateString()}
                        </span>
                        <Button
                          size="sm"
                          onClick={() => {
                            if (activeContent) {
                              setTemplateToConfirm({
                                id: template.id,
                                name: template.name,
                                isBlank: false,
                              });
                            } else {
                              handleApplyTemplate(template.id, false);
                            }
                          }}
                          disabled={isSelectingTemplate || isLocked}
                          className="h-7 text-sm font-semibold px-3"
                        >
                          Select
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Navigation Actions */}
            <div className="flex items-center justify-between pt-4 border-t">
              <Button
                variant="outline"
                size="sm"
                onClick={onPrevStep}
                className="text-sm"
              >
                <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                Previous: Audience
              </Button>

              {activeContent && (
                <Button
                  size="sm"
                  onClick={() => setShowTemplatePicker(false)}
                  className="text-sm"
                >
                  Continue with Current Design
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        /* ========================================================================= */
        /* 2. ACTIVE CONTENT VIEW (Configured Email & Live Preview) */
        /* ========================================================================= */
        <div className="space-y-6">
          {/* Top Hero Banner: Design Status & Primary Builder CTA */}
          <Card className="border shadow-xs bg-gradient-to-br from-card via-card to-primary/5">
            <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                    <Mail className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-bold text-foreground truncate">
                    {activeContent?.templateId
                      ? `Template: ${
                          data?.templates.find(
                            (t) => t.id === activeContent.templateId,
                          )?.name || "Applied Template"
                        }`
                      : "Custom Visual Email Design"}
                  </h3>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-mono px-2 py-0.5"
                  >
                    v{activeContent?.templateVersion || 1} Snapshot
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="text-[10px] uppercase font-semibold text-primary"
                  >
                    {activeContent?.editorMode === "BUILDER"
                      ? "Visual Builder"
                      : "Raw HTML"}
                  </Badge>
                </div>

                <p className="text-sm text-muted-foreground">
                  Email content is independently attached to this campaign.
                  Modifying it will not affect any templates in your library.
                </p>

                <div className="flex items-center gap-4 text-sm text-muted-foreground pt-1">
                  <span>
                    <strong>{sectionCount}</strong> content section
                    {sectionCount === 1 ? "" : "s"}
                  </span>
                  <span>&bull;</span>
                  <span>
                    Last updated{" "}
                    <strong>
                      {activeContent?.updatedAt
                        ? new Date(activeContent.updatedAt).toLocaleTimeString(
                            [],
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                            },
                          )
                        : "recently"}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Direct Actions: Open Builder, Change, Reset */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowTemplatePicker(true)}
                  disabled={isLocked}
                  className="text-sm h-9"
                >
                  <LayoutTemplate className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                  Change Template
                </Button>

                {activeContent?.templateId && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowResetDialog(true)}
                    disabled={isLocked}
                    className="text-sm h-9 text-muted-foreground hover:text-foreground"
                    title="Reset to original template state"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                    Reset
                  </Button>
                )}

                <Button
                  size="sm"
                  asChild
                  className="text-sm font-semibold h-9 shadow-xs"
                >
                  <Link href={`/campaigns/${campaign.id}/builder`}>
                    <Sliders className="h-3.5 w-3.5 mr-1.5" />
                    Open Visual Email Builder
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Email Envelope Fields (Subject & Preview Text) */}
          <Card className="border shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold">
                    Email Envelope &amp; Header
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Define what recipients see in their inbox before opening the
                    email.
                  </CardDescription>
                </div>
                {hasSubjectChanges && (
                  <Button
                    size="sm"
                    onClick={handleSaveEnvelope}
                    disabled={isSaving || isLocked}
                    className="h-7 text-sm"
                  >
                    {isSaving ? (
                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                    ) : (
                      <Save className="h-3 w-3 mr-1" />
                    )}
                    Save Header
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="camp-subject" className="text-sm font-medium">
                    Subject Line <span className="text-destructive">*</span>
                  </Label>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {subject.length}/998
                  </span>
                </div>
                <Input
                  id="camp-subject"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    setHasSubjectChanges(true);
                  }}
                  onBlur={() => {
                    if (hasSubjectChanges) handleSaveEnvelope();
                  }}
                  placeholder="e.g. 🎉 Special announcement inside!"
                  className="h-9 text-sm"
                  disabled={isLocked}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="camp-preheader"
                    className="text-sm font-medium"
                  >
                    Preview Text (Preheader){" "}
                    <span className="text-muted-foreground font-normal">
                      (optional)
                    </span>
                  </Label>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {previewText.length}/200
                  </span>
                </div>
                <Input
                  id="camp-preheader"
                  value={previewText}
                  onChange={(e) => {
                    setPreviewText(e.target.value);
                    setHasSubjectChanges(true);
                  }}
                  onBlur={() => {
                    if (hasSubjectChanges) handleSaveEnvelope();
                  }}
                  placeholder="e.g. Open to claim your exclusive discount before Sunday."
                  className="h-9 text-sm"
                  disabled={isLocked}
                />
                <p className="text-[11px] text-muted-foreground">
                  The preheader text appears beside or directly below the
                  subject line in modern inbox clients (Gmail, Apple Mail,
                  Outlook).
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Live Interactive Email Preview Card */}
          <Card className="border shadow-xs">
            <CardHeader className="pb-3 border-b bg-card/60">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base font-semibold">
                    Live Email Preview
                  </CardTitle>
                </div>

                {/* Preview Toolbar */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border">
                    <button
                      onClick={() => setPreviewViewMode("visual")}
                      className={`px-2.5 py-1 text-sm rounded-md font-medium transition-colors ${
                        previewViewMode === "visual"
                          ? "bg-background shadow-xs text-foreground font-semibold"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Visual
                    </button>
                    <button
                      onClick={() => setPreviewViewMode("html")}
                      className={`px-2.5 py-1 text-sm rounded-md font-medium transition-colors ${
                        previewViewMode === "html"
                          ? "bg-background shadow-xs text-foreground font-semibold"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      HTML Code
                    </button>
                  </div>

                  {previewViewMode === "visual" && (
                    <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border">
                      <button
                        onClick={() => setPreviewDevice("desktop")}
                        className={`p-1 rounded-md transition-colors ${
                          previewDevice === "desktop"
                            ? "bg-background shadow-xs text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                        title="Desktop (600px)"
                      >
                        <Monitor className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setPreviewDevice("mobile")}
                        className={`p-1 rounded-md transition-colors ${
                          previewDevice === "mobile"
                            ? "bg-background shadow-xs text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                        title="Mobile (375px)"
                      >
                        <Smartphone className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {previewViewMode === "html" && (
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
                      {hasCopiedHtml ? "Copied" : "Copy HTML"}
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-6 bg-muted/20 flex flex-col items-center">
              {previewViewMode === "visual" ? (
                <div
                  className="w-full flex flex-col items-center transition-all duration-200"
                  style={{
                    maxWidth: previewDevice === "mobile" ? "375px" : "620px",
                  }}
                >
                  {/* Email Client Wrapper Simulation */}
                  <div className="w-full rounded-t-xl bg-card border border-b-0 p-4 space-y-1 shadow-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span className="text-sm font-bold text-foreground truncate">
                        {subject || "Untitled Subject"}
                      </span>
                    </div>
                    {previewText && (
                      <p className="text-[11px] text-muted-foreground truncate pl-4">
                        {previewText}
                      </p>
                    )}
                  </div>

                  {/* Rendered Email HTML Content */}
                  <iframe
                    srcDoc={
                      activeContent?.htmlContent ||
                      '<div style="padding: 30px; text-align: center; color: #999; font-family: Arial, sans-serif;">No email content designed yet.</div>'
                    }
                    title="Campaign Email Preview"
                    className="w-full bg-white border rounded-b-xl overflow-hidden shadow-md"
                    style={{ minHeight: "520px" }}
                    sandbox="allow-same-origin"
                  />
                </div>
              ) : (
                <div className="w-full max-w-3xl rounded-xl border bg-card overflow-hidden shadow-xs">
                  <pre className="p-4 text-sm font-mono bg-zinc-950 text-zinc-100 overflow-auto max-h-[500px] whitespace-pre-wrap select-all">
                    {activeContent?.htmlContent ||
                      "<!-- No HTML content available -->"}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Navigation Actions */}
          <div className="flex items-center justify-between pt-4 border-t">
            <Button
              variant="outline"
              size="sm"
              onClick={onPrevStep}
              className="text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5 mr-1" />
              Previous: Audience
            </Button>

            <Button
              size="sm"
              onClick={handleProceedNext}
              className="text-sm font-semibold"
            >
              Next: Review
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. DIALOGS & CONFIRMATIONS */}
      {/* ========================================================================= */}
      {/* Confirm Template Switch Dialog */}
      <Dialog
        open={!!templateToConfirm}
        onOpenChange={(open) => {
          if (!open) setTemplateToConfirm(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-amber-500 mb-1">
              <AlertCircle className="h-5 w-5" />
              <DialogTitle>Overwrite Campaign Design?</DialogTitle>
            </div>
            <DialogDescription className="text-sm text-muted-foreground pt-1">
              Switching to <strong>{templateToConfirm?.name}</strong> will
              replace the existing sections and layout of this campaign with the
              selected template snapshot.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTemplateToConfirm(null)}
              className="text-sm"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (templateToConfirm) {
                  if (templateToConfirm.preset) {
                    void handleApplyPreset(templateToConfirm.preset);
                  } else {
                    handleApplyTemplate(
                      templateToConfirm.id || null,
                      templateToConfirm.isBlank,
                    );
                  }
                }
              }}
              disabled={isSelectingTemplate}
              className="text-sm bg-amber-600 hover:bg-amber-700 text-white"
            >
              {isSelectingTemplate ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              ) : null}
              Confirm &amp; Overwrite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TemplateGalleryDialog
        open={showPresetGallery}
        onOpenChange={setShowPresetGallery}
        selectButtonLabel="Use in Campaign"
        title="Pre-Built Modern Campaign Designs"
        description="Apply any enterprise design directly into this campaign snapshot and customize it visually in the studio."
        onSelectPreset={async (preset) => {
          if (activeContent) {
            setTemplateToConfirm({
              name: preset.name,
              preset,
            });
          } else {
            await handleApplyPreset(preset);
          }
        }}
      />

      {/* Confirm Reset to Template Defaults Dialog */}
      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-amber-500 mb-1">
              <RotateCcw className="h-5 w-5" />
              <DialogTitle>Reset to Template Defaults?</DialogTitle>
            </div>
            <DialogDescription className="text-sm text-muted-foreground pt-1">
              This will discard any visual modifications made inside this
              campaign and re-synchronize sections with the latest version of
              the original template.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowResetDialog(false)}
              className="text-sm"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleResetToTemplate}
              disabled={isResetting}
              className="text-sm bg-amber-600 hover:bg-amber-700 text-white"
            >
              {isResetting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              ) : null}
              Confirm Reset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
