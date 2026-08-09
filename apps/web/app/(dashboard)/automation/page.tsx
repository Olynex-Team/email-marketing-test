import Link from 'next/link';
import { getWorkflows } from '@/lib/actions/automation';
import {
  Workflow,
  Plus,
  Play,
  Pause,
  Copy,
  Trash2,
  Edit3,
  CheckCircle2,
  Users,
  Activity,
  AlertCircle,
  Clock,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { WorkflowsClient } from './workflows-client';

export const metadata = {
  title: 'Marketing Automation | Campaigns & Workflows',
  description:
    'Design visual event-driven workflows, nurture leads, and automate customer journeys.',
};

export default async function AutomationPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; status?: string }>;
}) {
  const resolvedParams = await searchParams;
  const page = Number(resolvedParams.page) || 1;
  const search = resolvedParams.search || '';
  const status = resolvedParams.status as any;

  const result = await getWorkflows({ page, limit: 12, search, status });
  const workflowsData =
    result.success && result.data
      ? result.data
      : { items: [], total: 0, page: 1, limit: 12, totalPages: 1 };

  return (
    <div className="space-y-8 p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-primary/10 text-primary">
              <Workflow className="w-6 h-6" />
            </span>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
              Automations & Workflows
            </h1>
          </div>
          <p className="text-base text-muted-foreground mt-1.5">
            Orchestrate visual drip campaigns, tag triggers, and customer
            journey automations.
          </p>
        </div>
      </div>

      <WorkflowsClient
        initialData={workflowsData}
        initialSearch={search}
        initialStatus={status}
      />
    </div>
  );
}
