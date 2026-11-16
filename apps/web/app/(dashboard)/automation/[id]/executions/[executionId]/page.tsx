import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkflowExecutionDetail } from "@/lib/actions/automation";
import {
  AlertCircle,
  Clock,
  Code,
} from "lucide-react";
import { Card, CardContent } from "@repo/ui/components/card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";

import type { WorkflowExecutionStepItem } from "@repo/validation";

export const metadata = {
  title: "Execution Audit & Step Timeline | Olynex",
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

  const renderExecutionStatus = (status: string) => {
    if (status === "WAITING") {
      return (
        <StatusBadge
          status="WAITING"
          label="Waiting (Delay Step)"
          variantOverride="warning"
        />
      );
    }
    return <StatusBadge status={status} />;
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl pb-10">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <Link
          href="/automation"
          className="hover:text-foreground transition-colors"
        >
          Automations
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/automation/${id}`}
          className="hover:text-foreground transition-colors truncate max-w-[200px]"
        >
          {execution.workflowName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground font-medium font-mono tabular-nums">
          Execution #{execution.id.slice(-8)}
        </span>
      </nav>

      <PageHeader
        backHref={`/automation/${id}`}
        backLabel="Back to Workflow"
        title="Execution Audit & Step Trail"
        badge={renderExecutionStatus(execution.status)}
        description={
          <>
            Deterministic step evaluation and audit log for contact{" "}
            <span className="font-medium text-foreground">
              {execution.contactEmail}
            </span>
            .
          </>
        }
      />

      {/* Overview Card */}
      <Card>
        <CardContent className="space-y-4">
          {/* Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-[15px]">
            <div className="space-y-0.5">
              <span className="text-sm font-medium text-muted-foreground">
                Contact
              </span>
              <div className="font-semibold text-foreground truncate">
                {execution.contactEmail}
              </div>
              {execution.contactName && (
                <div className="text-sm text-muted-foreground">
                  {execution.contactName}
                </div>
              )}
            </div>

            <div className="space-y-0.5">
              <span className="text-sm font-medium text-muted-foreground">
                Workflow Version
              </span>
              <div className="font-semibold text-foreground font-mono tabular-nums">
                v{execution.workflowVersion}
              </div>
            </div>

            <div className="space-y-0.5">
              <span className="text-sm font-medium text-muted-foreground">
                Enrolled / Started
              </span>
              <div className="font-semibold text-foreground tabular-nums">
                {execution.startedAt
                  ? new Date(execution.startedAt).toLocaleString()
                  : "Pending"}
              </div>
            </div>

            <div className="space-y-0.5">
              <span className="text-sm font-medium text-muted-foreground">
                Finished At
              </span>
              <div className="font-semibold text-foreground tabular-nums">
                {execution.completedAt
                  ? new Date(execution.completedAt).toLocaleString()
                  : "—"}
              </div>
            </div>
          </div>

          {execution.error && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="font-semibold">Execution Error</div>
                <div className="mt-0.5 font-mono text-sm break-words">
                  {execution.error}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step Execution Timeline */}
      <div className="space-y-4">
        <h2 className="font-heading text-base font-semibold text-foreground tabular-nums">
          Step Audit History ({steps.length} Steps)
        </h2>

        {steps.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-border rounded-xl bg-card">
            <Clock className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
            <p className="text-[15px] font-semibold text-foreground">
              No steps recorded yet
            </p>
            <p className="text-sm text-muted-foreground mt-0.5">
              The worker job has been enqueued and will begin executing shortly.
            </p>
          </div>
        ) : (
          <div className="relative pl-7 space-y-5 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-px before:bg-border">
            {steps.map((step: WorkflowExecutionStepItem, idx: number) => {
              const isSuccess = step.status === "SUCCESS";
              const isFailed = step.status === "FAILED";

              return (
                <div key={step.id} className="relative space-y-2 group">
                  {/* Timeline bullet dot */}
                  <div
                    className={`absolute -left-7 top-1.5 w-6 h-6 rounded-full border-2 flex items-center justify-center bg-card ${
                      isSuccess
                        ? "border-success text-success"
                        : isFailed
                          ? "border-destructive text-destructive"
                          : "border-info text-info"
                    }`}
                  >
                    <span className="text-xs font-semibold tabular-nums">
                      {idx + 1}
                    </span>
                  </div>

                  {/* Step Card */}
                  <Card>
                    <CardContent className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-semibold text-foreground">
                            {step.nodeType}
                          </span>
                          <span className="text-sm font-mono text-muted-foreground">
                            ({step.subType})
                          </span>
                          <StatusBadge status={step.status} />
                        </div>
                        <span className="text-sm text-muted-foreground tabular-nums">
                          {new Date(step.startedAt).toLocaleTimeString()}
                        </span>
                      </div>

                      {/* Step Structured Output */}
                      {step.output && (
                        <div className="space-y-1">
                          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <Code className="w-3.5 h-3.5" /> Structured Step Output
                          </div>
                          <pre className="p-3 rounded-lg bg-muted/50 text-sm font-mono text-foreground overflow-x-auto border border-border">
                            {JSON.stringify(step.output, null, 2)}
                          </pre>
                        </div>
                      )}

                      {/* Step Input */}
                      {step.input && Object.keys(step.input).length > 0 && (
                        <details className="text-sm text-muted-foreground">
                          <summary className="cursor-pointer font-medium hover:text-foreground select-none">
                            Inspect Node Input Payload
                          </summary>
                          <pre className="mt-2 p-3 rounded-lg bg-muted/40 text-sm font-mono text-foreground overflow-x-auto border border-border">
                            {JSON.stringify(step.input, null, 2)}
                          </pre>
                        </details>
                      )}

                      {/* Error message if step failed */}
                      {step.error && (
                        <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm font-mono border border-destructive/20 break-words">
                          {step.error}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
