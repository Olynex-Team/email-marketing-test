"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  Search,
  MoreVertical,
  Layers,
  CheckCircle,
} from "lucide-react";
import type {
  WorkflowListResponse,
  WorkflowSummaryItem,
} from "@repo/validation";
import {
  createWorkflow,
  pauseWorkflow,
  resumeWorkflow,
  duplicateWorkflow,
  deleteWorkflow,
} from "@/lib/actions/automation";

interface WorkflowsClientProps {
  initialData: WorkflowListResponse;
  initialSearch?: string;
  initialStatus?: string;
}

const TEMPLATES = [
  {
    name: "Welcome & Onboarding Series",
    description:
      "Trigger when a contact joins a list. Send welcome email, wait 2 days, follow up.",
    badge: "Popular",
  },
  {
    name: "Lead Tag Nurture Flow",
    description:
      'Trigger when "Lead" tag is added. Check engagement condition and send sales sequence.',
    badge: "Lead Gen",
  },
  {
    name: "Inactive Re-engagement Journey",
    description:
      "Filter inactive subscribers and send win-back discount offer.",
    badge: "Retention",
  },
];

export function WorkflowsClient({
  initialData,
  initialSearch = "",
  initialStatus = "",
}: WorkflowsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Overall KPIs calculation
  const totalWorkflows = initialData.total;
  const activeWorkflows = initialData.items.filter(
    (w) => w.status === "ACTIVE",
  ).length;
  const totalEnrolled = initialData.items.reduce(
    (acc, w) => acc + w.stats.totalEnrolled,
    0,
  );
  const totalCompleted = initialData.items.reduce(
    (acc, w) => acc + w.stats.completedExecutions,
    0,
  );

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
      router.push(`/automation?${searchParams.toString()}`);
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    setActionError(null);
    const res = await createWorkflow({
      name: newName.trim(),
      description: newDescription.trim() || undefined,
    });

    if (res.success && res.data) {
      setIsCreateModalOpen(false);
      setNewName("");
      setNewDescription("");
      router.push(`/automation/${res.data.id}/builder`);
    } else {
      setActionError(res.error || "Failed to create workflow");
    }
  };

  const handleSelectTemplate = (template: (typeof TEMPLATES)[0]) => {
    setNewName(template.name);
    setNewDescription(template.description);
  };

  const handleTogglePause = async (wf: WorkflowSummaryItem) => {
    setActiveMenuId(null);
    if (wf.status === "ACTIVE") {
      await pauseWorkflow(wf.id);
    } else {
      await resumeWorkflow(wf.id);
    }
    router.refresh();
  };

  const handleDuplicate = async (id: string) => {
    setActiveMenuId(null);
    await duplicateWorkflow(id);
    router.refresh();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this workflow?")) return;
    setActiveMenuId(null);
    await deleteWorkflow(id);
    router.refresh();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active
          </span>
        );
      case "PAUSED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <Pause className="w-3 h-3" />
            Paused
          </span>
        );
      case "DRAFT":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20">
            Draft (v1)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-muted text-muted-foreground">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-8">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-card border border-border/50 shadow-sm relative overflow-hidden group hover:border-primary/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Total Workflows
            </span>
            <span className="p-2 rounded-xl bg-primary/10 text-primary">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-foreground">
              {totalWorkflows}
            </span>
          </div>
          <div className="mt-1 text-sm text-muted-foreground flex items-center gap-1">
            <span>{activeWorkflows} active & live</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border/50 shadow-sm relative overflow-hidden group hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Active Automations
            </span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <Activity className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-emerald-500">
              {activeWorkflows}
            </span>
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            Enrolling new trigger events
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border/50 shadow-sm relative overflow-hidden group hover:border-blue-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Total Enrolled
            </span>
            <span className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-foreground">
              {totalEnrolled}
            </span>
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            Contacts processed through journeys
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border/50 shadow-sm relative overflow-hidden group hover:border-purple-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Completions
            </span>
            <span className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
              <CheckCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-foreground">
              {totalCompleted}
            </span>
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            Successfully finished all steps
          </div>
        </div>
      </div>

      {/* Action Controls & Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-muted/50 rounded-xl border border-border/40 overflow-x-auto">
          {[
            { label: "All", value: "" },
            { label: "Active", value: "ACTIVE" },
            { label: "Draft", value: "DRAFT" },
            { label: "Paused", value: "PAUSED" },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => handleStatusChange(tab.value)}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
                statusFilter === tab.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Create Button */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search workflows..."
              value={search}
              onChange={handleSearchChange}
              className="w-full pl-9 pr-3 py-2 text-base bg-card border border-border/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-base font-semibold text-primary-foreground bg-primary hover:bg-primary/90 rounded-xl shadow-sm transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Automation</span>
          </button>
        </div>
      </div>

      {/* Workflows Grid */}
      {initialData.items.length === 0 ? (
        <div className="p-12 text-center border border-dashed border-border/80 rounded-2xl bg-card/50">
          <div className="inline-flex p-4 rounded-2xl bg-primary/10 text-primary mb-4">
            <Workflow className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            No automations found
          </h3>
          <p className="text-base text-muted-foreground max-w-md mx-auto mt-1 mb-6">
            Get started by creating your first visual marketing automation to
            nurture subscribers automatically.
          </p>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-base font-semibold text-primary-foreground bg-primary hover:bg-primary/90 rounded-xl shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Automation</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {initialData.items.map((wf) => (
            <div
              key={wf.id}
              className="p-5 rounded-2xl bg-card border border-border/60 hover:border-primary/50 shadow-sm transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {getStatusBadge(wf.status)}
                      <span className="text-sm text-muted-foreground font-mono">
                        v{wf.currentVersion}
                      </span>
                    </div>
                    <Link
                      href={`/automation/${wf.id}`}
                      className="block text-base font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1 mt-1"
                    >
                      {wf.name}
                    </Link>
                  </div>

                  {/* Actions Menu */}
                  <div className="relative">
                    <button
                      onClick={() =>
                        setActiveMenuId(activeMenuId === wf.id ? null : wf.id)
                      }
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {activeMenuId === wf.id && (
                      <div className="absolute right-0 mt-1 w-44 bg-popover border border-border rounded-xl shadow-lg py-1 z-20">
                        <Link
                          href={`/automation/${wf.id}/builder`}
                          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit in Builder
                        </Link>
                        <button
                          onClick={() => handleTogglePause(wf)}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted transition-colors text-left"
                        >
                          {wf.status === "ACTIVE" ? (
                            <>
                              <Pause className="w-3.5 h-3.5 text-amber-500" />
                              Pause Enrollments
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5 text-emerald-500" />
                              Resume Workflow
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleDuplicate(wf.id)}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted transition-colors text-left"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Duplicate
                        </button>
                        <div className="border-t border-border my-1" />
                        <button
                          onClick={() => handleDelete(wf.id)}
                          className="w-full flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors text-left"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-sm text-muted-foreground line-clamp-2 mt-2 min-h-[32px]">
                  {wf.description || "No description provided."}
                </p>
              </div>

              {/* Execution Metrics Bar */}
              <div className="mt-5 pt-4 border-t border-border/40 space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-muted/40">
                    <span className="block text-sm text-muted-foreground">
                      Enrolled
                    </span>
                    <span className="text-base font-semibold text-foreground">
                      {wf.stats.totalEnrolled}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-muted/40">
                    <span className="block text-sm text-muted-foreground">
                      Active
                    </span>
                    <span className="text-base font-semibold text-blue-500">
                      {wf.stats.activeExecutions}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-muted/40">
                    <span className="block text-sm text-muted-foreground">
                      Completed
                    </span>
                    <span className="text-base font-semibold text-emerald-500">
                      {wf.stats.completedExecutions}
                    </span>
                  </div>
                </div>

                {/* Bottom Quick Links */}
                <div className="flex items-center justify-between pt-1">
                  <Link
                    href={`/automation/${wf.id}`}
                    className="text-sm font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                  >
                    Analytics & Logs
                  </Link>
                  <Link
                    href={`/automation/${wf.id}/builder`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                  >
                    Open Builder
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Workflow Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-primary/10 text-primary">
                  <Sparkles className="w-5 h-5" />
                </span>
                <h3 className="text-lg font-bold text-foreground">
                  Create New Automation
                </h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-muted-foreground hover:text-foreground text-base"
              >
                ✕
              </button>
            </div>

            {actionError && (
              <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{actionError}</span>
              </div>
            )}

            {/* Quick Templates */}
            <div className="space-y-2">
              <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Start from a template
              </span>
              <div className="grid grid-cols-1 gap-2">
                {TEMPLATES.map((tmpl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectTemplate(tmpl)}
                    className="p-3 rounded-xl border border-border/60 hover:border-primary/50 text-left bg-muted/30 hover:bg-muted/60 transition-all flex items-start justify-between"
                  >
                    <div>
                      <div className="text-sm font-semibold text-foreground">
                        {tmpl.name}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {tmpl.description}
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                      {tmpl.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">
                  Workflow Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Welcome Series & Onboarding"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3.5 py-2 text-base bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="What is the business goal of this workflow?"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3.5 py-2 text-base bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-primary-foreground bg-primary hover:bg-primary/90 rounded-xl shadow-sm transition-all"
                >
                  Open Visual Builder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
