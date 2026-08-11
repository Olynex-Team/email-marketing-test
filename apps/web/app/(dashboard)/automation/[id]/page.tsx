import { notFound } from 'next/navigation';
import {
  getWorkflow,
  getWorkflowStats,
  getWorkflowExecutions,
} from '@/lib/actions/automation';
import { WorkflowDetailClient } from '../../../../components/pages/automation/workflow-detail-client';

export const metadata = {
  title: 'Workflow Overview & Executions | Marketing Automation',
};

export default async function WorkflowDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; search?: string; status?: string }>;
}) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const page = Number(resolvedSearchParams.page) || 1;
  const search = resolvedSearchParams.search || '';
  const status = resolvedSearchParams.status as any;

  const [workflowRes, statsRes, executionsRes] = await Promise.all([
    getWorkflow(id),
    getWorkflowStats(id),
    getWorkflowExecutions(id, { page, limit: 10, search, status }),
  ]);

  if (!workflowRes.success || !workflowRes.data) {
    notFound();
  }

  const workflow = workflowRes.data;
  const stats = statsRes.success && statsRes.data ? statsRes.data : null;
  const executions =
    executionsRes.success && executionsRes.data
      ? executionsRes.data
      : { items: [], total: 0, page: 1, limit: 10, totalPages: 1 };

  return (
    <WorkflowDetailClient
      workflow={workflow}
      stats={stats}
      executions={executions}
      initialSearch={search}
      initialStatus={status}
    />
  );
}
