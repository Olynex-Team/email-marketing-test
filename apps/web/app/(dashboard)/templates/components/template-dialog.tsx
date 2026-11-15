"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, FileText, LayoutTemplate, Sparkles } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@repo/ui/components/dialog";
import { toast } from "@repo/ui/hooks/use-toast";
import {
  generateEmailHtml,
  getDefaultStarterBuilderContent,
} from "@repo/validation";
import {
  createTemplate,
  updateTemplate,
} from "../../../../lib/actions/templates";
import type { TemplateSummary, Template } from "../types";

interface TemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template?: TemplateSummary | Template | null;
  onSuccess?: () => void;
  onBrowseGallery?: () => void;
}

const STARTER_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Email</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 0; padding: 0; background: #f4f4f5; }
    .wrapper { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: #1d4ed8; color: #ffffff; padding: 32px 24px; text-align: center; }
    .body { padding: 32px 24px; color: #374151; line-height: 1.6; }
    .footer { padding: 24px; text-align: center; color: #9ca3af; font-size: 12px; }
    .btn { display: inline-block; padding: 12px 24px; background: #1d4ed8; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1 style="margin:0;font-size:24px;">Hello from Olynex!</h1>
    </div>
    <div class="body">
      <p>Hi there,</p>
      <p>Welcome to your new email template. Edit the HTML below to customise this email for your audience.</p>
      <p style="text-align:center;margin-top:32px;">
        <a href="#" class="btn">Call to Action</a>
      </p>
    </div>
    <div class="footer">
      <p>You are receiving this because you subscribed to our list.</p>
    </div>
  </div>
</body>
</html>`;

export function TemplateDialog({
  open,
  onOpenChange,
  template = null,
  onSuccess,
  onBrowseGallery,
}: TemplateDialogProps) {
  const router = useRouter();
  const isEditing = !!template;

  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [content, setContent] = useState("");
  const [templateType, setTemplateType] = useState<"BUILDER" | "HTML">(
    "BUILDER",
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (template) {
        setName(template.name);
        setSubject(template.subject);
        setPreviewText(template.previewText || "");
        setContent("content" in template ? template.content || "" : "");
        setTemplateType(template.type);
      } else {
        setName("");
        setSubject("");
        setPreviewText("");
        setTemplateType("BUILDER");
        setContent(generateEmailHtml(getDefaultStarterBuilderContent()));
      }
      setErrors({});
    }
  }, [open, template]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = "Template name is required.";
    else if (name.trim().length > 150)
      newErrors.name = "Name must be less than 150 characters.";

    if (!subject.trim()) newErrors.subject = "Subject line is required.";
    else if (subject.trim().length > 998)
      newErrors.subject = "Subject must be less than 998 characters.";

    if (templateType === "HTML" && !content.trim()) {
      newErrors.content = "Email HTML content is required.";
    }

    if (previewText.trim().length > 200)
      newErrors.previewText = "Preview text must be less than 200 characters.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const res = isEditing
        ? await updateTemplate(template.id, {
            name: name.trim(),
            subject: subject.trim(),
            previewText: previewText.trim() || null,
            ...(templateType === "HTML" ? { content } : {}),
          })
        : await createTemplate({
            name: name.trim(),
            subject: subject.trim(),
            previewText: previewText.trim() || null,
            content,
            type: templateType,
          });

      if (!res.success) {
        toast.error(
          res.error || `Failed to ${isEditing ? "update" : "create"} template.`,
        );
        return;
      }

      toast.success(
        isEditing
          ? `Template "${name}" updated successfully.`
          : `Template "${name}" created successfully.`,
      );
      onOpenChange(false);
      onSuccess?.();

      if (!isEditing && res.data?.id) {
        if (templateType === "BUILDER") {
          router.push(`/templates/${res.data.id}/builder`);
        } else {
          router.push(`/templates/${res.data.id}`);
        }
      }
    } catch {
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              {templateType === "BUILDER" ? (
                <Sparkles className="h-5 w-5" />
              ) : isEditing ? (
                <FileText className="h-5 w-5" />
              ) : (
                <LayoutTemplate className="h-5 w-5" />
              )}
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold">
                {isEditing ? "Edit Template" : "Create Template"}
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground mt-0.5">
                {isEditing
                  ? "Update the template details and configuration."
                  : "Create a new email template using the visual builder or custom HTML."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Template Type Choice (Create Mode Only) */}
            {!isEditing && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Creation Mode</Label>
                <div
                  className={`grid grid-cols-1 gap-3 ${
                    onBrowseGallery ? "sm:grid-cols-3" : "sm:grid-cols-2"
                  }`}
                >
                  {onBrowseGallery && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        onBrowseGallery();
                      }}
                      className="p-3.5 rounded-lg border border-primary/30 bg-primary/5 hover:bg-primary/10 text-left flex items-start gap-3 transition-all"
                    >
                      <div className="p-2 rounded-md bg-primary text-primary-foreground">
                        <LayoutTemplate className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                          <span>Pre-Built Gallery</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Pick from 8 curated enterprise starter templates.
                        </p>
                      </div>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setTemplateType("BUILDER");
                      setContent(
                        generateEmailHtml(getDefaultStarterBuilderContent()),
                      );
                    }}
                    className={`p-3.5 rounded-lg border text-left flex items-start gap-3 transition-all ${
                      templateType === "BUILDER"
                        ? "border-primary ring-2 ring-primary/20 bg-primary/5"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <div
                      className={`p-2 rounded-md ${
                        templateType === "BUILDER"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                        <span>Visual Email Builder</span>
                        <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.2 rounded font-normal">
                          Recommended
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Design emails visually using customizable blocks (Hero,
                        Buttons, Text, Images).
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTemplateType("HTML");
                      setContent(STARTER_HTML);
                    }}
                    className={`p-3.5 rounded-lg border text-left flex items-start gap-3 transition-all ${
                      templateType === "HTML"
                        ? "border-primary ring-2 ring-primary/20 bg-primary/5"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <div
                      className={`p-2 rounded-md ${
                        templateType === "HTML"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-foreground">
                        Custom HTML Source
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Write or paste raw HTML email code with inline CSS.
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Name + Subject row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="tpl-name" className="text-sm font-medium">
                  Template Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="tpl-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: "" }));
                  }}
                  placeholder="e.g. Monthly Newsletter"
                  className={`h-9 text-base ${errors.name ? "border-destructive" : ""}`}
                  disabled={isSubmitting}
                />
                {errors.name && (
                  <p className="text-[11px] font-medium text-destructive">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tpl-subject" className="text-sm font-medium">
                  Subject Line <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="tpl-subject"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (errors.subject)
                      setErrors((p) => ({ ...p, subject: "" }));
                  }}
                  placeholder="e.g. Welcome to our community!"
                  className={`h-9 text-base ${errors.subject ? "border-destructive" : ""}`}
                  disabled={isSubmitting}
                />
                {errors.subject && (
                  <p className="text-[11px] font-medium text-destructive">
                    {errors.subject}
                  </p>
                )}
              </div>
            </div>

            {/* Preview Text */}
            <div className="space-y-1.5">
              <Label htmlFor="tpl-preview" className="text-sm font-medium">
                Preview Text{" "}
                <span className="text-muted-foreground font-normal">
                  (optional)
                </span>
              </Label>
              <Input
                id="tpl-preview"
                value={previewText}
                onChange={(e) => {
                  setPreviewText(e.target.value);
                  if (errors.previewText)
                    setErrors((p) => ({ ...p, previewText: "" }));
                }}
                placeholder="A short teaser shown in email clients..."
                className={`h-9 text-base ${errors.previewText ? "border-destructive" : ""}`}
                disabled={isSubmitting}
              />
              {errors.previewText && (
                <p className="text-[11px] font-medium text-destructive">
                  {errors.previewText}
                </p>
              )}
              <p className="text-[11px] text-muted-foreground">
                {previewText.length}/200 characters
              </p>
            </div>

            {/* HTML Content (Only in HTML mode or editing) */}
            {templateType === "HTML" && (
              <div className="space-y-1.5">
                <Label htmlFor="tpl-content" className="text-sm font-medium">
                  HTML Content <span className="text-destructive">*</span>
                </Label>
                <textarea
                  id="tpl-content"
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    if (errors.content)
                      setErrors((p) => ({ ...p, content: "" }));
                  }}
                  placeholder="Paste your email HTML here..."
                  rows={10}
                  disabled={isSubmitting}
                  className={`w-full resize-y rounded-md border bg-background px-3 py-2 text-sm font-mono shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 min-h-[180px] ${
                    errors.content ? "border-destructive" : "border-input"
                  }`}
                />
                {errors.content && (
                  <p className="text-[11px] font-medium text-destructive">
                    {errors.content}
                  </p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Paste full HTML email markup. You can use inline styles for
                  email client compatibility.
                </p>
              </div>
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t shrink-0 flex flex-row justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="min-w-[100px]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  {isEditing ? "Saving..." : "Creating..."}
                </>
              ) : isEditing ? (
                "Save Changes"
              ) : templateType === "BUILDER" ? (
                "Create & Open Builder"
              ) : (
                "Create Template"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
