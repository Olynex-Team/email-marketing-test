import type { TemplateStatus } from "./types";

/**
 * Shared utility: returns Tailwind class string for a template status badge.
 * Used by templates-table.tsx and [id]/page.tsx.
 */
export const TEMPLATE_STATUS_COLORS: Record<TemplateStatus, string> = {
  ACTIVE: "bg-success-subtle text-success-text border-success/25",
  DRAFT: "bg-warning-subtle text-warning-text border-warning/25",
  ARCHIVED: "bg-muted text-muted-foreground border-border",
};
