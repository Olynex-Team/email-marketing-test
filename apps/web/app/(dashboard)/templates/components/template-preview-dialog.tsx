"use client";

import React, { useState } from "react";
import { Monitor, Smartphone, Code2, Eye, Moon, Sun } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Badge } from "@repo/ui/components/badge";
import type { Template, TemplateSummary } from "../types";

interface TemplatePreviewDialogProps {
  template: Template | TemplateSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TemplatePreviewDialog({
  template,
  open,
  onOpenChange,
}: TemplatePreviewDialogProps) {
  const [deviceMode, setDeviceMode] = useState<"desktop" | "mobile">("desktop");
  const [viewMode, setViewMode] = useState<"preview" | "code">("preview");
  const [darkMode, setDarkMode] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-full h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-5 py-4 border-b shrink-0">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-base font-semibold truncate">
                {template.name}
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-0.5 truncate">
                Subject:{" "}
                <span className="text-foreground font-medium">
                  {template.subject}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* View Mode */}
              <div className="flex items-center gap-1 bg-muted p-1 rounded-md">
                <Button
                  type="button"
                  variant={viewMode === "preview" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-2.5 text-sm gap-1.5"
                  onClick={() => setViewMode("preview")}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview
                </Button>
                <Button
                  type="button"
                  variant={viewMode === "code" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-2.5 text-sm gap-1.5"
                  onClick={() => setViewMode("code")}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  HTML
                </Button>
              </div>

              {/* Device & Dark Mode (only in preview) */}
              {viewMode === "preview" && (
                <>
                  <div className="flex items-center gap-1 bg-muted p-1 rounded-md">
                    <Button
                      type="button"
                      variant={deviceMode === "desktop" ? "secondary" : "ghost"}
                      size="sm"
                      className="h-7 px-2.5 text-sm gap-1.5"
                      onClick={() => setDeviceMode("desktop")}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                      Desktop
                    </Button>
                    <Button
                      type="button"
                      variant={deviceMode === "mobile" ? "secondary" : "ghost"}
                      size="sm"
                      className="h-7 px-2.5 text-sm gap-1.5"
                      onClick={() => setDeviceMode("mobile")}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      Mobile
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant={darkMode ? "secondary" : "outline"}
                    size="sm"
                    className="h-8 px-2.5 text-xs gap-1"
                    onClick={() => setDarkMode((prev) => !prev)}
                    title="Simulate dark mode email client"
                  >
                    {darkMode ? (
                      <Sun className="h-3.5 w-3.5" />
                    ) : (
                      <Moon className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </>
              )}

              <Badge
                variant={
                  template.status === "ACTIVE"
                    ? "default"
                    : template.status === "DRAFT"
                      ? "outline"
                      : "secondary"
                }
                className="text-sm font-medium"
              >
                {template.status}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden bg-muted/40">
          {viewMode === "code" ? (
            <div className="h-full overflow-auto p-4">
              <pre className="text-sm font-mono text-slate-200 bg-slate-950 border border-border rounded-lg p-4 overflow-auto h-full whitespace-pre-wrap break-all">
                {template.content || "<!-- No HTML content -->"}
              </pre>
            </div>
          ) : (
            <div
              className={`h-full flex items-start justify-center p-4 transition-all duration-300 overflow-auto`}
            >
              <div
                className="bg-white dark:bg-white rounded-lg shadow-xl overflow-hidden transition-all duration-300"
                style={{
                  width: deviceMode === "mobile" ? "375px" : "100%",
                  maxWidth: deviceMode === "desktop" ? "680px" : "375px",
                  minHeight: "400px",
                }}
              >
                {template.content ? (
                  <iframe
                    srcDoc={template.content}
                    title={`Preview: ${template.name}`}
                    className="w-full border-0"
                    style={{
                      minHeight: "600px",
                      height: "100%",
                      filter: darkMode
                        ? "invert(0.92) hue-rotate(180deg)"
                        : undefined,
                    }}
                    sandbox=""
                  />
                ) : (
                  <div className="flex items-center justify-center h-64 text-sm text-slate-500">
                    No content to preview
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {template.previewText && (
          <div className="px-5 py-2.5 border-t bg-muted/30 shrink-0">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Preview text:</span>{" "}
              {template.previewText}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
