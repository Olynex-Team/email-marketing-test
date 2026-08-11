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
import { createList, updateList } from "../../../../lib/actions/lists";
import type { ListT } from "../../../../types/lists";

interface ListDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  list?: ListT | null;
}

export function ListDialog({
  isOpen,
  onClose,
  onSuccess,
  list,
}: ListDialogProps) {
  const isEditing = !!list;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "ARCHIVED">("ACTIVE");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (list) {
      setName(list.name || "");
      setDescription(list.description || "");
      setStatus(list.status || "ACTIVE");
    } else {
      setName("");
      setDescription("");
      setStatus("ACTIVE");
    }
    setError(null);
  }, [list, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("ListT name is required");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      if (isEditing && list) {
        const res = await updateList(list.id, {
          name: name.trim(),
          description: description.trim() || null,
          status,
        });

        if (!res.success) {
          setError(res.error || "Failed to update list");
          toast.error(res.error || "Failed to update list");
          return;
        }

        toast.success("ListT updated successfully");
      } else {
        const res = await createList({
          name: name.trim(),
          description: description.trim() || undefined,
          status,
        });

        if (!res.success) {
          setError(res.error || "Failed to create list");
          toast.error(res.error || "Failed to create list");
          return;
        }

        toast.success("ListT created successfully");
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
          <DialogTitle>{isEditing ? "Edit ListT" : "Create ListT"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update list details and subscriber preferences."
              : "Create a new mailing list to organize your contacts."}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-md bg-destructive/15 p-3 text-base text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="list-name" className="text-base font-medium">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="list-name"
              placeholder="e.g. Newsletter Subscribers"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              maxLength={100}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="list-description" className="text-base font-medium">
              Description (Optional)
            </Label>
            <textarea
              id="list-description"
              rows={3}
              placeholder="Describe the purpose of this list..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={loading}
              maxLength={500}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="list-status" className="text-base font-medium">
              Status
            </Label>
            <select
              id="list-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "ACTIVE" | "ARCHIVED")
              }
              disabled={loading}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="ACTIVE">Active</option>
              <option value="ARCHIVED">Archived</option>
            </select>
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
                  : "Create ListT"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
