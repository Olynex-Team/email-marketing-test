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
import { Textarea } from "@repo/ui/components/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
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
      setError("List name is required");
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

        toast.success("List updated successfully");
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

        toast.success("List created successfully");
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
          <DialogTitle>{isEditing ? "Edit List" : "Create List"}</DialogTitle>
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
            <Label htmlFor="list-name" className="text-sm font-medium">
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
            <Label htmlFor="list-description" className="text-sm font-medium">
              Description (Optional)
            </Label>
            <Textarea
              id="list-description"
              rows={3}
              placeholder="Describe the purpose of this list..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={loading}
              maxLength={500}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="list-status" className="text-sm font-medium">
              Status
            </Label>
            <Select
              value={status}
              onValueChange={(value) =>
                setStatus(value as "ACTIVE" | "ARCHIVED")
              }
              disabled={loading}
            >
              <SelectTrigger id="list-status">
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
                  : "Create List"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
