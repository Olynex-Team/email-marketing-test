"use client";

import React from "react";
import { useRouter } from "next/navigation";
import type { BuilderContent } from "@repo/validation";
import { FigmaEmailStudio } from "../../../../../../components/email-builder";
import {
  sendTemplateTestEmail,
  updateTemplate,
  updateTemplateBuilder,
} from "../../../../../../lib/actions/templates";
import type { Template } from "../../../types";
import { TEMPLATE_STATUS_COLORS } from "../../../utils";

interface EmailBuilderProps {
  template: Template;
  initialBuilderContent?: BuilderContent | null;
}

export function EmailBuilder({
  template,
  initialBuilderContent,
}: EmailBuilderProps) {
  const router = useRouter();
  const isArchived = template.status === "ARCHIVED";

  return (
    <FigmaEmailStudio
      title={template.name}
      backHref={`/templates/${template.id}`}
      backLabel="Template"
      statusBadge={{
        label: template.status,
        className: TEMPLATE_STATUS_COLORS[template.status] || "",
      }}
      disabled={isArchived}
      disabledReason="Archived templates are read-only. Restore to Active or Draft status to edit."
      initialBuilderContent={initialBuilderContent ?? template.builderContent}
      initialSubject={template.subject}
      initialPreviewText={template.previewText}
      showEnvelopeFields={true}
      onSave={async ({
        builderContent,
        subject,
        previewText,
        htmlContent,
        textContent,
      }) => {
        if (template.type !== "BUILDER") {
          const convertRes = await updateTemplateBuilder(
            template.id,
            builderContent,
          );
          if (!convertRes.success) {
            return { success: false, error: convertRes.error };
          }
        }

        const res = await updateTemplate(template.id, {
          subject,
          previewText,
          builderContent,
          content: htmlContent,
          textContent,
        });

        if (res.success) {
          router.refresh();
          return { success: true };
        }
        return { success: false, error: res.error };
      }}
      onSendTest={async ({ email, subject, previewText, htmlContent }) => {
        const res = await sendTemplateTestEmail(template.id, {
          email,
          subject,
          previewText,
          htmlContent,
        });
        if (res.success && res.data) {
          return {
            success: true,
            message: `Test email sent to ${res.data.recipient} from ${res.data.sender}.`,
          };
        }
        return { success: false, error: res.error };
      }}
    />
  );
}
