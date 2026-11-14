"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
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
import { submitFormSchema } from "@repo/validation";
import { submitPublicFormAction } from "../../lib/actions/forms";
import { submitLandingPageFormAction } from "../../lib/actions/landing-pages";
import type { FormField } from "../../app/(dashboard)/forms/types";

export interface PublicFormRendererProps {
  form: {
    id: string;
    name: string;
    description: string | null;
    fields: FormField[];
    status: "ACTIVE" | "ARCHIVED";
  };
  embed?: boolean;
  landingPageSlug?: string;
}

export function PublicFormRenderer({
  form,
  embed = false,
  landingPageSlug,
}: PublicFormRendererProps) {
  const [formData, setFormData] = useState<{
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    company: string;
    website: string;
    [key: string]: string;
  }>({
    email: "",
    firstName: "",
    lastName: "",
    phone: "",
    company: "",
    website: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const enabledFields = (form.fields || [])
    .filter((f) => f.enabled)
    .sort((a, b) => a.order - b.order);

  const handleChange = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (serverError) {
      setServerError(null);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Validate email
    const emailVal = formData.email?.trim() || "";
    if (!emailVal) {
      newErrors.email = "Email address is required.";
    } else {
      const emailValidation = submitFormSchema.shape.email.safeParse(emailVal);
      if (!emailValidation.success) {
        newErrors.email = "Please enter a valid email address.";
      }
    }

    // Validate other required fields
    for (const field of enabledFields) {
      if (field.fieldKey === "email") continue;
      if (field.required) {
        const value = formData[field.fieldKey]?.trim();
        if (!value) {
          newErrors[field.fieldKey] =
            `${field.label || field.fieldKey} is required.`;
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (form.status !== "ACTIVE") {
      setServerError("This form is currently not accepting submissions.");
      return;
    }

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        email: (formData.email || "").trim(),
        firstName: formData.firstName?.trim() || null,
        lastName: formData.lastName?.trim() || null,
        phone: formData.phone?.trim() || null,
        company: formData.company?.trim() || null,
        honeypot: formData.website || null,
      };

      let result;
      if (landingPageSlug) {
        result = await submitLandingPageFormAction(
          landingPageSlug,
          form.id,
          payload,
        );
      } else {
        result = await submitPublicFormAction(form.id, payload);
      }

      if (!result.success) {
        setServerError(
          result.error || "Failed to submit form. Please try again.",
        );
      } else {
        if (result.redirectUrl && typeof window !== "undefined") {
          window.location.href = result.redirectUrl;
          return;
        }
        setSubmittedMessage(result.message || null);
        setIsSubmitted(true);
      }
    } catch {
      setServerError("An unexpected network error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      email: "",
      firstName: "",
      lastName: "",
      phone: "",
      company: "",
      website: "",
    });
    setErrors({});
    setServerError(null);
    setSubmittedMessage(null);
    setIsSubmitted(false);
  };

  const content = (
    <>
      <CardHeader
        className={`text-center ${embed ? "px-0 pt-0 pb-4" : "pb-4"}`}
      >
        <CardTitle className="text-xl font-bold tracking-tight text-foreground">
          {form.name}
        </CardTitle>
        {form.description && (
          <CardDescription className="text-base mt-1 text-muted-foreground">
            {form.description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className={embed ? "px-0 pb-0" : ""}>
        {isSubmitted ? (
          <div className="flex flex-col items-center justify-center py-6 text-center gap-3 animate-in fade-in zoom-in-95 duration-300">
            <div className="rounded-full bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-foreground text-base">
                Thank you for subscribing!
              </h3>
              <p className="text-sm text-muted-foreground max-w-[280px]">
                {submittedMessage ||
                  "Your information has been successfully received."}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="mt-2 text-sm"
            >
              Submit another response
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "-9999px",
                width: "1px",
                height: "1px",
                overflow: "hidden",
              }}
            >
              <label htmlFor={`hp-${form.id}`}>Website</label>
              <input
                id={`hp-${form.id}`}
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={formData.website || ""}
                onChange={(e) => handleChange("website", e.target.value)}
              />
            </div>
            {serverError && (
              <div className="flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="flex-1">{serverError}</div>
              </div>
            )}

            {enabledFields.length === 0 ? (
              <div className="text-center py-4 text-sm text-muted-foreground italic">
                This form has no active fields.
              </div>
            ) : (
              enabledFields.map((field) => {
                const key = field.fieldKey;
                const fieldError = errors[key];
                const inputType =
                  key === "email" ? "email" : key === "phone" ? "tel" : "text";

                return (
                  <div key={field.id} className="space-y-1.5">
                    <Label
                      htmlFor={`field-${field.id}`}
                      className="text-sm font-medium text-foreground flex items-center justify-between"
                    >
                      <span>
                        {field.label}
                        {field.required && (
                          <span className="text-destructive ml-1">*</span>
                        )}
                      </span>
                    </Label>
                    <Input
                      id={`field-${field.id}`}
                      type={inputType}
                      placeholder={field.placeholder || ""}
                      value={formData[key] || ""}
                      onChange={(e) => handleChange(key, e.target.value)}
                      disabled={isSubmitting}
                      className={`h-9 text-base ${
                        fieldError
                          ? "border-destructive focus-visible:ring-destructive/30"
                          : ""
                      }`}
                    />
                    {fieldError && (
                      <p className="text-[11px] font-medium text-destructive mt-0.5">
                        {fieldError}
                      </p>
                    )}
                  </div>
                );
              })
            )}

            <Button
              type="submit"
              className="w-full mt-2 font-medium"
              size="sm"
              disabled={isSubmitting || enabledFields.length === 0}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <span>Submitting...</span>
                </>
              ) : (
                "Subscribe"
              )}
            </Button>
          </form>
        )}
      </CardContent>
    </>
  );

  if (embed) {
    return <div className="w-full">{content}</div>;
  }

  return (
    <Card className="w-full max-w-[460px] shadow-xl border bg-card/95 backdrop-blur">
      {content}
    </Card>
  );
}
