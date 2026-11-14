"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createContactSchema, type CreateContactInput } from "@repo/validation";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Plus, Trash2 } from "lucide-react";
import { createContact, updateContact } from "../../../../lib/actions/contacts";
import { getFormOptions } from "../../../../lib/actions/forms";
import type { ContactT } from "../../../../types/contacts";
import { z } from "zod";

type ContactFormData = z.input<typeof createContactSchema>;

interface CustomFieldPair {
  key: string;
  value: string;
}

export function ContactForm({ initialData }: { initialData?: ContactT }) {
  const router = useRouter();
  const [availableLists, setAvailableLists] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [availableTags, setAvailableTags] = useState<
    Array<{ id: string; name: string; color?: string }>
  >([]);

  const [selectedListIds, setSelectedListIds] = useState<string[]>(() =>
    (initialData?.lists || [])
      .map((l) => l.list?.id || l.listId || "")
      .filter(Boolean),
  );
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(() =>
    (initialData?.tags || [])
      .map((t) => t.tag?.id || t.tagId || "")
      .filter(Boolean),
  );
  const [customFieldPairs, setCustomFieldPairs] = useState<CustomFieldPair[]>(
    () =>
      Object.entries(initialData?.customFields || {}).map(([key, val]) => ({
        key,
        value: val == null ? "" : String(val),
      })),
  );
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    getFormOptions().then((res) => {
      if (res.success && res.data) {
        setAvailableLists(res.data.lists || []);
        setAvailableTags(res.data.tags || []);
      }
    });
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(createContactSchema),
    defaultValues: {
      firstName: initialData?.firstName || "",
      lastName: initialData?.lastName || "",
      email: initialData?.email || "",
      phone: initialData?.phone || "",
      company: initialData?.company || "",
      status:
        (initialData?.status as ContactFormData["status"]) || "SUBSCRIBED",
    },
  });

  const toggleId = (
    id: string,
    selected: string[],
    setSelected: React.Dispatch<React.SetStateAction<string[]>>,
  ) => {
    setSelected(
      selected.includes(id)
        ? selected.filter((item) => item !== id)
        : [...selected, id],
    );
  };

  const buildCustomFieldsObject = (): Record<string, string> | undefined => {
    const record: Record<string, string> = {};
    for (const pair of customFieldPairs) {
      const k = pair.key.trim();
      if (k) record[k] = pair.value;
    }
    return Object.keys(record).length > 0 ? record : undefined;
  };

  const onSubmit = async (data: ContactFormData) => {
    setSubmitError(null);
    const customFields = buildCustomFieldsObject();
    const payload = {
      ...data,
      listIds: selectedListIds,
      tagIds: selectedTagIds,
      ...(customFields ? { customFields } : {}),
    };

    try {
      if (initialData?.id) {
        const res = await updateContact(initialData.id, payload);
        if (res.success) {
          router.push(`/audience/contacts/${initialData.id}`);
          router.refresh();
        } else {
          setSubmitError(res.error || "Failed to update contact");
        }
      } else {
        const res = await createContact(payload as CreateContactInput);
        if (res.success) {
          router.push("/audience/contacts");
          router.refresh();
        } else {
          setSubmitError(res.error || "Failed to create contact");
        }
      }
    } catch {
      setSubmitError("An unexpected error occurred");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
      {submitError && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          {submitError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="firstName">First Name</Label>
          <Input id="firstName" placeholder="John" {...register("firstName")} />
          {errors.firstName && (
            <p className="text-base text-destructive">
              {errors.firstName.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">Last Name</Label>
          <Input id="lastName" placeholder="Doe" {...register("lastName")} />
          {errors.lastName && (
            <p className="text-base text-destructive">
              {errors.lastName.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">
          Email Address <span className="text-destructive">*</span>
        </Label>
        <Input
          id="email"
          type="email"
          placeholder="john.doe@example.com"
          {...register("email")}
        />
        {errors.email && (
          <p className="text-base text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="+1 (555) 000-0000"
            {...register("phone")}
          />
          {errors.phone && (
            <p className="text-base text-destructive">{errors.phone.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="company">Company</Label>
          <Input
            id="company"
            placeholder="Acme Inc."
            {...register("company")}
          />
          {errors.company && (
            <p className="text-base text-destructive">
              {errors.company.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <select
          id="status"
          {...register("status")}
          className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="SUBSCRIBED">Subscribed</option>
          <option value="UNSUBSCRIBED">Unsubscribed</option>
          <option value="BOUNCED">Bounced</option>
          <option value="COMPLAINED">Complained</option>
          <option value="PENDING">Pending</option>
        </select>
        {errors.status && (
          <p className="text-base text-destructive">{errors.status.message}</p>
        )}
      </div>

      {(availableLists.length > 0 || availableTags.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
          <div className="space-y-2">
            <Label>Lists</Label>
            <div className="max-h-36 overflow-y-auto rounded-md border p-2.5 space-y-1.5 bg-muted/20">
              {availableLists.length === 0 ? (
                <p className="text-xs text-muted-foreground">No lists found.</p>
              ) : (
                availableLists.map((list) => (
                  <label
                    key={list.id}
                    className="flex items-center gap-2 text-sm cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedListIds.includes(list.id)}
                      onChange={() =>
                        toggleId(list.id, selectedListIds, setSelectedListIds)
                      }
                      className="rounded border-input"
                    />
                    <span>{list.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="max-h-36 overflow-y-auto rounded-md border p-2.5 space-y-1.5 bg-muted/20">
              {availableTags.length === 0 ? (
                <p className="text-xs text-muted-foreground">No tags found.</p>
              ) : (
                availableTags.map((tag) => (
                  <label
                    key={tag.id}
                    className="flex items-center gap-2 text-sm cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedTagIds.includes(tag.id)}
                      onChange={() =>
                        toggleId(tag.id, selectedTagIds, setSelectedTagIds)
                      }
                      className="rounded border-input"
                    />
                    <span>{tag.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3 pt-2 border-t">
        <div className="flex items-center justify-between">
          <div>
            <Label>Custom Fields</Label>
            <p className="text-xs text-muted-foreground">
              Store personalization attributes such as plan, role, or city (usable via Liquid in templates).
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setCustomFieldPairs([...customFieldPairs, { key: "", value: "" }])
            }
          >
            <Plus className="mr-1 h-3.5 w-3.5" />
            Add Field
          </Button>
        </div>

        {customFieldPairs.map((pair, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <Input
              placeholder="Field key (e.g. plan)"
              value={pair.key}
              onChange={(e) => {
                const next = [...customFieldPairs];
                next[idx] = { ...pair, key: e.target.value };
                setCustomFieldPairs(next);
              }}
              className="flex-1 font-mono text-sm"
            />
            <Input
              placeholder="Value"
              value={pair.value}
              onChange={(e) => {
                const next = [...customFieldPairs];
                next[idx] = { ...pair, value: e.target.value };
                setCustomFieldPairs(next);
              }}
              className="flex-1 text-sm"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() =>
                setCustomFieldPairs(
                  customFieldPairs.filter((_, i) => i !== idx),
                )
              }
            >
              <Trash2 className="h-4 w-4 text-muted-foreground" />
            </Button>
          </div>
        ))}
      </div>

      <div className="flex gap-4">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? "Saving..."
            : initialData?.id
              ? "Update Contact"
              : "Create Contact"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
