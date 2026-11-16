"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Save,
  Loader2,
  Monitor,
  Smartphone,
  Code2,
  Eye,
  Columns2,
  Copy,
  Check,
  RotateCcw,
  AlertTriangle,
  FileCode,
  Mail,
  Sparkles,
  Info,
  Moon,
  Sun,
  Wand2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@repo/ui/components/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@repo/ui/components/alert-dialog";
import { toast } from "@repo/ui/hooks/use-toast";
import { analyzeEmailQuality } from "@repo/validation";
import { MERGE_TAGS } from "../../../../../components/email-builder";
import { updateTemplate } from "../../../../../lib/actions/templates";
import type { Template } from "../../types";

function extractPlainTextFromHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

interface TemplateEditorProps {
  template: Template;
}

const STARTER_BOILERPLATE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Email</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background: #f4f4f5; }
    .wrapper { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: #2563eb; color: #ffffff; padding: 36px 24px; text-align: center; }
    .body { padding: 32px 24px; color: #374151; line-height: 1.6; font-size: 15px; }
    .footer { padding: 24px; text-align: center; color: #9ca3af; font-size: 12px; border-top: 1px solid #f3f4f6; }
    .btn { display: inline-block; padding: 12px 28px; background: #2563eb; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1 style="margin:0;font-size:24px;font-weight:700;">Welcome to Our Newsletter</h1>
    </div>
    <div class="body">
      <p>Hello there,</p>
      <p>Thank you for joining our community. We are excited to have you on board!</p>
      <p>Here is what you can expect in the coming weeks:</p>
      <ul>
        <li>Curated industry updates and expert insights</li>
        <li>Exclusive tips and resources</li>
        <li>Early access to product updates</li>
      </ul>
      <p style="text-align:center;margin-top:28px;">
        <a href="https://example.com" class="btn">Get Started Today</a>
      </p>
    </div>
    <div class="footer">
      <p style="margin:0 0 8px;">You received this email because you subscribed to our newsletter.</p>
      <p style="margin:0;"><a href="#" style="color:#9ca3af;text-decoration:underline;">Unsubscribe</a></p>
    </div>
  </div>
</body>
</html>`;

export function TemplateEditor({ template }: TemplateEditorProps) {
  const router = useRouter();

  // Form State
  const [subject, setSubject] = useState(template.subject);
  const [previewText, setPreviewText] = useState(template.previewText || "");
  const [textContent, setTextContent] = useState(template.textContent || "");
  const [content, setContent] = useState(template.content);

  // Original tracking for dirty state
  const [initialSubject, setInitialSubject] = useState(template.subject);
  const [initialPreviewText, setInitialPreviewText] = useState(
    template.previewText || "",
  );
  const [initialTextContent, setInitialTextContent] = useState(
    template.textContent || "",
  );
  const [initialContent, setInitialContent] = useState(template.content);

  // UI state
  const [viewMode, setViewMode] = useState<"split" | "editor" | "preview">(
    "split",
  );
  const [deviceMode, setDeviceMode] = useState<"desktop" | "mobile">("desktop");
  const [darkMode, setDarkMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);
  const [confirmBoilerplateOpen, setConfirmBoilerplateOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const htmlTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isArchived = template.status === "ARCHIVED";

  const qualityReport = useMemo(
    () =>
      analyzeEmailQuality({
        subject,
        previewText,
        htmlContent: content,
        textContent,
        builderContent: template.builderContent ?? null,
      }),
    [subject, previewText, content, textContent, template.builderContent],
  );

  const handleInsertMergeTag = (tag: string) => {
    if (isArchived) return;
    const el = htmlTextareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${tag}`);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const updated = content.slice(0, start) + tag + content.slice(end);
    setContent(updated);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + tag.length, start + tag.length);
    });
  };

  const handleAutoExtractPlainText = () => {
    if (isArchived) return;
    const extracted = extractPlainTextFromHtml(content);
    if (!extracted) {
      toast.error("No text content could be extracted from current HTML.");
      return;
    }
    setTextContent(extracted);
    toast.success("Generated plain-text version from HTML.");
  };

  // Check for unsaved changes
  const isDirty =
    subject !== initialSubject ||
    previewText !== initialPreviewText ||
    textContent !== initialTextContent ||
    content !== initialContent;

  // Sync state if template prop changes
  useEffect(() => {
    setSubject(template.subject);
    setPreviewText(template.previewText || "");
    setTextContent(template.textContent || "");
    setContent(template.content);
    setInitialSubject(template.subject);
    setInitialPreviewText(template.previewText || "");
    setInitialTextContent(template.textContent || "");
    setInitialContent(template.content);
    setErrors({});
  }, [template]);

  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!subject.trim()) {
      newErrors.subject = "Subject line is required.";
    } else if (subject.trim().length > 998) {
      newErrors.subject = "Subject must be less than 998 characters.";
    }

    if (previewText.trim().length > 200) {
      newErrors.previewText = "Preview text must be less than 200 characters.";
    }

    if (textContent.length > 250_000) {
      newErrors.textContent =
        "Plain text fallback exceeds maximum size (250,000 characters).";
    }

    if (!content.trim()) {
      newErrors.content = "Email HTML content is required.";
    } else if (content.length > 500_000) {
      newErrors.content =
        "Content exceeds maximum allowable size (500,000 characters).";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [subject, previewText, textContent, content]);

  const handleSave = useCallback(async () => {
    if (isArchived) {
      toast.error(
        "Archived templates cannot be edited. Restore the template first.",
      );
      return;
    }

    if (!validate()) {
      toast.error("Please resolve validation errors before saving.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await updateTemplate(template.id, {
        subject: subject.trim(),
        previewText: previewText.trim() || null,
        textContent: textContent.trim() || null,
        content,
      });

      if (res.success) {
        toast.success("Template saved successfully.");
        setInitialSubject(subject.trim());
        setInitialPreviewText(previewText.trim());
        setInitialTextContent(textContent.trim());
        setInitialContent(content);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to save template.");
      }
    } catch {
      toast.error("An unexpected error occurred while saving.");
    } finally {
      setIsSaving(false);
    }
  }, [
    isArchived,
    validate,
    subject,
    previewText,
    textContent,
    content,
    template.id,
    router,
  ]);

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
      await navigator.clipboard.writeText(content);
      setHasCopied(true);
      toast.success("HTML content copied to clipboard.");
      setTimeout(() => setHasCopied(false), 2000);
    } catch {
      toast.error("Failed to copy to clipboard.");
    }
  };

  const applyBoilerplate = () => {
    setContent(STARTER_BOILERPLATE);
    if (errors.content) setErrors((prev) => ({ ...prev, content: "" }));
    setConfirmBoilerplateOpen(false);
    toast.success("Starter boilerplate loaded into editor.");
  };

  const handleInsertBoilerplate = () => {
    if (content.trim() && content !== STARTER_BOILERPLATE) {
      setConfirmBoilerplateOpen(true);
      return;
    }
    applyBoilerplate();
  };

  const handleReset = () => {
    if (!isDirty) return;
    setSubject(initialSubject);
    setPreviewText(initialPreviewText);
    setTextContent(initialTextContent);
    setContent(initialContent);
    setErrors({});
    toast.success("Reverted changes to last saved version.");
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Archived Warning Banner */}
      {isArchived && (
        <div className="flex items-center gap-3 p-3.5 rounded-lg border border-warning/25 bg-warning-subtle text-warning-text text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <div className="flex-1">
            <span className="font-semibold">This template is archived.</span>{" "}
            Archived templates are read-only and cannot be used in campaigns or
            edited. To resume editing, set the template status to Active using
            the actions menu above.
          </div>
        </div>
      )}

      {/* Visual Email Builder Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-primary/20 bg-primary/5 text-sm text-foreground">
        <div className="flex items-start gap-2.5">
          <div className="p-1.5 rounded-md bg-primary/10 text-primary mt-0.5 shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <span className="font-semibold text-foreground">
              {template.type === "BUILDER"
                ? "Visual Email Builder Template"
                : "Want a visual drag-free email builder?"}
            </span>
            <p className="text-muted-foreground text-sm mt-0.5">
              {template.type === "BUILDER"
                ? "This template is powered by structured sections. Edit hero, heading, buttons, images, and footer visually with live preview."
                : "You can design and customize this email using structured blocks (hero, buttons, text, image, divider, and footer) in the Visual Email Builder."}
            </p>
          </div>
        </div>
        <Button
          asChild
          size="sm"
          className="gap-1.5 text-sm bg-primary text-primary-foreground hover:bg-primary/90 shrink-0 self-start sm:self-center"
        >
          <Link href={`/templates/${template.id}/builder`}>
            <Sparkles className="h-3.5 w-3.5" />
            Open Visual Builder
          </Link>
        </Button>
      </div>

      {/* Editor Controls & Metadata Card */}
      <Card className="shadow-xs border bg-card">
        <CardHeader className="pb-3 pt-4 px-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base font-semibold flex items-center gap-2 flex-wrap">
                <Mail className="h-4 w-4 text-primary" />
                Email Envelope & Metadata
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border tabular-nums ${
                    qualityReport.grade === "A"
                      ? "bg-success-subtle text-success-text border-success/25"
                      : qualityReport.grade === "B"
                        ? "bg-info-subtle text-info-text border-info/25"
                        : "bg-warning-subtle text-warning-text border-warning/25"
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  Readiness {qualityReport.score}/100 · {qualityReport.htmlSizeKb}KB
                  {qualityReport.gmailClipSafe ? "" : " (Clip Risk)"}
                </span>
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                Configure the subject line and inbox preview snippet for this
                template.
              </p>
            </div>

            {/* Save & Dirty Indicator */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              {isDirty && !isArchived && (
                <span className="text-xs font-medium text-warning-text bg-warning-subtle px-2.5 py-1 rounded border border-warning/25 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-warning animate-pulse" />
                  Unsaved changes
                </span>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={!isDirty || isSaving || isArchived}
                className="h-8 text-sm gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSave}
                disabled={isSaving || isArchived}
                className="h-8 text-sm gap-1.5 min-w-[110px]"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    Save Template
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-5 pb-5 pt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {/* Subject Line */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="editor-subject" className="text-sm font-medium">
                  Subject Line <span className="text-destructive">*</span>
                </Label>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {subject.length}/998 chars
                </span>
              </div>
              <Input
                id="editor-subject"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (errors.subject)
                    setErrors((prev) => ({ ...prev, subject: "" }));
                }}
                placeholder="e.g. Welcome to our community!"
                disabled={isSaving || isArchived}
                className={`h-10 text-sm ${errors.subject ? "border-destructive ring-destructive" : ""}`}
              />
              {errors.subject ? (
                <p className="text-sm font-medium text-destructive-text">
                  {errors.subject}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  The subject line your recipients will see in their email
                  inbox.
                </p>
              )}
            </div>

            {/* Preview Text */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="editor-preview" className="text-sm font-medium">
                  Preview Text{" "}
                  <span className="text-muted-foreground font-normal">
                    (inbox teaser)
                  </span>
                </Label>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {previewText.length}/200 chars
                </span>
              </div>
              <Input
                id="editor-preview"
                value={previewText}
                onChange={(e) => {
                  setPreviewText(e.target.value);
                  if (errors.previewText)
                    setErrors((prev) => ({ ...prev, previewText: "" }));
                }}
                placeholder="e.g. Open for exclusive onboarding tips and next steps..."
                disabled={isSaving || isArchived}
                className={`h-10 text-sm ${errors.previewText ? "border-destructive ring-destructive" : ""}`}
              />
              {errors.previewText ? (
                <p className="text-sm font-medium text-destructive-text">
                  {errors.previewText}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Snippet displayed beside the subject line in supported email
                  clients.
                </p>
              )}
            </div>
            {/* Plain Text Fallback */}
            <div className="space-y-1.5 md:col-span-2 pt-2 border-t border-border">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label htmlFor="editor-text-content" className="text-sm font-medium">
                  Plain-Text Alternative{" "}
                  <span className="text-muted-foreground font-normal">
                    (optional multipart fallback for spam filters &amp; non-HTML clients)
                  </span>
                </Label>
                <div className="flex items-center gap-2">
                  {!isArchived && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleAutoExtractPlainText}
                      className="h-8 px-2.5 text-sm gap-1.5 text-primary hover:text-primary"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      Auto-Extract from HTML
                    </Button>
                  )}
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {textContent.length.toLocaleString()}/250,000 chars
                  </span>
                </div>
              </div>
              <textarea
                id="editor-text-content"
                rows={3}
                value={textContent}
                onChange={(e) => {
                  setTextContent(e.target.value);
                  if (errors.textContent)
                    setErrors((prev) => ({ ...prev, textContent: "" }));
                }}
                placeholder="Leave blank to auto-generate plain text from HTML on send, or provide custom plain-text copy..."
                disabled={isSaving || isArchived}
                className={`w-full rounded-md border bg-background px-3.5 py-2.5 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${errors.textContent ? "border-destructive ring-destructive" : "border-input"}`}
              />
              {errors.textContent && (
                <p className="text-sm font-medium text-destructive-text">
                  {errors.textContent}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Workspace: Mode Toolbar */}
      <div className="flex items-center justify-between gap-3 flex-wrap bg-muted/40 p-2 rounded-lg border">
        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 bg-background p-1 rounded-md border shadow-2xs">
          <Button
            type="button"
            variant={viewMode === "editor" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 px-2.5 text-sm gap-1.5"
            onClick={() => setViewMode("editor")}
          >
            <Code2 className="h-3.5 w-3.5" />
            Editor Only
          </Button>
          <Button
            type="button"
            variant={viewMode === "split" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 px-2.5 text-sm gap-1.5"
            onClick={() => setViewMode("split")}
          >
            <Columns2 className="h-3.5 w-3.5" />
            Split View
          </Button>
          <Button
            type="button"
            variant={viewMode === "preview" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 px-2.5 text-sm gap-1.5"
            onClick={() => setViewMode("preview")}
          >
            <Eye className="h-3.5 w-3.5" />
            Live Preview
          </Button>
        </div>

        {/* Toolbar Actions */}
        <div className="flex items-center gap-2">
          {/* Device Toggle (shown when preview is visible) */}
          {(viewMode === "split" || viewMode === "preview") && (
            <div className="flex items-center gap-1 bg-background p-1 rounded-md border shadow-2xs">
              <Button
                type="button"
                variant={deviceMode === "desktop" ? "secondary" : "ghost"}
                size="sm"
                className="h-7 px-2 text-sm gap-1"
                onClick={() => setDeviceMode("desktop")}
                title="Desktop View (680px max width)"
              >
                <Monitor className="h-3.5 w-3.5" />
                Desktop
              </Button>
              <Button
                type="button"
                variant={deviceMode === "mobile" ? "secondary" : "ghost"}
                size="sm"
                className="h-7 px-2 text-sm gap-1"
                onClick={() => setDeviceMode("mobile")}
                title="Mobile View (375px width)"
              >
                <Smartphone className="h-3.5 w-3.5" />
                Mobile
              </Button>
              <Button
                type="button"
                variant={darkMode ? "secondary" : "ghost"}
                size="sm"
                className="h-7 px-2 text-sm"
                onClick={() => setDarkMode((d) => !d)}
                title="Simulate Dark Mode Inbox"
              >
                {darkMode ? (
                  <Sun className="h-3.5 w-3.5" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyHtml}
            className="h-7 px-2.5 text-sm gap-1.5"
          >
            {hasCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-success-text" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy HTML
              </>
            )}
          </Button>

          {!isArchived && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleInsertBoilerplate}
              className="h-7 px-2.5 text-sm gap-1.5"
              title="Insert responsive HTML starter boilerplate"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Starter Template
            </Button>
          )}

          <div className="relative group ml-1 flex items-center justify-center">
            <Info className="h-4 w-4 text-muted-foreground cursor-help" />
            <div className="absolute top-full right-0 mt-2 w-72 p-3.5 bg-popover border shadow-md rounded-md text-sm text-popover-foreground opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
              <p className="font-semibold mb-1.5 text-sm">Personalization Variables</p>
              <ul className="space-y-1 text-sm text-muted-foreground font-mono">
                <li>{"{{firstName}}"}</li>
                <li>{"{{lastName}}"}</li>
                <li>{"{{email}}"}</li>
                <li>{"{{unsubscribe_url}}"}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Main Workspace Panels */}
      <div
        className={`grid gap-5 w-full ${
          viewMode === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {/* Panel 1: HTML Content Editor */}
        {(viewMode === "split" || viewMode === "editor") && (
          <Card className="shadow-xs border flex flex-col overflow-hidden">
            <CardHeader className="py-3 px-4 border-b bg-muted/20 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  HTML Source Editor
                </CardTitle>
              </div>
              <span className="text-sm font-mono text-muted-foreground tabular-nums">
                {content.length.toLocaleString()} / 500,000 chars
              </span>
            </CardHeader>
            <CardContent className="p-0 flex-1 flex flex-col bg-background">
              {!isArchived && (
                <div className="px-3 py-1.5 border-b border-border bg-muted/30 flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-1">
                    Insert Variable:
                  </span>
                  {MERGE_TAGS.map((item) => (
                    <button
                      key={item.tag}
                      type="button"
                      onClick={() => handleInsertMergeTag(item.tag)}
                      className="px-2 py-0.5 rounded bg-background hover:bg-primary/10 hover:text-primary border border-border text-xs font-mono transition-colors"
                      title={`${item.label} — ${item.hint}`}
                    >
                      {item.tag}
                    </button>
                  ))}
                </div>
              )}
              <textarea
                ref={htmlTextareaRef}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  if (errors.content)
                    setErrors((prev) => ({ ...prev, content: "" }));
                }}
                disabled={isSaving || isArchived}
                placeholder="Paste or write your HTML email markup here..."
                spellCheck={false}
                className="w-full h-[620px] p-4 text-sm font-mono bg-slate-950 text-slate-100 resize-none focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed select-text"
              />
              {errors.content && (
                <div className="p-3 border-t border-destructive/25 bg-destructive-subtle text-destructive-text text-sm font-medium">
                  {errors.content}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Panel 2: Live Device Preview */}
        {(viewMode === "split" || viewMode === "preview") && (
          <Card className="shadow-xs border flex flex-col overflow-hidden">
            <CardHeader className="py-3 px-4 border-b bg-muted/20 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Live Email Preview (
                  {deviceMode === "desktop" ? "Desktop 680px" : "Mobile 375px"})
                </CardTitle>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-success" />
                <span className="text-sm text-muted-foreground font-medium">
                  Real-time
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0 flex-1 flex flex-col bg-muted/40 overflow-hidden">
              {/* Mock Inbox Envelope Header */}
              <div className="bg-background border-b border-border px-4 py-2.5 flex flex-col gap-1 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground truncate">
                    Subject:{" "}
                    {subject || (
                      <span className="italic text-muted-foreground">
                        (No subject)
                      </span>
                    )}
                  </span>
                  <span className="text-sm text-muted-foreground shrink-0">
                    Just now
                  </span>
                </div>
                {previewText ? (
                  <p className="text-sm text-muted-foreground truncate">
                    <span className="font-medium text-foreground">
                      Preview:
                    </span>{" "}
                    {previewText}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    No preview text set
                  </p>
                )}
              </div>

              {/* Viewport Frame */}
              <div className="flex-1 overflow-auto p-4 flex justify-center items-start min-h-[560px]">
                <div
                  className="bg-white rounded-lg shadow-xl overflow-hidden transition-all duration-300 w-full"
                  style={{
                    maxWidth: deviceMode === "mobile" ? "375px" : "680px",
                    minHeight: "520px",
                  }}
                >
                  {content ? (
                    <iframe
                      srcDoc={content}
                      title={`Preview: ${template.name}`}
                      className="w-full border-0"
                      style={{
                        minHeight: "520px",
                        height: "100%",
                        filter: darkMode
                          ? "invert(0.92) hue-rotate(180deg)"
                          : undefined,
                      }}
                      sandbox=""
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-64 text-slate-500 gap-2">
                      <FileCode className="h-8 w-8 text-slate-400" />
                      <p className="text-sm">No HTML content to preview</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Floating / Bottom Action Bar when dirty */}
      {isDirty && !isArchived && (
        <div className="sticky bottom-4 z-20 flex items-center justify-between p-3.5 bg-background/95 backdrop-blur-md rounded-lg border border-border shadow-lg">
          <div className="flex items-center gap-2 text-sm">
            <span className="h-2 w-2 rounded-full bg-warning animate-ping" />
            <span className="font-medium">
              You have unsaved changes to this template.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReset}
              disabled={isSaving}
              className="h-8 text-sm"
            >
              Discard Changes
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isSaving}
              className="h-8 text-sm gap-1.5"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      <AlertDialog
        open={confirmBoilerplateOpen}
        onOpenChange={setConfirmBoilerplateOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace current HTML?</AlertDialogTitle>
            <AlertDialogDescription>
              Replacing the editor content with starter email boilerplate will
              overwrite your current HTML markup. You can reset before saving.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={applyBoilerplate}>
              Replace HTML
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
