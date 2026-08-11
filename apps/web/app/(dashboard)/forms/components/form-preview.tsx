"use client";

import React, { useState } from "react";
import { Monitor, Smartphone, CheckCircle2 } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@repo/ui/components/card";
import type { FormField } from "../types";

interface FormPreviewProps {
  name: string;
  description?: string | null;
  fields: FormField[];
}

export function FormPreview({ name, description, fields }: FormPreviewProps) {
  const [deviceMode, setDeviceMode] = useState<"desktop" | "mobile">("desktop");
  const [submitted, setSubmitted] = useState(false);

  const enabledFields = fields
    .filter((f) => f.enabled)
    .sort((a, b) => a.order - b.order);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Device Mode Toggle */}
      <div className="flex items-center justify-between bg-muted/40 p-2 rounded-lg border">
        <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider pl-2">
          Live Form Preview
        </span>
        <div className="flex items-center gap-1 bg-background p-1 rounded-md border shadow-sm">
          <Button
            type="button"
            variant={deviceMode === "desktop" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 px-2.5 text-sm gap-1.5"
            onClick={() => setDeviceMode("desktop")}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>Desktop</span>
          </Button>
          <Button
            type="button"
            variant={deviceMode === "mobile" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 px-2.5 text-sm gap-1.5"
            onClick={() => setDeviceMode("mobile")}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Mobile</span>
          </Button>
        </div>
      </div>

      {/* Preview Container */}
      <div className="flex justify-center items-center min-h-[360px] bg-slate-950/5 dark:bg-slate-900/30 rounded-xl p-6 border border-dashed transition-all duration-300">
        <div
          className={`transition-all duration-300 w-full ${
            deviceMode === "mobile" ? "max-w-[340px]" : "max-w-[480px]"
          }`}
        >
          <Card className="shadow-lg border bg-card/95 backdrop-blur">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-xl font-bold tracking-tight">
                {name.trim() || "Newsletter Signup"}
              </CardTitle>
              {description ? (
                <CardDescription className="text-base">
                  {description}
                </CardDescription>
              ) : (
                <CardDescription className="text-sm text-muted-foreground">
                  Stay updated with our latest announcements and product
                  releases.
                </CardDescription>
              )}
            </CardHeader>

            <CardContent>
              {submitted ? (
                <div className="flex flex-col items-center justify-center py-6 text-center gap-2">
                  <CheckCircle2 className="h-10 w-10 text-emerald-500 animate-in zoom-in-50 duration-300" />
                  <p className="font-semibold text-foreground text-base">
                    Thank you for subscribing!
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Check your inbox for confirmation.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {enabledFields.length === 0 ? (
                    <div className="text-center py-4 text-sm text-muted-foreground italic">
                      No fields enabled. Enable at least Email field.
                    </div>
                  ) : (
                    enabledFields.map((field) => (
                      <div key={field.id} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-medium">
                            {field.label}
                            {field.required && (
                              <span className="text-destructive ml-1">*</span>
                            )}
                          </Label>
                        </div>
                        <Input
                          type={
                            field.fieldKey === "email"
                              ? "email"
                              : field.fieldKey === "phone"
                                ? "tel"
                                : "text"
                          }
                          placeholder={field.placeholder || ""}
                          required={field.required}
                          disabled={submitted}
                          className="h-9 text-base"
                        />
                      </div>
                    ))
                  )}

                  <Button
                    type="submit"
                    className="w-full mt-2 font-medium"
                    size="sm"
                    disabled={enabledFields.length === 0 || submitted}
                  >
                    Subscribe
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
