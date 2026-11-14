import { notFound } from "next/navigation";
import { getWorkflow } from "@/lib/actions/automation";
import { serverFetch } from "@/lib/api/server";
import { getSenderIdentities } from "@/lib/actions/sender-identities";
import { WorkflowBuilder } from "../../../../../components/pages/automation/workflow-builder";

export const metadata = {
  title: "Visual Workflow Builder | Marketing Automation",
};

interface ResourceOption {
  id: string;
  name: string;
  extra?: string;
}

export default async function WorkflowBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [result, tagsRes, listsRes, campaignsRes, templatesRes, sendersRes] =
    await Promise.all([
      getWorkflow(id),
      serverFetch<{ data?: Array<{ id: string; name: string }> }>(
        "/tags?limit=100",
        { cache: "no-store" },
      ).catch(() => ({ data: [] })),
      serverFetch<{ data?: Array<{ id: string; name: string }> }>(
        "/lists?limit=100",
        { cache: "no-store" },
      ).catch(() => ({ data: [] })),
      serverFetch<{ data?: Array<{ id: string; name: string; status?: string }> }>(
        "/campaigns?limit=100",
        { cache: "no-store" },
      ).catch(() => ({ data: [] })),
      serverFetch<{
        data?: Array<{ id: string; name: string; subject?: string }>;
      }>("/templates?limit=100", { cache: "no-store" }).catch(() => ({
        data: [],
      })),
      getSenderIdentities({ limit: 100 }).catch(() => ({
        success: false as const,
        data: undefined,
      })),
    ]);

  if (!result.success || !result.data) {
    notFound();
  }

  const tags: ResourceOption[] = (tagsRes.data || []).map((t) => ({
    id: t.id,
    name: t.name,
  }));
  const lists: ResourceOption[] = (listsRes.data || []).map((l) => ({
    id: l.id,
    name: l.name,
  }));
  const campaigns: ResourceOption[] = (campaignsRes.data || []).map((c) => ({
    id: c.id,
    name: c.name,
    extra: c.status,
  }));
  const templates: ResourceOption[] = (templatesRes.data || []).map((tpl) => ({
    id: tpl.id,
    name: tpl.name,
    extra: tpl.subject,
  }));
  const senderIdentities: ResourceOption[] =
    sendersRes.success && sendersRes.data?.items
      ? sendersRes.data.items.map((s) => ({
          id: s.id,
          name: `${s.name} <${s.email}>`,
          extra: s.status,
        }))
      : [];

  return (
    <WorkflowBuilder
      workflow={result.data}
      tags={tags}
      lists={lists}
      campaigns={campaigns}
      templates={templates}
      senderIdentities={senderIdentities}
    />
  );
}
