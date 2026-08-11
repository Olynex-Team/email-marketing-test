"use client";

import React from "react";
import {
  ArrowUp,
  ArrowDown,
  Check,
  Tag,
  ListFilter,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import { Badge } from "@repo/ui/components/badge";
import type { FormField, ListObject, TagObject } from "../types";

interface FormBuilderProps {
  fields: FormField[];
  onFieldsChange: (fields: FormField[]) => void;
  selectedListId: string | null;
  onListChange: (listId: string | null) => void;
  selectedTagIds: string[];
  onTagsChange: (tagIds: string[]) => void;
  availableLists: ListObject[];
  availableTags: TagObject[];
}

export function FormBuilder({
  fields,
  onFieldsChange,
  selectedListId,
  onListChange,
  selectedTagIds,
  onTagsChange,
  availableLists,
  availableTags,
}: FormBuilderProps) {
  // Sort fields by order
  const sortedFields = [...fields].sort((a, b) => a.order - b.order);

  const handleToggleEnabled = (id: string) => {
    // Email cannot be disabled
    const field = fields.find((f) => f.id === id);
    if (field?.fieldKey === "email") return;

    onFieldsChange(
      fields.map((f) => (f.id === id ? { ...f, enabled: !f.enabled } : f)),
    );
  };

  const handleToggleRequired = (id: string) => {
    // Email is always required
    const field = fields.find((f) => f.id === id);
    if (field?.fieldKey === "email") return;

    onFieldsChange(
      fields.map((f) => (f.id === id ? { ...f, required: !f.required } : f)),
    );
  };

  const handleUpdateLabel = (id: string, label: string) => {
    onFieldsChange(fields.map((f) => (f.id === id ? { ...f, label } : f)));
  };

  const handleUpdatePlaceholder = (id: string, placeholder: string) => {
    onFieldsChange(
      fields.map((f) => (f.id === id ? { ...f, placeholder } : f)),
    );
  };

  const handleMove = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sortedFields.length) return;

    const newSorted = [...sortedFields];
    const temp = newSorted[index];
    const target = newSorted[targetIndex];
    if (!temp || !target) return;

    newSorted[index] = target;
    newSorted[targetIndex] = temp;

    const updated = newSorted.map((field, i) => ({
      ...field,
      order: i,
    }));

    onFieldsChange(updated);
  };

  const toggleTag = (tagId: string) => {
    if (selectedTagIds.includes(tagId)) {
      onTagsChange(selectedTagIds.filter((id) => id !== tagId));
    } else {
      onTagsChange([...selectedTagIds, tagId]);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Field Configuration List */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between pb-1 border-b">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold">Form Fields</h3>
          </div>
          <span className="text-sm text-muted-foreground">
            Configure visible input fields and labels
          </span>
        </div>

        <div className="space-y-3">
          {sortedFields.map((field, index) => {
            const isEmail = field.fieldKey === "email";

            return (
              <div
                key={field.id}
                className={`flex flex-col gap-3 p-3.5 rounded-lg border transition-all ${
                  field.enabled
                    ? "bg-card border-border shadow-xs"
                    : "bg-muted/30 border-dashed border-muted-foreground/30 opacity-70"
                }`}
              >
                {/* Field Header Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={field.enabled}
                        disabled={isEmail}
                        onChange={() => handleToggleEnabled(field.id)}
                        className="rounded border-muted-foreground/30 text-primary focus:ring-primary h-4 w-4"
                      />
                      <span className="text-base font-medium">
                        {field.label || field.fieldKey}
                      </span>
                    </label>

                    {isEmail ? (
                      <Badge
                        variant="secondary"
                        className="text-[10px] px-1.5 py-0"
                      >
                        Always Required
                      </Badge>
                    ) : (
                      field.enabled && (
                        <label className="flex items-center gap-1 text-sm text-muted-foreground cursor-pointer select-none ml-2">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={() => handleToggleRequired(field.id)}
                            className="rounded border-muted-foreground/30 text-primary focus:ring-primary h-3.5 w-3.5"
                          />
                          <span>Required</span>
                        </label>
                      )
                    )}
                  </div>

                  {/* Ordering Controls */}
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      disabled={index === 0}
                      onClick={() => handleMove(index, "up")}
                      title="Move Up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      disabled={index === sortedFields.length - 1}
                      onClick={() => handleMove(index, "down")}
                      title="Move Down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Field Details Inputs (Label & Placeholder) */}
                {field.enabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <Label className="text-sm text-muted-foreground">
                        Label
                      </Label>
                      <Input
                        value={field.label}
                        onChange={(e) =>
                          handleUpdateLabel(field.id, e.target.value)
                        }
                        placeholder="Field label"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-sm text-muted-foreground">
                        Placeholder
                      </Label>
                      <Input
                        value={field.placeholder || ""}
                        onChange={(e) =>
                          handleUpdatePlaceholder(field.id, e.target.value)
                        }
                        placeholder="Placeholder text"
                        className="h-8 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Target Audience & Auto-Tagging Configuration */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t">
        {/* Target List */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <ListFilter className="h-4 w-4 text-primary" />
            <Label className="text-base font-semibold">Assign to List</Label>
          </div>
          <p className="text-sm text-muted-foreground">
            Subscribers will automatically be added to this list.
          </p>

          <select
            value={selectedListId || ""}
            onChange={(e) => onListChange(e.target.value || null)}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">No list assigned (audience only)</option>
            {availableLists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.name}
              </option>
            ))}
          </select>
        </div>

        {/* Auto Tags */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-primary" />
            <Label className="text-base font-semibold">Auto-Assign Tags</Label>
          </div>
          <p className="text-sm text-muted-foreground">
            Apply tags to subscribers upon form submission.
          </p>

          {availableTags.length === 0 ? (
            <div className="p-3 bg-muted/40 rounded-lg text-sm text-muted-foreground italic border border-dashed">
              No active tags available. Create tags in Audience &gt; Tags.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 p-2 bg-muted/20 border rounded-lg max-h-[120px] overflow-y-auto">
              {availableTags.map((tag) => {
                const isSelected = selectedTagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium transition-all border ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background hover:bg-muted text-foreground border-border"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: tag.color || "#3b82f6" }}
                    />
                    <span>{tag.name}</span>
                    {isSelected && <Check className="h-3 w-3 ml-0.5" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
