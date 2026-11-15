import type { BuilderContent } from "@repo/validation";

export type TemplateType = "HTML" | "BUILDER";
export type TemplateStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export interface Template {
  id: string;
  accountId: string;
  name: string;
  subject: string;
  previewText: string | null;
  content: string;
  textContent?: string | null;
  builderContent?: BuilderContent | null;
  type: TemplateType;
  status: TemplateStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface TemplateSummary {
  id: string;
  name: string;
  subject: string;
  previewText: string | null;
  content?: string | null;
  type: TemplateType;
  status: TemplateStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TemplatesResponse {
  data: TemplateSummary[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
