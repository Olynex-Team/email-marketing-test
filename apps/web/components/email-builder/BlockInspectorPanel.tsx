"use client";

import React from "react";
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Sliders,
  Palette,
  ShieldCheck,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import type {
  BuilderSection,
  BuilderSettings,
  EmailQualityReport,
} from "@repo/validation";
import { COLOR_SWATCHES, MERGE_TAGS, getSectionLabel } from "./constants";

interface BlockInspectorPanelProps {
  activeTab: "design" | "canvas" | "audit";
  onTabChange: (tab: "design" | "canvas" | "audit") => void;
  selectedSection: BuilderSection | null;
  focusedField: string | null;
  settings: BuilderSettings;
  subject?: string;
  previewText?: string;
  showEnvelopeFields?: boolean;
  qualityReport: EmailQualityReport;
  disabled: boolean;
  onUpdateSection: (updated: BuilderSection) => void;
  onUpdateSettings: (updated: BuilderSettings) => void;
  onChangeSubject?: (val: string) => void;
  onChangePreviewText?: (val: string) => void;
}

export function BlockInspectorPanel({
  activeTab,
  onTabChange,
  selectedSection,
  focusedField,
  settings,
  subject = "",
  previewText = "",
  showEnvelopeFields = true,
  qualityReport,
  disabled,
  onUpdateSection,
  onUpdateSettings,
  onChangeSubject,
  onChangePreviewText,
}: BlockInspectorPanelProps) {
  return (
    <aside className="w-[332px] shrink-0 border-l bg-card flex flex-col overflow-hidden">
      {/* Right Inspector Tabs */}
      <div className="grid grid-cols-3 border-b bg-muted/30 p-1 gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onTabChange("design")}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all ${
            activeTab === "design"
              ? "bg-background text-foreground shadow-2xs font-semibold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          <span>Design</span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange("canvas")}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all ${
            activeTab === "canvas"
              ? "bg-background text-foreground shadow-2xs font-semibold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          <span>Theme</span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange("audit")}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all ${
            activeTab === "audit"
              ? "bg-background text-foreground shadow-2xs font-semibold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Audit</span>
          <span
            className={`rounded-full px-1.5 text-[10px] font-bold ${
              qualityReport.grade === "A"
                ? "bg-emerald-500/15 text-emerald-600"
                : qualityReport.grade === "B"
                  ? "bg-blue-500/15 text-blue-600"
                  : "bg-amber-500/15 text-amber-600"
            }`}
          >
            {qualityReport.grade}
          </span>
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === "design" && (
          <>
            {!selectedSection ? (
              <div className="py-12 text-center space-y-2">
                <Sliders className="h-8 w-8 mx-auto text-muted-foreground/40" />
                <p className="text-sm font-medium text-foreground">
                  No layer selected
                </p>
                <p className="text-xs text-muted-foreground">
                  Click any block on the canvas to inspect or double-click any
                  text to edit directly in place.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                      {getSectionLabel(selectedSection.type)}
                    </span>
                    {focusedField && (
                      <span className="ml-2 text-[11px] font-medium text-primary">
                        ({focusedField})
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {selectedSection.id.slice(-8)}
                  </span>
                </div>

                <SectionControls
                  section={selectedSection}
                  focusedField={focusedField}
                  disabled={disabled}
                  onChange={onUpdateSection}
                />
              </div>
            )}
          </>
        )}

        {activeTab === "canvas" && (
          <div className="space-y-5">
            {showEnvelopeFields && onChangeSubject && onChangePreviewText && (
              <div className="space-y-3 pb-4 border-b">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Inbox Envelope
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium">Subject Line</Label>
                    <MergeTagQuickInsert
                      disabled={disabled}
                      onInsert={(tag) =>
                        onChangeSubject(subject ? `${subject} ${tag}` : tag)
                      }
                    />
                  </div>
                  <Input
                    value={subject}
                    onChange={(e) => onChangeSubject(e.target.value)}
                    disabled={disabled}
                    placeholder="Subject line..."
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">
                    Inbox Preview Text (Preheader)
                  </Label>
                  <textarea
                    value={previewText}
                    onChange={(e) => onChangePreviewText(e.target.value)}
                    disabled={disabled}
                    rows={2}
                    placeholder="Appears right after the subject line in Gmail & Apple Mail..."
                    className="w-full p-2 text-xs rounded-md border bg-background resize-none focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Design Tokens
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <Label className="font-medium">Email Width</Label>
                  <span className="font-mono text-muted-foreground">
                    {settings.contentWidth}px
                  </span>
                </div>
                <input
                  type="range"
                  min={480}
                  max={720}
                  step={10}
                  value={settings.contentWidth}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      contentWidth: Number(e.target.value),
                    })
                  }
                  disabled={disabled}
                  className="w-full cursor-pointer accent-primary"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <Label className="font-medium">Card Corner Radius</Label>
                  <span className="font-mono text-muted-foreground">
                    {settings.borderRadius ?? 12}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={2}
                  value={settings.borderRadius ?? 12}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      borderRadius: Number(e.target.value),
                    })
                  }
                  disabled={disabled}
                  className="w-full cursor-pointer accent-primary"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Typography Stack</Label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: "modern", label: "Modern Sans" },
                    { id: "sans-serif", label: "System Sans" },
                    { id: "serif", label: "Editorial Serif" },
                    { id: "monospace", label: "Monospace" },
                  ].map((font) => (
                    <Button
                      key={font.id}
                      type="button"
                      size="sm"
                      variant={
                        settings.fontFamily === font.id
                          ? "secondary"
                          : "outline"
                      }
                      onClick={() =>
                        onUpdateSettings({ ...settings, fontFamily: font.id })
                      }
                      disabled={disabled}
                      className="h-8 text-xs justify-start"
                    >
                      {font.label}
                    </Button>
                  ))}
                </div>
              </div>

              <ColorControl
                label="Outer Page Backdrop"
                value={settings.backgroundColor}
                disabled={disabled}
                onChange={(val) =>
                  onUpdateSettings({ ...settings, backgroundColor: val })
                }
              />

              <ColorControl
                label="Email Card Surface"
                value={settings.contentBackgroundColor || "#ffffff"}
                disabled={disabled}
                onChange={(val) =>
                  onUpdateSettings({
                    ...settings,
                    contentBackgroundColor: val,
                  })
                }
              />

              <ColorControl
                label="Container Border Color"
                value={settings.borderColor || "#e2e8f0"}
                disabled={disabled}
                onChange={(val) =>
                  onUpdateSettings({ ...settings, borderColor: val })
                }
              />
            </div>
          </div>
        )}

        {activeTab === "audit" && (
          <div className="space-y-4">
            <div className="rounded-xl border bg-muted/30 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-muted-foreground">
                  Deliverability Readiness
                </div>
                <div className="text-2xl font-extrabold tracking-tight">
                  {qualityReport.score}
                  <span className="text-xs font-normal text-muted-foreground">
                    {" "}
                    / 100
                  </span>
                </div>
              </div>
              <div
                className={`h-11 w-11 rounded-xl flex items-center justify-center text-lg font-extrabold border ${
                  qualityReport.grade === "A"
                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/25"
                    : qualityReport.grade === "B"
                      ? "bg-blue-500/10 text-blue-600 border-blue-500/25"
                      : "bg-amber-500/10 text-amber-600 border-amber-500/25"
                }`}
              >
                {qualityReport.grade}
              </div>
            </div>

            <div className="rounded-lg border p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-medium">
                <span>HTML Payload Weight</span>
                <span className="font-mono">
                  {qualityReport.htmlSizeKb} KB / 102 KB
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    qualityReport.gmailClipSafe
                      ? "bg-emerald-500"
                      : "bg-destructive"
                  }`}
                  style={{
                    width: `${Math.min(100, (qualityReport.htmlSizeKb / 102) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="space-y-2">
              {qualityReport.checks.map((chk) => (
                <div
                  key={chk.id}
                  className="rounded-lg border p-2.5 flex items-start gap-2 text-xs"
                >
                  {chk.status === "pass" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : chk.status === "warn" ? (
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground">
                      {chk.label}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                      {chk.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Per-Section Property Controls
// ---------------------------------------------------------------------------

function SectionControls({
  section,
  focusedField,
  disabled,
  onChange,
}: {
  section: BuilderSection;
  focusedField: string | null;
  disabled: boolean;
  onChange: (updated: BuilderSection) => void;
}) {
  const highlight = (name: string) =>
    focusedField === name
      ? "ring-2 ring-primary/25 rounded-lg p-2 -mx-2 bg-primary/[0.03]"
      : "";

  switch (section.type) {
    case "header":
      return (
        <div className="space-y-4">
          <div className={`space-y-1.5 ${highlight("brandName")}`}>
            <Label className="text-xs font-medium">Brand Wordmark</Label>
            <Input
              value={section.brandName}
              onChange={(e) =>
                onChange({ ...section, brandName: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className={`space-y-1.5 ${highlight("logoUrl")}`}>
            <Label className="text-xs font-medium">
              Logo Image URL (Optional)
            </Label>
            <Input
              value={section.logoUrl || ""}
              onChange={(e) =>
                onChange({ ...section, logoUrl: e.target.value || null })
              }
              disabled={disabled}
              placeholder="https://..."
              className="h-8 text-xs"
            />
          </div>
          <div className={`space-y-1.5 ${highlight("tagline")}`}>
            <Label className="text-xs font-medium">Tagline Pill</Label>
            <Input
              value={section.tagline || ""}
              onChange={(e) =>
                onChange({ ...section, tagline: e.target.value || null })
              }
              disabled={disabled}
              placeholder="e.g. Weekly Digest"
              className="h-8 text-xs"
            />
          </div>
          <div className={`space-y-2 pt-2 border-t ${highlight("links")}`}>
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Navigation Links</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled}
                onClick={() =>
                  onChange({
                    ...section,
                    links: [
                      ...(section.links || []),
                      { label: "New Link", url: "https://example.com" },
                    ],
                  })
                }
                className="h-6 px-2 text-[11px] gap-1"
              >
                <Plus className="h-3 w-3" /> Add
              </Button>
            </div>
            {(section.links || []).map((link, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                <Input
                  value={link.label}
                  onChange={(e) => {
                    const next = [...section.links];
                    next[idx] = { ...link, label: e.target.value };
                    onChange({ ...section, links: next });
                  }}
                  placeholder="Label"
                  disabled={disabled}
                  className="h-7 text-xs"
                />
                <Input
                  value={link.url}
                  onChange={(e) => {
                    const next = [...section.links];
                    next[idx] = { ...link, url: e.target.value };
                    onChange({ ...section, links: next });
                  }}
                  placeholder="URL"
                  disabled={disabled}
                  className="h-7 text-xs"
                />
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onChange({
                      ...section,
                      links: section.links.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t space-y-3">
            <ColorControl
              label="Background Color"
              value={section.backgroundColor}
              disabled={disabled}
              onChange={(val) =>
                onChange({ ...section, backgroundColor: val })
              }
            />
            <ColorControl
              label="Text Color"
              value={section.textColor}
              disabled={disabled}
              onChange={(val) => onChange({ ...section, textColor: val })}
            />
            <ColorControl
              label="Accent Badge Color"
              value={section.accentColor}
              disabled={disabled}
              onChange={(val) => onChange({ ...section, accentColor: val })}
            />
          </div>
        </div>
      );

    case "hero":
      return (
        <div className="space-y-4">
          <div className={`space-y-1.5 ${highlight("eyebrow")}`}>
            <Label className="text-xs font-medium">Eyebrow Pill</Label>
            <Input
              value={section.eyebrow || ""}
              onChange={(e) =>
                onChange({ ...section, eyebrow: e.target.value || null })
              }
              disabled={disabled}
              placeholder="e.g. NEW RELEASE"
              className="h-8 text-xs"
            />
          </div>
          <div className={`space-y-1.5 ${highlight("title")}`}>
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Headline</Label>
              <MergeTagQuickInsert
                disabled={disabled}
                onInsert={(tag) =>
                  onChange({ ...section, title: `${section.title} ${tag}` })
                }
              />
            </div>
            <Input
              value={section.title}
              onChange={(e) => onChange({ ...section, title: e.target.value })}
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className={`space-y-1.5 ${highlight("description")}`}>
            <Label className="text-xs font-medium">Description</Label>
            <textarea
              value={section.description}
              onChange={(e) =>
                onChange({ ...section, description: e.target.value })
              }
              disabled={disabled}
              rows={3}
              className="w-full p-2 text-xs rounded-md border bg-background resize-none focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Alignment</Label>
            <AlignmentPicker
              value={section.alignment}
              disabled={disabled}
              onChange={(val) => onChange({ ...section, alignment: val })}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label className="font-medium">Vertical Padding</Label>
              <span className="font-mono text-muted-foreground">
                {section.paddingY ?? 44}px
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={80}
              step={4}
              value={section.paddingY ?? 44}
              onChange={(e) =>
                onChange({ ...section, paddingY: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full accent-primary"
            />
          </div>
          <div className="pt-2 border-t space-y-3">
            <ColorControl
              label="Primary Background"
              value={section.backgroundColor}
              disabled={disabled}
              onChange={(val) =>
                onChange({ ...section, backgroundColor: val })
              }
            />
            <ColorControl
              label="Gradient End Color (Optional)"
              value={section.gradientEndColor || section.backgroundColor}
              disabled={disabled}
              onChange={(val) =>
                onChange({ ...section, gradientEndColor: val })
              }
            />
            <ColorControl
              label="Text Color"
              value={section.textColor}
              disabled={disabled}
              onChange={(val) => onChange({ ...section, textColor: val })}
            />
          </div>
          <div className={`pt-2 border-t space-y-3 ${highlight("button")}`}>
            <Label className="text-xs font-semibold">CTA Button</Label>
            <Input
              value={section.buttonText}
              onChange={(e) =>
                onChange({ ...section, buttonText: e.target.value })
              }
              placeholder="Button label"
              disabled={disabled}
              className="h-8 text-xs"
            />
            <Input
              value={section.buttonUrl}
              onChange={(e) =>
                onChange({ ...section, buttonUrl: e.target.value })
              }
              placeholder="https://..."
              disabled={disabled}
              className="h-8 text-xs"
            />
            <ColorControl
              label="Button Fill"
              value={section.buttonBgColor}
              disabled={disabled}
              onChange={(val) => onChange({ ...section, buttonBgColor: val })}
            />
            <ColorControl
              label="Button Text"
              value={section.buttonTextColor}
              disabled={disabled}
              onChange={(val) =>
                onChange({ ...section, buttonTextColor: val })
              }
            />
          </div>
          <div className={`pt-2 border-t space-y-2 ${highlight("imageUrl")}`}>
            <Label className="text-xs font-semibold">
              Featured Banner Image (Optional)
            </Label>
            <Input
              value={section.imageUrl || ""}
              onChange={(e) =>
                onChange({ ...section, imageUrl: e.target.value || null })
              }
              placeholder="https://images..."
              disabled={disabled}
              className="h-8 text-xs"
            />
            <Input
              value={section.imageAlt || ""}
              onChange={(e) =>
                onChange({ ...section, imageAlt: e.target.value || null })
              }
              placeholder="Descriptive alt text"
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
        </div>
      );

    case "heading":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Heading Text</Label>
              <MergeTagQuickInsert
                disabled={disabled}
                onInsert={(tag) =>
                  onChange({ ...section, text: `${section.text} ${tag}` })
                }
              />
            </div>
            <Input
              value={section.text}
              onChange={(e) => onChange({ ...section, text: e.target.value })}
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Heading Level</Label>
            <div className="grid grid-cols-3 gap-1 bg-muted/60 p-0.5 rounded-lg border">
              {(["h1", "h2", "h3"] as const).map((lvl) => (
                <Button
                  key={lvl}
                  type="button"
                  size="sm"
                  variant={section.level === lvl ? "secondary" : "ghost"}
                  onClick={() => onChange({ ...section, level: lvl })}
                  disabled={disabled}
                  className="h-7 text-xs uppercase font-mono"
                >
                  {lvl}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Alignment</Label>
            <AlignmentPicker
              value={section.alignment}
              disabled={disabled}
              onChange={(val) => onChange({ ...section, alignment: val })}
            />
          </div>
          <ColorControl
            label="Text Color"
            value={section.textColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, textColor: val })}
          />
          <ColorControl
            label="Background Color"
            value={section.backgroundColor || "#ffffff"}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, backgroundColor: val })}
          />
        </div>
      );

    case "paragraph":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Copy</Label>
              <MergeTagQuickInsert
                disabled={disabled}
                onInsert={(tag) =>
                  onChange({ ...section, text: `${section.text} ${tag}` })
                }
              />
            </div>
            <textarea
              value={section.text}
              onChange={(e) => onChange({ ...section, text: e.target.value })}
              disabled={disabled}
              rows={5}
              className="w-full p-2.5 text-xs rounded-md border bg-background resize-none focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Alignment</Label>
            <AlignmentPicker
              value={section.alignment}
              disabled={disabled}
              onChange={(val) => onChange({ ...section, alignment: val })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Font Size ({section.fontSize ?? 15}px)
              </Label>
              <input
                type="range"
                min={12}
                max={22}
                value={section.fontSize ?? 15}
                onChange={(e) =>
                  onChange({ ...section, fontSize: Number(e.target.value) })
                }
                disabled={disabled}
                className="w-full accent-primary"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Line Height ({section.lineHeight ?? 1.65})
              </Label>
              <input
                type="range"
                min={1.2}
                max={2.1}
                step={0.05}
                value={section.lineHeight ?? 1.65}
                onChange={(e) =>
                  onChange({ ...section, lineHeight: Number(e.target.value) })
                }
                disabled={disabled}
                className="w-full accent-primary"
              />
            </div>
          </div>
          <ColorControl
            label="Text Color"
            value={section.textColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, textColor: val })}
          />
          <ColorControl
            label="Background Color"
            value={section.backgroundColor || "#ffffff"}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, backgroundColor: val })}
          />
        </div>
      );

    case "button":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Button Label</Label>
            <Input
              value={section.text}
              onChange={(e) => onChange({ ...section, text: e.target.value })}
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Destination URL</Label>
            <Input
              value={section.url}
              onChange={(e) => onChange({ ...section, url: e.target.value })}
              disabled={disabled}
              placeholder="https://..."
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Alignment</Label>
            <AlignmentPicker
              value={section.alignment}
              disabled={disabled}
              onChange={(val) => onChange({ ...section, alignment: val })}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label className="font-medium">Corner Radius</Label>
              <span className="font-mono text-muted-foreground">
                {section.borderRadius}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={32}
              value={section.borderRadius}
              onChange={(e) =>
                onChange({ ...section, borderRadius: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full accent-primary"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(section.fullWidth)}
              onChange={(e) =>
                onChange({ ...section, fullWidth: e.target.checked })
              }
              disabled={disabled}
            />
            <span>Full-width button</span>
          </label>
          <ColorControl
            label="Button Color"
            value={section.backgroundColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, backgroundColor: val })}
          />
          <ColorControl
            label="Label Color"
            value={section.textColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, textColor: val })}
          />
        </div>
      );

    case "image":
      return (
        <div className="space-y-4">
          <div className={`space-y-1.5 ${highlight("url")}`}>
            <Label className="text-xs font-medium">Image URL</Label>
            <Input
              value={section.url}
              onChange={(e) => onChange({ ...section, url: e.target.value })}
              disabled={disabled}
              placeholder="https://..."
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Alt Text (Accessibility &amp; Inbox Safety)
            </Label>
            <Input
              value={section.alt}
              onChange={(e) => onChange({ ...section, alt: e.target.value })}
              disabled={disabled}
              placeholder="Describe the image"
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Link URL (Optional)</Label>
            <Input
              value={section.linkUrl || ""}
              onChange={(e) =>
                onChange({ ...section, linkUrl: e.target.value || null })
              }
              disabled={disabled}
              placeholder="https://..."
              className="h-8 text-xs"
            />
          </div>
          <div className={`space-y-1.5 ${highlight("caption")}`}>
            <Label className="text-xs font-medium">Caption (Optional)</Label>
            <Input
              value={section.caption || ""}
              onChange={(e) =>
                onChange({ ...section, caption: e.target.value || null })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label className="font-medium">Width</Label>
              <span className="font-mono text-muted-foreground">
                {section.width}px
              </span>
            </div>
            <input
              type="range"
              min={80}
              max={640}
              step={8}
              value={section.width}
              onChange={(e) =>
                onChange({ ...section, width: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full accent-primary"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label className="font-medium">Corner Radius</Label>
              <span className="font-mono text-muted-foreground">
                {section.borderRadius ?? 10}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              value={section.borderRadius ?? 10}
              onChange={(e) =>
                onChange({ ...section, borderRadius: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full accent-primary"
            />
          </div>
          <AlignmentPicker
            value={section.alignment}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, alignment: val })}
          />
        </div>
      );

    case "columns":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Media Side</Label>
            <div className="grid grid-cols-2 gap-1 bg-muted/60 p-0.5 rounded-lg border">
              {(["left", "right"] as const).map((pos) => (
                <Button
                  key={pos}
                  type="button"
                  size="sm"
                  variant={
                    section.mediaPosition === pos ? "secondary" : "ghost"
                  }
                  onClick={() => onChange({ ...section, mediaPosition: pos })}
                  disabled={disabled}
                  className="h-7 text-xs capitalize"
                >
                  Image {pos}
                </Button>
              ))}
            </div>
          </div>
          <div className={`space-y-1.5 ${highlight("imageUrl")}`}>
            <Label className="text-xs font-medium">Image URL</Label>
            <Input
              value={section.imageUrl}
              onChange={(e) =>
                onChange({ ...section, imageUrl: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
            <Input
              value={section.imageAlt}
              onChange={(e) =>
                onChange({ ...section, imageAlt: e.target.value })
              }
              placeholder="Image alt text"
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Eyebrow Label</Label>
            <Input
              value={section.eyebrow || ""}
              onChange={(e) =>
                onChange({ ...section, eyebrow: e.target.value || null })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Title</Label>
            <Input
              value={section.title}
              onChange={(e) => onChange({ ...section, title: e.target.value })}
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Description</Label>
            <textarea
              value={section.description}
              onChange={(e) =>
                onChange({ ...section, description: e.target.value })
              }
              rows={3}
              disabled={disabled}
              className="w-full p-2 text-xs rounded-md border bg-background resize-none"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Button Label &amp; URL</Label>
            <Input
              value={section.buttonText || ""}
              onChange={(e) =>
                onChange({ ...section, buttonText: e.target.value || null })
              }
              placeholder="Button text"
              disabled={disabled}
              className="h-8 text-xs"
            />
            <Input
              value={section.buttonUrl || ""}
              onChange={(e) =>
                onChange({ ...section, buttonUrl: e.target.value || null })
              }
              placeholder="https://..."
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <ColorControl
            label="Section Background"
            value={section.backgroundColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, backgroundColor: val })}
          />
          <ColorControl
            label="Button Color"
            value={section.buttonBgColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, buttonBgColor: val })}
          />
        </div>
      );

    case "coupon":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Eyebrow</Label>
            <Input
              value={section.eyebrow}
              onChange={(e) =>
                onChange({ ...section, eyebrow: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Offer Headline</Label>
            <Input
              value={section.headline}
              onChange={(e) =>
                onChange({ ...section, headline: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className={`space-y-1.5 ${highlight("code")}`}>
            <Label className="text-xs font-medium">Promo Code</Label>
            <Input
              value={section.code}
              onChange={(e) => onChange({ ...section, code: e.target.value })}
              disabled={disabled}
              className="h-8 text-xs font-mono font-bold tracking-wider"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Offer Details</Label>
            <textarea
              value={section.description}
              onChange={(e) =>
                onChange({ ...section, description: e.target.value })
              }
              rows={2}
              disabled={disabled}
              className="w-full p-2 text-xs rounded-md border bg-background resize-none"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Expiration Note</Label>
            <Input
              value={section.expiresText || ""}
              onChange={(e) =>
                onChange({ ...section, expiresText: e.target.value || null })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Button Label &amp; URL</Label>
            <Input
              value={section.buttonText}
              onChange={(e) =>
                onChange({ ...section, buttonText: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
            <Input
              value={section.buttonUrl}
              onChange={(e) =>
                onChange({ ...section, buttonUrl: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <ColorControl
            label="Card Tint Background"
            value={section.backgroundColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, backgroundColor: val })}
          />
          <ColorControl
            label="Dashed Border Color"
            value={section.borderColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, borderColor: val })}
          />
          <ColorControl
            label="Accent &amp; Button Color"
            value={section.accentColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, accentColor: val })}
          />
        </div>
      );

    case "features":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Section Heading (Optional)
            </Label>
            <Input
              value={section.sectionTitle || ""}
              onChange={(e) =>
                onChange({ ...section, sectionTitle: e.target.value || null })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Columns ({section.columns})
            </Label>
            <div className="grid grid-cols-3 gap-1 bg-muted/60 p-0.5 rounded-lg border">
              {[2, 3, 4].map((c) => (
                <Button
                  key={c}
                  type="button"
                  size="sm"
                  variant={section.columns === c ? "secondary" : "ghost"}
                  onClick={() => onChange({ ...section, columns: c })}
                  disabled={disabled}
                  className="h-7 text-xs"
                >
                  {c} Cols
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2 pt-2 border-t">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Feature Items</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled}
                onClick={() =>
                  onChange({
                    ...section,
                    features: [
                      ...section.features,
                      {
                        icon: `0${section.features.length + 1}`,
                        title: "New Highlight",
                        description: "Feature description copy.",
                      },
                    ],
                  })
                }
                className="h-6 px-2 text-[11px] gap-1"
              >
                <Plus className="h-3 w-3" /> Add Item
              </Button>
            </div>
            {section.features.map((feat, idx) => (
              <div
                key={idx}
                className="rounded-lg border p-2.5 space-y-1.5 bg-muted/20"
              >
                <div className="flex items-center gap-1.5">
                  <Input
                    value={feat.icon || ""}
                    onChange={(e) => {
                      const next = [...section.features];
                      next[idx] = { ...feat, icon: e.target.value };
                      onChange({ ...section, features: next });
                    }}
                    placeholder="Tag"
                    disabled={disabled}
                    className="h-7 w-16 text-xs font-mono"
                  />
                  <Input
                    value={feat.title}
                    onChange={(e) => {
                      const next = [...section.features];
                      next[idx] = { ...feat, title: e.target.value };
                      onChange({ ...section, features: next });
                    }}
                    placeholder="Title"
                    disabled={disabled}
                    className="h-7 flex-1 text-xs"
                  />
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...section,
                        features: section.features.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Input
                  value={feat.description}
                  onChange={(e) => {
                    const next = [...section.features];
                    next[idx] = { ...feat, description: e.target.value };
                    onChange({ ...section, features: next });
                  }}
                  placeholder="Description"
                  disabled={disabled}
                  className="h-7 text-xs"
                />
              </div>
            ))}
          </div>
          <ColorControl
            label="Accent Badge Color"
            value={section.accentColor || "#2563eb"}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, accentColor: val })}
          />
          <ColorControl
            label="Section Background"
            value={
              section.backgroundColor === "transparent"
                ? "#f8fafc"
                : section.backgroundColor
            }
            disabled={disabled}
            onChange={(val) => onChange({ ...section, backgroundColor: val })}
          />
        </div>
      );

    case "testimonial":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Quote</Label>
            <textarea
              value={section.quote}
              onChange={(e) => onChange({ ...section, quote: e.target.value })}
              rows={3}
              disabled={disabled}
              className="w-full p-2 text-xs rounded-md border bg-background resize-none"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Author Name</Label>
            <Input
              value={section.authorName}
              onChange={(e) =>
                onChange({ ...section, authorName: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Role / Company</Label>
            <Input
              value={section.authorRole}
              onChange={(e) =>
                onChange({ ...section, authorRole: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Star Rating ({section.rating})
            </Label>
            <input
              type="range"
              min={1}
              max={5}
              value={section.rating}
              onChange={(e) =>
                onChange({ ...section, rating: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full accent-primary"
            />
          </div>
          <ColorControl
            label="Card Background"
            value={section.backgroundColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, backgroundColor: val })}
          />
          <ColorControl
            label="Left Accent Stripe"
            value={section.accentColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, accentColor: val })}
          />
        </div>
      );

    case "faq":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Section Heading</Label>
            <Input
              value={section.sectionTitle || ""}
              onChange={(e) =>
                onChange({ ...section, sectionTitle: e.target.value || null })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-2 pt-2 border-t">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">FAQ Items</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled}
                onClick={() =>
                  onChange({
                    ...section,
                    faqs: [
                      ...section.faqs,
                      {
                        question: "New question?",
                        answer: "Clear answer here.",
                      },
                    ],
                  })
                }
                className="h-6 px-2 text-[11px] gap-1"
              >
                <Plus className="h-3 w-3" /> Add FAQ
              </Button>
            </div>
            {section.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-lg border p-2.5 space-y-1.5 bg-muted/20"
              >
                <div className="flex items-center gap-1">
                  <Input
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...section.faqs];
                      next[idx] = { ...faq, question: e.target.value };
                      onChange({ ...section, faqs: next });
                    }}
                    placeholder="Question"
                    disabled={disabled}
                    className="h-7 text-xs font-medium"
                  />
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...section,
                        faqs: section.faqs.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...section.faqs];
                    next[idx] = { ...faq, answer: e.target.value };
                    onChange({ ...section, faqs: next });
                  }}
                  rows={2}
                  disabled={disabled}
                  className="w-full p-1.5 text-xs rounded border bg-background resize-none"
                />
              </div>
            ))}
          </div>
        </div>
      );

    case "social":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Heading Label</Label>
            <Input
              value={section.title || ""}
              onChange={(e) =>
                onChange({ ...section, title: e.target.value || null })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-2 pt-2 border-t">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Social Links</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled}
                onClick={() =>
                  onChange({
                    ...section,
                    links: [
                      ...section.links,
                      {
                        platform: "website",
                        label: "Blog",
                        url: "https://example.com/blog",
                      },
                    ],
                  })
                }
                className="h-6 px-2 text-[11px] gap-1"
              >
                <Plus className="h-3 w-3" /> Add
              </Button>
            </div>
            {section.links.map((link, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                <Input
                  value={link.label}
                  onChange={(e) => {
                    const next = [...section.links];
                    next[idx] = { ...link, label: e.target.value };
                    onChange({ ...section, links: next });
                  }}
                  disabled={disabled}
                  className="h-7 text-xs"
                />
                <Input
                  value={link.url}
                  onChange={(e) => {
                    const next = [...section.links];
                    next[idx] = { ...link, url: e.target.value };
                    onChange({ ...section, links: next });
                  }}
                  disabled={disabled}
                  className="h-7 text-xs"
                />
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onChange({
                      ...section,
                      links: section.links.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <AlignmentPicker
            value={section.alignment}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, alignment: val })}
          />
          <ColorControl
            label="Section Background"
            value={section.backgroundColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, backgroundColor: val })}
          />
          <ColorControl
            label="Pill Background"
            value={section.iconBgColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, iconBgColor: val })}
          />
        </div>
      );

    case "divider":
      return (
        <div className="space-y-4">
          <ColorControl
            label="Line Color"
            value={section.color}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, color: val })}
          />
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Thickness ({section.thickness}px)
            </Label>
            <input
              type="range"
              min={1}
              max={8}
              value={section.thickness}
              onChange={(e) =>
                onChange({ ...section, thickness: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full accent-primary"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Vertical Margin ({section.margin}px)
            </Label>
            <input
              type="range"
              min={8}
              max={64}
              value={section.margin}
              onChange={(e) =>
                onChange({ ...section, margin: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full accent-primary"
            />
          </div>
        </div>
      );

    case "spacer":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label className="font-medium">Height</Label>
              <span className="font-mono text-muted-foreground">
                {section.height}px
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={120}
              step={4}
              value={section.height}
              onChange={(e) =>
                onChange({ ...section, height: Number(e.target.value) })
              }
              disabled={disabled}
              className="w-full accent-primary"
            />
          </div>
        </div>
      );

    case "footer":
      return (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Company Name</Label>
            <Input
              value={section.companyName}
              onChange={(e) =>
                onChange({ ...section, companyName: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Physical Address</Label>
            <textarea
              value={section.address}
              onChange={(e) =>
                onChange({ ...section, address: e.target.value })
              }
              rows={2}
              disabled={disabled}
              className="w-full p-2 text-xs rounded-md border bg-background resize-none"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Permission Note</Label>
            <Input
              value={section.secondaryText || ""}
              onChange={(e) =>
                onChange({
                  ...section,
                  secondaryText: e.target.value || null,
                })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Unsubscribe Label</Label>
            <Input
              value={section.unsubscribeText}
              onChange={(e) =>
                onChange({ ...section, unsubscribeText: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Unsubscribe URL / Tag</Label>
            <Input
              value={section.unsubscribeUrl}
              onChange={(e) =>
                onChange({ ...section, unsubscribeUrl: e.target.value })
              }
              disabled={disabled}
              className="h-8 text-xs font-mono"
            />
          </div>
          <ColorControl
            label="Background Color"
            value={section.backgroundColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, backgroundColor: val })}
          />
          <ColorControl
            label="Text Color"
            value={section.textColor}
            disabled={disabled}
            onChange={(val) => onChange({ ...section, textColor: val })}
          />
        </div>
      );

    case "html":
      return (
        <div className="space-y-3">
          <Label className="text-xs font-medium">
            Custom Sanitized HTML Snippet
          </Label>
          <textarea
            value={section.content}
            onChange={(e) =>
              onChange({ ...section, content: e.target.value })
            }
            rows={10}
            disabled={disabled}
            className="w-full p-2.5 text-xs font-mono rounded-md border bg-slate-950 text-slate-100 resize-none focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <p className="text-[11px] text-muted-foreground">
            Scripts and unsafe attributes are automatically sanitized. Liquid
            variables like <code className="font-mono">{"{{firstName}}"}</code>{" "}
            remain supported.
          </p>
        </div>
      );

    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Compact Shared Controls (Color Swatches, Merge Tags, Alignment)
// ---------------------------------------------------------------------------

function ColorControl({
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
      <Label className="text-xs font-medium">{label}</Label>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#2563eb"}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="h-7 w-7 rounded cursor-pointer border p-0.5 shrink-0"
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="h-7 text-xs font-mono"
        />
      </div>
      <div className="flex flex-wrap gap-1 pt-0.5">
        {COLOR_SWATCHES.map((swatch) => (
          <button
            key={swatch}
            type="button"
            disabled={disabled}
            onClick={() => onChange(swatch)}
            className={`h-4 w-4 rounded-full border transition-transform hover:scale-110 ${
              value.toLowerCase() === swatch.toLowerCase()
                ? "ring-2 ring-primary ring-offset-1"
                : "border-slate-300"
            }`}
            style={{ backgroundColor: swatch }}
            title={swatch}
          />
        ))}
      </div>
    </div>
  );
}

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
      >
        <AlignRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

function MergeTagQuickInsert({
  onInsert,
  disabled,
}: {
  onInsert: (tag: string) => void;
  disabled?: boolean;
}) {
  return (
    <select
      defaultValue=""
      disabled={disabled}
      onChange={(e) => {
        if (e.target.value) {
          onInsert(e.target.value);
          e.target.value = "";
        }
      }}
      className="h-6 rounded border bg-background px-1.5 text-[10px] font-medium text-primary cursor-pointer"
      title="Insert Liquid Merge Tag"
    >
      <option value="" disabled>
        + Variable
      </option>
      {MERGE_TAGS.map((item) => (
        <option key={item.tag} value={item.tag}>
          {item.label}
        </option>
      ))}
    </select>
  );
}

export { Sparkles };
