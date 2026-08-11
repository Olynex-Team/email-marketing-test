"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Workflow,
  ArrowLeft,
  Edit3,
  Play,
  Pause,
  UserPlus,
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  Activity,
  Layers,
  Search,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import type {
  WorkflowDetailResponse,
  WorkflowStatsResponse,
  WorkflowExecutionsListResponse,
} from "@repo/validation";
import {
  pauseWorkflow,
  resumeWorkflow,
  enrollContact,
} from "@/lib/actions/automation";

interface WorkflowDetailClientProps {
  workflow: WorkflowDetailResponse;
  stats: WorkflowStatsResponse | null;
  executions: WorkflowExecutionsListResponse;
  initialSearch?: string;
  initialStatus?: string;
}

export function WorkflowDetailClient({
  workflow,
  stats,
  executions,
  initialSearch = "",
  initialStatus = "",
}: WorkflowDetailClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [enrollContactId, setEnrollContactId] = useState("");
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    updateParams({ search: val, status: statusFilter });
  };

  const handleStatusChange = (status: string) => {
    setStatusFilter(status);
    updateParams({ search, status });
  };

  const updateParams = (params: { search?: string; status?: string }) => {
    const searchParams = new URLSearchParams();
    if (params.search) searchParams.append("search", params.search);
    if (params.status) searchParams.append("status", params.status);
    startTransition(() => {
      router.push(`/automation/${workflow.id}?${searchParams.toString()}`);
    });
  };

  const handleTogglePause = async () => {
    if (workflow.status === "ACTIVE") {
      await pauseWorkflow(workflow.id);
    } else {
      await resumeWorkflow(workflow.id);
    }
    router.refresh();
  };

  const handleManualEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollContactId.trim()) return;

    setEnrollError(null);
    setIsSubmitting(true);

    const res = await enrollContact(workflow.id, {
      contactId: enrollContactId.trim(),
    });

    setIsSubmitting(false);

    if (res.success) {
      setIsEnrollModalOpen(false);
      setEnrollContactId("");
      router.refresh();
    } else {
      setEnrollError(res.error || "Failed to enroll contact");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Active
          </span>
        );
      case "PAUSED":
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <Pause className="w-3.5 h-3.5" />
            Paused
          </span>
        );
      case "DRAFT":
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20">
            Draft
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

  const getExecStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/10 text-emerald-500">
            <CheckCircle2 className="w-3 h-3" />
            Completed
          </span>
        );
      case "RUNNING":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-500/10 text-blue-500">
            <Activity className="w-3 h-3 animate-spin" />
            Running
          </span>
        );
      case "WAITING":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-500/10 text-purple-500">
            <Clock className="w-3 h-3" />
            Delayed
          </span>
        );
      case "FAILED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-destructive/10 text-destructive">
            <AlertCircle className="w-3 h-3" />
            Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-muted text-muted-foreground">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Navigation Header */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link
          href="/automation"
          className="hover:text-foreground transition-colors flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Automations
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">{workflow.name}</span>
      </div>

      {/* Main Title & Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
              {workflow.name}
            </h1>
            {getStatusBadge(workflow.status)}
            <span className="text-sm text-muted-foreground font-mono bg-muted/60 px-2 py-0.5 rounded-md">
              v{workflow.currentVersion}
            </span>
          </div>
          <p className="text-base text-muted-foreground">
            {workflow.description || "No description provided."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsEnrollModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-foreground bg-card border border-border/80 hover:bg-muted/80 rounded-xl shadow-sm transition-all"
          >
            <UserPlus className="w-4 h-4 text-primary" />
            <span>Enroll Contact</span>
          </button>

          <button
            onClick={handleTogglePause}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-foreground bg-card border border-border/80 hover:bg-muted/80 rounded-xl shadow-sm transition-all"
          >
            {workflow.status === "ACTIVE" ? (
              <>
                <Pause className="w-4 h-4 text-amber-500" />
                <span>Pause Workflow</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 text-emerald-500" />
                <span>Resume Workflow</span>
              </>
            )}
          </button>

          <Link
            href={`/automation/${workflow.id}/builder`}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-primary-foreground bg-primary hover:bg-primary/90 rounded-xl shadow-sm transition-all"
          >
            <Edit3 className="w-4 h-4" />
            <span>Open Visual Builder</span>
          </Link>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-2xl bg-card border border-border/50 shadow-sm">
          <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Total Enrolled
          </span>
          <div className="mt-2 text-2xl font-bold text-foreground">
            {stats?.totalEnrolled ?? workflow.stats.totalEnrolled}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Contacts in journey
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/50 shadow-sm">
          <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Active / In-Flight
          </span>
          <div className="mt-2 text-2xl font-bold text-blue-500">
            {stats?.activeExecutions ?? workflow.stats.activeExecutions}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Waiting or executing
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/50 shadow-sm">
          <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Completed
          </span>
          <div className="mt-2 text-2xl font-bold text-emerald-500">
            {stats?.completedExecutions ?? workflow.stats.completedExecutions}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Finished all nodes
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/50 shadow-sm">
          <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Failed / Errors
          </span>
          <div className="mt-2 text-2xl font-bold text-destructive">
            {stats?.failedExecutions ?? workflow.stats.failedExecutions}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Aborted steps
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border/50 shadow-sm">
          <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Completion Rate
          </span>
          <div className="mt-2 text-2xl font-bold text-purple-500">
            {stats?.completionRate ?? 0}%
          </div>
          <span className="text-[11px] text-muted-foreground">
            End-to-end throughput
          </span>
        </div>
      </div>

      {/* Node Drop-off / Funnel Visualizer */}
      {stats && stats.nodeDropoffs && stats.nodeDropoffs.length > 0 && (
        <div className="p-6 rounded-2xl bg-card border border-border/60 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Step Progression & Drop-off Funnel
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Analyze subscriber flow and bottlenecks across each configured
                node.
              </p>
            </div>
            <span className="text-sm font-semibold text-muted-foreground">
              {stats.nodeDropoffs.length} Steps in Graph
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {stats.nodeDropoffs.map((node, idx) => {
              const passRate =
                node.enteredCount > 0
                  ? Math.round((node.completedCount / node.enteredCount) * 100)
                  : 0;

              return (
                <div
                  key={node.nodeId}
                  className="p-4 rounded-xl bg-muted/30 border border-border/50 space-y-2 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                      Step {idx + 1}
                    </span>
                    <span className="text-sm font-medium text-muted-foreground">
                      {node.nodeType}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-foreground truncate">
                    {node.nodeName}
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden mt-2">
                    <div
                      className="bg-emerald-500 h-2 rounded-full transition-all"
                      style={{ width: `${passRate}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                    <span>
                      Entered: <strong>{node.enteredCount}</strong>
                    </span>
                    <span>
                      Success:{" "}
                      <strong className="text-emerald-500">
                        {node.completedCount}
                      </strong>
                    </span>
                    {node.failedCount > 0 && (
                      <span>
                        Failed:{" "}
                        <strong className="text-destructive">
                          {node.failedCount}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Executions Table */}
      <div className="p-6 rounded-2xl bg-card border border-border/60 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Execution History & Audit Log
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Real-time log of contacts progressing through this workflow.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="px-3 py-1.5 text-sm bg-muted/50 border border-border/60 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="">All Statuses</option>
              <option value="RUNNING">Running</option>
              <option value="WAITING">Waiting (Delay)</option>
              <option value="COMPLETED">Completed</option>
              <option value="FAILED">Failed</option>
            </select>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search contact email..."
                value={search}
                onChange={handleSearchChange}
                className="pl-8 pr-3 py-1.5 text-sm bg-muted/50 border border-border/60 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        {executions.items.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-border rounded-xl">
            <Users className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm font-medium text-foreground">
              No executions yet
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Contacts will appear here as trigger events fire or when enrolled
              manually.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border/40 text-muted-foreground font-semibold">
                <tr>
                  <th className="pb-3 pl-2">Contact</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Steps Executed</th>
                  <th className="pb-3">Started</th>
                  <th className="pb-3">Completed</th>
                  <th className="pb-3 pr-2 text-right">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20">
                {executions.items.map((exec) => (
                  <tr
                    key={exec.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-3 pl-2">
                      <div className="font-semibold text-foreground">
                        {exec.contactEmail}
                      </div>
                      {exec.contactName && (
                        <div className="text-[11px] text-muted-foreground">
                          {exec.contactName}
                        </div>
                      )}
                    </td>
                    <td className="py-3">{getExecStatusBadge(exec.status)}</td>
                    <td className="py-3 font-mono">{exec.stepsCount} steps</td>
                    <td className="py-3 text-muted-foreground">
                      {exec.startedAt
                        ? new Date(exec.startedAt).toLocaleString()
                        : "Pending"}
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {exec.completedAt
                        ? new Date(exec.completedAt).toLocaleString()
                        : "—"}
                    </td>
                    <td className="py-3 pr-2 text-right">
                      <Link
                        href={`/automation/${workflow.id}/executions/${exec.id}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                      >
                        Inspect Timeline
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Enroll Modal */}
      {isEnrollModalOpen && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">
                Manual Contact Enrollment
              </h3>
              <button
                onClick={() => setIsEnrollModalOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm"
              >
                ✕
              </button>
            </div>

            {enrollError && (
              <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{enrollError}</span>
              </div>
            )}

            <form onSubmit={handleManualEnroll} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">
                  Contact ID
                </label>
                <input
                  type="text"
                  required
                  placeholder="Paste contact UUID or ID"
                  value={enrollContactId}
                  onChange={(e) => setEnrollContactId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEnrollModalOpen(false)}
                  className="px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 text-sm font-semibold text-primary-foreground bg-primary hover:bg-primary/90 rounded-xl shadow-sm transition-all"
                >
                  {isSubmitting ? "Enrolling..." : "Enroll Now"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
