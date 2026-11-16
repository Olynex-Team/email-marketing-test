import { getWorkflows } from "@/lib/actions/automation";
import { WorkflowsClient } from "../../../components/pages/automation/workflows-client";
import { PageHeader } from "../../../components/ui/PageHeader";

export const metadata = {
  title: "Marketing Automation | Olynex",
  description:
    "Design visual event-driven workflows, nurture leads, and automate customer journeys.",
};

export default async function AutomationPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; status?: string }>;
}) {
  const resolvedParams = await searchParams;
  const page = Number(resolvedParams.page) || 1;
  const search = resolvedParams.search || "";
  const status = resolvedParams.status as any;

  const result = await getWorkflows({ page, limit: 12, search, status });
  const workflowsData =
    result.success && result.data
      ? result.data
      : { items: [], total: 0, page: 1, limit: 12, totalPages: 1 };

  return (
    <div className="flex flex-col gap-6 w-full pb-10">
      <PageHeader
        title="Automations & Workflows"
        description="Orchestrate visual drip campaigns, tag triggers, and customer journey automations."
      />

      <WorkflowsClient
        initialData={workflowsData}
        initialSearch={search}
        initialStatus={status}
      />
    </div>
  );
}
