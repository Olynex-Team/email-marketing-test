"use client";

import React, { useState, useEffect } from "react";
import {
  Copy,
  Check,
  Code,
  Globe,
  ExternalLink,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@repo/ui/components/card";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@repo/ui/components/tabs";
import { toast } from "@repo/ui/hooks/use-toast";
import type { Form } from "../../types";

export function FormEmbedSnippet({ form }: { form: Form }) {
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [origin, setOrigin] = useState("https://app.olynex.com");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const formPublicKey = form.publicId || form.id;
  const publicUrl = `${origin}/p/forms/${formPublicKey}`;
  const embedUrl = `${origin}/embed/forms/${formPublicKey}`;

  const iframeSnippet = `<!-- Olynex Web Form: ${form.name} -->
<iframe
  src="${embedUrl}"
  width="100%"
  height="480"
  frameborder="0"
  style="border: none; width: 100%; max-width: 500px; display: block; margin: 0 auto;"
  title="${form.name}"
></iframe>`;

  const htmlEmbedSnippet = `<div id="olynex-form-${form.id}">
  <iframe
    src="${embedUrl}"
    width="100%"
    height="480"
    frameborder="0"
    style="border: none; width: 100%;"
    title="${form.name}"
  ></iframe>
</div>`;

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedType(null), 2500);
  };

  const isArchived = form.status === "ARCHIVED";

  return (
    <Card className="shadow-xs border bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-semibold">
              Share & Embed Form
            </CardTitle>
          </div>
          <a
            href={publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline font-medium"
          >
            <span>Open Public Page</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <CardDescription className="text-sm">
          Use the embed code to display this form on your website, or share the
          direct link with subscribers.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {isArchived && (
          <div className="flex items-center gap-2 p-2.5 rounded-md border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              This form is currently <strong>Archived</strong>. It will not
              accept submissions until reactivated.
            </span>
          </div>
        )}

        <Tabs defaultValue="iframe" className="w-full">
          <TabsList className="grid grid-cols-3 h-8 w-full max-w-[360px] text-sm">
            <TabsTrigger value="iframe" className="text-sm">
              iFrame Embed
            </TabsTrigger>
            <TabsTrigger value="link" className="text-sm">
              Direct Link
            </TabsTrigger>
            <TabsTrigger value="html" className="text-sm">
              HTML Widget
            </TabsTrigger>
          </TabsList>

          {/* iFrame Tab */}
          <TabsContent value="iframe" className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Embed directly into WordPress, Webflow, Shopify, or HTML:
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(iframeSnippet, "iframe")}
                className="h-7 text-sm gap-1.5"
              >
                {copiedType === "iframe" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Code</span>
                  </>
                )}
              </Button>
            </div>
            <div className="relative rounded-lg bg-slate-950 p-3.5 font-mono text-sm text-slate-100 dark:bg-slate-900 border overflow-x-auto">
              <pre className="whitespace-pre-wrap break-all">
                {iframeSnippet}
              </pre>
            </div>
          </TabsContent>

          {/* Direct Link Tab */}
          <TabsContent value="link" className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Hosted standalone form page URL:
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(publicUrl, "link")}
                className="h-7 text-sm gap-1.5"
              >
                {copiedType === "link" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy URL</span>
                  </>
                )}
              </Button>
            </div>
            <div className="relative rounded-lg bg-slate-950 p-3.5 font-mono text-sm text-slate-100 dark:bg-slate-900 border overflow-x-auto">
              <pre className="whitespace-pre-wrap break-all">{publicUrl}</pre>
            </div>
          </TabsContent>

          {/* HTML Widget Tab */}
          <TabsContent value="html" className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Containerized HTML snippet:
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(htmlEmbedSnippet, "html")}
                className="h-7 text-sm gap-1.5"
              >
                {copiedType === "html" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy HTML</span>
                  </>
                )}
              </Button>
            </div>
            <div className="relative rounded-lg bg-slate-950 p-3.5 font-mono text-sm text-slate-100 dark:bg-slate-900 border overflow-x-auto">
              <pre className="whitespace-pre-wrap break-all">
                {htmlEmbedSnippet}
              </pre>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/40 p-2.5 rounded-md border">
          <Globe className="h-4 w-4 text-primary shrink-0" />
          <span>
            Forms are mobile-responsive and automatically adapt to light and
            dark modes.
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
