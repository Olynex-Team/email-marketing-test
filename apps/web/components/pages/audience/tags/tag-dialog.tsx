"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@repo/ui/components/dialog";
import { toast } from "@repo/ui/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { Check } from "lucide-react";
import { createTag, updateTag } from "../../../../lib/actions/tags";
import type { TagT } from "../../../../types/tags";

/** Compute whether a 3- or 6-digit hex color is perceptually light for icon contrast. */
function isLightHexColor(hex: string): boolean {
  const normalized = hex.replace("#", "");
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((c) => c + c)
          .join("")
      : normalized;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  if ([r, g, b].some(Number.isNaN)) return false;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55;
}

interface TagDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tag?: TagT | null;
}

const PRESET_COLORS = [
  { name: "Blue", hex: "#3B82F6" },
  { name: "Emerald", hex: "#10B981" },
  { name: "Amber", hex: "#F59E0B" },
  { name: "Red", hex: "#EF4444" },
  { name: "Purple", hex: "#8B5CF6" },
  { name: "Pink", hex: "#EC4899" },
  { name: "Cyan", hex: "#06B6D4" },
  { name: "Indigo", hex: "#6366F1" },
  { name: "Orange", hex: "#F97316" },
  { name: "Slate", hex: "#64748B" },
];

export function TagDialog({ isOpen, onClose, onSuccess, tag }: TagDialogProps) {
  const isEditing = !!tag;
  const [name, setName] = useState("");
  const [color, setColor] = useState("#3B82F6");
  const [status, setStatus] = useState<"ACTIVE" | "ARCHIVED">("ACTIVE");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (tag) {
      setName(tag.name || "");
      setColor(tag.color || "#3B82F6");
      setStatus(tag.status || "ACTIVE");
    } else {
      setName("");
      setColor("#3B82F6");
      setStatus("ACTIVE");
    }
    setError(null);
  }, [tag, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Tag name is required");
      return;
    }

    const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    if (!hexRegex.test(color)) {
      setError("Please provide a valid hex color code (e.g. #3B82F6)");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      if (isEditing && tag) {
        const res = await updateTag(tag.id, {
          name: name.trim(),
          color: color.toUpperCase(),
          status,
        });

        if (!res.success) {
          setError(res.error || "Failed to update tag");
          toast.error(res.error || "Failed to update tag");
          return;
        }

        toast.success("Tag updated successfully");
      } else {
        const res = await createTag({
          name: name.trim(),
          color: color.toUpperCase(),
          status,
        });

        if (!res.success) {
          setError(res.error || "Failed to create tag");
          toast.error(res.error || "Failed to create tag");
          return;
        }

        toast.success("Tag created successfully");
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : "An unexpected error occurred";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Tag" : "Create Tag"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update tag label, color code, and visibility."
              : "Create a new tag label to categorize contacts."}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-lg border border-destructive/20 bg-destructive-subtle p-3 text-sm text-destructive-text">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Tag Name */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="tag-name" className="text-sm font-medium">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="tag-name"
              placeholder="e.g. VIP Customer, Webinar Lead"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              maxLength={100}
              required
            />
          </div>

          {/* Color Picker & Preset Swatches */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="tag-color" className="text-sm font-medium">
              Tag Color
            </Label>

            {/* Color Swatches */}
            <div className="flex flex-wrap gap-2 pt-1 pb-2">
              {PRESET_COLORS.map((preset) => {
                const isSelected =
                  color.toLowerCase() === preset.hex.toLowerCase();
                const lightSwatch = isLightHexColor(preset.hex);
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    title={preset.name}
                    aria-label={`Select ${preset.name} color`}
                    onClick={() => setColor(preset.hex)}
                    className={`h-7 w-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${
                      isSelected
                        ? "ring-2 ring-foreground ring-offset-2 scale-110"
                        : ""
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  >
                    {isSelected && (
                      <Check
                        className={`h-3.5 w-3.5 stroke-[3] ${
                          lightSwatch ? "text-slate-950" : "text-white"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <div
                className="h-9 w-9 rounded-md border shrink-0 shadow-xs"
                style={{ backgroundColor: color }}
              />
              <Input
                id="tag-color"
                placeholder="#3B82F6"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                disabled={loading}
                maxLength={7}
                className="font-mono uppercase"
              />
            </div>
          </div>

          {/* Status */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="tag-status" className="text-sm font-medium">
              Status
            </Label>
            <Select
              value={status}
              onValueChange={(value) =>
                setStatus(value as "ACTIVE" | "ARCHIVED")
              }
              disabled={loading}
            >
              <SelectTrigger id="tag-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading
                ? isEditing
                  ? "Saving..."
                  : "Creating..."
                : isEditing
                  ? "Save Changes"
                  : "Create Tag"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
