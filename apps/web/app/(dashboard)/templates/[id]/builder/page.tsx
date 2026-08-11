import React from "react";
import { notFound } from "next/navigation";
import { serverFetch } from "../../../../../lib/api/server";
import { EmailBuilder } from "./components/email-builder";
import type { Template } from "../../types";
import type { BuilderContent } from "@repo/validation";

interface TemplateBuilderApiResponse extends Template {
  builderContent?: BuilderContent | null;
}

export default async function EmailBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let templateData: TemplateBuilderApiResponse | null = null;

  try {
    templateData = await serverFetch<TemplateBuilderApiResponse>(
      `/templates/${id}/builder`,
      {
        cache: "no-store",
      },
    );
  } catch {
    notFound();
  }

  if (!templateData) notFound();

  return (
    <div className="w-full flex flex-col">
      <EmailBuilder
        template={templateData}
        initialBuilderContent={templateData.builderContent}
      />
    </div>
  );
}
