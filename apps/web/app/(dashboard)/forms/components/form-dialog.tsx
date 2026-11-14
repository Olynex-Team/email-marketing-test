"use client";

import React, { useState, useEffect } from "react";
import { defaultFormFields } from "@repo/validation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@repo/ui/components/dialog";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@repo/ui/components/tabs";
import { toast } from "@repo/ui/hooks/use-toast";
import { Sliders, Eye, Loader2 } from "lucide-react";
import { FormBuilder } from "./form-builder";
import { FormPreview } from "./form-preview";
import {
  createForm,
  updateForm,
  getFormOptions,
} from "../../../../lib/actions/forms";
import type { Form, FormField, ListObject, TagObject } from "../types";

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form?: Form | null;
  onSuccess?: () => void;
}

export function FormDialog({
  open,
  onOpenChange,
  form,
  onSuccess,
}: FormDialogProps) {
  const isEditing = !!form;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [fields, setFields] = useState<FormField[]>(defaultFormFields);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [status, setStatus] = useState<"ACTIVE" | "ARCHIVED">("ACTIVE");
  const [doubleOptIn, setDoubleOptIn] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [redirectUrl, setRedirectUrl] = useState("");

  const [availableLists, setAvailableLists] = useState<ListObject[]>([]);
  const [availableTags, setAvailableTags] = useState<TagObject[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"builder" | "preview">("builder");

  // Load lists and tags on dialog open
  useEffect(() => {
    if (open) {
      getFormOptions().then((res) => {
        if (res.success && res.data) {
          setAvailableLists(res.data.lists || []);
          setAvailableTags(res.data.tags || []);
        }
      });
    }
  }, [open]);

  // Sync form state when editing or resetting
  useEffect(() => {
    if (form && open) {
      setName(form.name || "");
      setDescription(form.description || "");
      setFields(
        form.fields && form.fields.length > 0 ? form.fields : defaultFormFields,
      );
      setSelectedListId(form.listId || null);
      setSelectedTagIds(form.tags || []);
      setStatus(form.status || "ACTIVE");
      setDoubleOptIn(Boolean(form.doubleOptIn));
      setSuccessMessage(form.successSettings?.message || "");
      setRedirectUrl(form.successSettings?.redirectUrl || "");
    } else if (!form && open) {
      setName("");
      setDescription("");
      setFields(defaultFormFields);
      setSelectedListId(null);
      setSelectedTagIds([]);
      setStatus("ACTIVE");
      setDoubleOptIn(false);
      setSuccessMessage("");
      setRedirectUrl("");
      setActiveTab("builder");
    }
  }, [form, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Form name is required.");
      return;
    }

    const emailField = fields.find((f) => f.fieldKey === "email");
    if (!emailField || !emailField.enabled) {
      toast.error("Email field must be enabled.");
      return;
    }

    setIsSubmitting(true);

    try {
      const successSettings =
        successMessage.trim() || redirectUrl.trim()
          ? {
              ...(successMessage.trim()
                ? { message: successMessage.trim() }
                : {}),
              ...(redirectUrl.trim()
                ? { redirectUrl: redirectUrl.trim() }
                : {}),
            }
          : undefined;

      if (isEditing && form) {
        const res = await updateForm(form.id, {
          name: name.trim(),
          description: description.trim() || null,
          fields,
          listId: selectedListId,
          tags: selectedTagIds,
          status,
          doubleOptIn,
          ...(successSettings ? { successSettings } : {}),
        });

        if (res.success) {
          toast.success("Form updated successfully.");
          onOpenChange(false);
          onSuccess?.();
        } else {
          toast.error(res.error || "Failed to update form.");
        }
      } else {
        const res = await createForm({
          name: name.trim(),
          description: description.trim() || null,
          fields,
          listId: selectedListId,
          tags: selectedTagIds,
          doubleOptIn,
          ...(successSettings ? { successSettings } : {}),
        });

        if (res.success) {
          toast.success("Form created successfully.");
          onOpenChange(false);
          onSuccess?.();
        } else {
          toast.error(res.error || "Failed to create form.");
        }
      }
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b">
          <DialogTitle className="text-xl">
            {isEditing ? "Edit Web Form" : "Create Web Form"}
          </DialogTitle>
          <DialogDescription className="text-sm">
            Design an embeddable signup form to capture subscribers and automate
            list assignments.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
          {/* Basic Form Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">
                Form Name <span className="text-destructive">*</span>
              </Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Website Newsletter Signup"
                required
                className="h-9 text-base"
              />
            </div>

            {isEditing && (
              <div className="space-y-1.5">
                <Label className="text-sm font-semibold">Status</Label>
                <select
                  value={status}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setStatus(e.target.value as "ACTIVE" | "ARCHIVED")
                  }
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="ACTIVE">Active (Receiving submissions)</option>
                  <option value="ARCHIVED">Archived (Disabled)</option>
                </select>
              </div>
            )}

            <div className="space-y-1.5 md:col-span-2">
              <Label className="text-sm font-semibold">
                Description (Optional)
              </Label>
              <textarea
                value={description}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  setDescription(e.target.value)
                }
                placeholder="Internal notes or description for this form..."
                rows={2}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
              />
            </div>

            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 rounded-lg border bg-muted/20 p-3.5">
              <div className="md:col-span-2 flex items-center justify-between gap-4">
                <div>
                  <Label className="text-sm font-semibold">
                    Require Double Opt-In Confirmation
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Send a confirmation link email before marking subscribers as active.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={doubleOptIn}
                  onChange={(e) => setDoubleOptIn(e.target.checked)}
                  className="h-4 w-4 rounded border-input cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">
                  Confirmation / Success Message
                </Label>
                <Input
                  value={successMessage}
                  onChange={(e) => setSuccessMessage(e.target.value)}
                  placeholder="Thanks! Please check your inbox..."
                  className="h-8 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">
                  Success Redirect URL (Optional)
                </Label>
                <Input
                  type="url"
                  value={redirectUrl}
                  onChange={(e) => setRedirectUrl(e.target.value)}
                  placeholder="https://yoursite.com/thank-you"
                  className="h-8 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Form Tabs: Builder vs. Live Preview */}
          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as "builder" | "preview")}
            className="w-full"
          >
            <TabsList className="grid w-full max-w-xs grid-cols-2">
              <TabsTrigger value="builder" className="gap-1.5 text-sm">
                <Sliders className="h-3.5 w-3.5" />
                <span>Field Builder</span>
              </TabsTrigger>
              <TabsTrigger value="preview" className="gap-1.5 text-sm">
                <Eye className="h-3.5 w-3.5" />
                <span>Live Preview</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="builder" className="mt-4 pt-2">
              <FormBuilder
                fields={fields}
                onFieldsChange={setFields}
                selectedListId={selectedListId}
                onListChange={setSelectedListId}
                selectedTagIds={selectedTagIds}
                onTagsChange={setSelectedTagIds}
                availableLists={availableLists}
                availableTags={availableTags}
              />
            </TabsContent>

            <TabsContent value="preview" className="mt-4 pt-2">
              <FormPreview
                name={name}
                description={description}
                fields={fields}
              />
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="px-6 py-3 border-t bg-muted/20 flex sm:justify-between items-center gap-2">
          <span className="text-sm text-muted-foreground hidden sm:inline">
            {fields.filter((f) => f.enabled).length} fields enabled
          </span>
          <div className="flex items-center gap-2">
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
              type="button"
              size="sm"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="gap-1.5"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isEditing ? "Save Changes" : "Create Form"}</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
