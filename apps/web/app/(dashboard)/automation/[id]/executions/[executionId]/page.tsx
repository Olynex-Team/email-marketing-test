import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getWorkflowExecutionDetail } from '@/lib/actions/automation';
import {
  Workflow,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Clock,
  Activity,
  Layers,
  Code,
  Calendar,
  User,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';

import type { WorkflowExecutionStepItem } from '@repo/validation';

export const metadata = {
  title: 'Execution Audit & Step Timeline | Marketing Automation',
};

export default async function ExecutionDetailPage({
  params,
}: {
  params: Promise<{ id: string; executionId: string }>;
}) {
  const { id, executionId } = await params;
  const result = await getWorkflowExecutionDetail(id, executionId);

  if (!result.success || !result.data) {
    notFound();
  }

  const { execution, steps } = result.data;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Completed
          </span>
        );
      case 'RUNNING':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20">
            <Activity className="w-3.5 h-3.5 animate-spin" />
            Running
          </span>
        );
      case 'WAITING':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold bg-purple-500/10 text-purple-500 border border-purple-500/20">
            <Clock className="w-3.5 h-3.5" />
            Waiting (Delay Step)
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold bg-destructive/10 text-destructive border border-destructive/20">
            <AlertCircle className="w-3.5 h-3.5" />
            Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-muted text-muted-foreground">
            {status}
          </span>
        );
    }
  };

  const getStepStatusBadge = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-500">
            SUCCESS
          </span>
        );
      case 'FAILED':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-destructive/10 text-destructive">
            FAILED
          </span>
        );
      case 'RUNNING':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/10 text-blue-500">
            RUNNING
          </span>
        );
      case 'SKIPPED':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-muted text-muted-foreground">
            SKIPPED
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-muted text-muted-foreground">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 p-6 lg:p-8 max-w-5xl mx-auto">
      {/* Navigation Header */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link
          href="/automation"
          className="hover:text-foreground transition-colors"
        >
          Automations
        </Link>
        <span>/</span>
        <Link
          href={`/automation/${id}`}
          className="hover:text-foreground transition-colors"
        >
          {execution.workflowName}
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium font-mono">
          Execution #{execution.id.slice(-8)}
        </span>
      </div>

      {/* Overview Banner */}
      <div className="p-6 rounded-2xl bg-card border border-border/60 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-xl lg:text-2xl font-bold text-foreground">
                Execution Audit & Step Trail
              </h1>
              {getStatusBadge(execution.status)}
            </div>
            <p className="text-sm text-muted-foreground">
              Deterministic step evaluation and audit log for contact{' '}
              {execution.contactEmail}.
            </p>
          </div>

          <Link
            href={`/automation/${id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-foreground bg-muted/60 hover:bg-muted rounded-xl transition-all self-start sm:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Workflow
          </Link>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-3 border-t border-border/40 text-sm">
          <div className="space-y-0.5">
            <span className="text-muted-foreground">Contact</span>
            <div className="font-semibold text-foreground truncate">
              {execution.contactEmail}
            </div>
            {execution.contactName && (
              <div className="text-[11px] text-muted-foreground">
                {execution.contactName}
              </div>
            )}
          </div>

          <div className="space-y-0.5">
            <span className="text-muted-foreground">Workflow Version</span>
            <div className="font-semibold text-foreground font-mono">
              v{execution.workflowVersion}
            </div>
          </div>

          <div className="space-y-0.5">
            <span className="text-muted-foreground">Enrolled / Started</span>
            <div className="font-semibold text-foreground">
              {execution.startedAt
                ? new Date(execution.startedAt).toLocaleString()
                : 'Pending'}
            </div>
          </div>

          <div className="space-y-0.5">
            <span className="text-muted-foreground">Finished At</span>
            <div className="font-semibold text-foreground">
              {execution.completedAt
                ? new Date(execution.completedAt).toLocaleString()
                : '—'}
            </div>
          </div>
        </div>

        {execution.error && (
          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Execution Error</div>
              <div className="mt-0.5 font-mono text-[11px]">
                {execution.error}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Step Execution Timeline */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-foreground">
          Step Audit History ({steps.length} Steps)
        </h2>

        {steps.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-border rounded-xl bg-card">
            <Clock className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm font-semibold text-foreground">
              No steps recorded yet
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              The worker job has been enqueued and will begin executing shortly.
            </p>
          </div>
        ) : (
          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-border/80">
            {steps.map((step: WorkflowExecutionStepItem, idx: number) => {
              const isSuccess = step.status === 'SUCCESS';
              const isFailed = step.status === 'FAILED';

              return (
                <div key={step.id} className="relative space-y-2 group">
                  {/* Timeline bullet dot */}
                  <div
                    className={`absolute -left-6 top-1 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-card ${
                      isSuccess
                        ? 'border-emerald-500 text-emerald-500'
                        : isFailed
                          ? 'border-destructive text-destructive'
                          : 'border-blue-500 text-blue-500'
                    }`}
                  >
                    <span className="text-[10px] font-bold">{idx + 1}</span>
                  </div>

                  {/* Step Card */}
                  <div className="p-4 rounded-2xl bg-card border border-border/60 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-foreground">
                          {step.nodeType}
                        </span>
                        <span className="text-[11px] font-mono text-muted-foreground">
                          ({step.subType})
                        </span>
                        {getStepStatusBadge(step.status)}
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {new Date(step.startedAt).toLocaleTimeString()}
                      </span>
                    </div>

                    {/* Step Structured Output */}
                    {step.output && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                          <Code className="w-3 h-3" /> Structured Step Output
                        </div>
                        <pre className="p-2.5 rounded-xl bg-muted/40 text-[11px] font-mono text-foreground overflow-x-auto border border-border/40">
                          {JSON.stringify(step.output, null, 2)}
                        </pre>
                      </div>
                    )}

                    {/* Step Input */}
                    {step.input && Object.keys(step.input).length > 0 && (
                      <details className="text-[11px] text-muted-foreground">
                        <summary className="cursor-pointer font-medium hover:text-foreground">
                          Inspect Node Input Payload
                        </summary>
                        <pre className="mt-1.5 p-2.5 rounded-xl bg-muted/30 text-[10px] font-mono overflow-x-auto border border-border/30">
                          {JSON.stringify(step.input, null, 2)}
                        </pre>
                      </details>
                    )}

                    {/* Error message if step failed */}
                    {step.error && (
                      <div className="p-2.5 rounded-xl bg-destructive/10 text-destructive text-[11px] font-mono border border-destructive/20">
                        {step.error}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
