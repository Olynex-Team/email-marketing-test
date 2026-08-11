import type { TemplateStatus } from "./types";

/**
 * Shared utility: returns Tailwind class string for a template status badge.
 * Used by templates-table.tsx and [id]/page.tsx.
 */
export const TEMPLATE_STATUS_COLORS: Record<TemplateStatus, string> = {
  ACTIVE:
    "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400",
  DRAFT:
    "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400",
  ARCHIVED: "bg-slate-500/10 text-slate-500 border-slate-500/20",
};
