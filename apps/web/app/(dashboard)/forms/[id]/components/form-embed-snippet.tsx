'use client';

import React, { useState } from 'react';
import { Copy, Check, Code, Globe } from 'lucide-react';
import { Button } from '@repo/ui/components/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@repo/ui/components/card';
import { toast } from '@repo/ui/hooks/use-toast';
import type { Form } from '../../types';

export function FormEmbedSnippet({ form }: { form: Form }) {
  const [copied, setCopied] = useState(false);

  const embedScript = `<!-- Olynex Web Form: ${form.name} -->
<div id="olynex-form-${form.id}"></div>
<script 
  src="${typeof window !== 'undefined' ? window.location.origin : 'https://app.olynex.com'}/api/v1/forms/${form.id}/embed.js" 
  async
></script>`;

  const handleCopy = () => {
    navigator.clipboard.writeText(embedScript);
    setCopied(true);
    toast.success('Embed code copied to clipboard!');
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Card className="shadow-xs border bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-semibold">
              Embed on your Website
            </CardTitle>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
            className="h-8 text-xs gap-1.5"
          >
            {copied ? (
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
        <CardDescription className="text-xs">
          Paste this snippet into your website or landing page HTML where you
          want the form to appear.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="relative rounded-lg bg-slate-950 p-4 font-mono text-xs text-slate-100 dark:bg-slate-900 border overflow-x-auto">
          <pre className="whitespace-pre-wrap break-all">{embedScript}</pre>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/40 p-2.5 rounded-md border">
          <Globe className="h-4 w-4 text-primary shrink-0" />
          <span>
            This form is responsive and will automatically match the width of its
            container.
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
