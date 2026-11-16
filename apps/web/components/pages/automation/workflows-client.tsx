'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Workflow,
  Plus,
  Play,
  Pause,
  Copy,
  Trash2,
  Edit3,
  Users,
  Activity,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Search,
  MoreHorizontal,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import type {
  WorkflowListResponse,
  WorkflowSummaryItem,
} from '@repo/validation';
import {
  createWorkflow,
  pauseWorkflow,
  resumeWorkflow,
  duplicateWorkflow,
  deleteWorkflow,
} from '@/lib/actions/automation';
import { Button } from '@repo/ui/components/button';
import { Card, CardContent } from '@repo/ui/components/card';
import { Badge } from '@repo/ui/components/badge';
import { Input } from '@repo/ui/components/input';
import { Textarea } from '@repo/ui/components/textarea';
import { Label } from '@repo/ui/components/label';
import { Tabs, TabsList, TabsTrigger } from '@repo/ui/components/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/components/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@repo/ui/components/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@repo/ui/components/dropdown-menu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';

interface WorkflowsClientProps {
  initialData: WorkflowListResponse;
  initialSearch?: string;
  initialStatus?: string;
}

const TEMPLATES = [
  {
    name: 'Welcome & Onboarding Series',
    description:
      'Trigger when a contact joins a list. Send welcome email, wait 2 days, follow up.',
    badge: 'Popular',
  },
  {
    name: 'Lead Tag Nurture Flow',
    description:
      'Trigger when "Lead" tag is added. Check engagement condition and send sales sequence.',
    badge: 'Lead Gen',
  },
  {
    name: 'Inactive Re-engagement Journey',
    description:
      'Filter inactive subscribers and send win-back discount offer.',
    badge: 'Retention',
  },
];

export function WorkflowsClient({
  initialData,
  initialSearch = '',
  initialStatus = '',
}: WorkflowsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorkflowSummaryItem | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  // Overall KPIs calculation
  const totalWorkflows = initialData.total;
  const activeWorkflows = initialData.items.filter(
    w => w.status === 'ACTIVE',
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
    if (params.search) searchParams.append('search', params.search);
    if (params.status) searchParams.append('status', params.status);
    startTransition(() => {
      router.push(`/automation?${searchParams.toString()}`);
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    setActionError(null);
    setIsCreating(true);
    const res = await createWorkflow({
      name: newName.trim(),
      description: newDescription.trim() || undefined,
    });
    setIsCreating(false);

    if (res.success && res.data) {
      setIsCreateModalOpen(false);
      setNewName('');
      setNewDescription('');
      router.push(`/automation/${res.data.id}/builder`);
    } else {
      setActionError(res.error || 'Failed to create workflow');
    }
  };

  const handleSelectTemplate = (template: (typeof TEMPLATES)[0]) => {
    setNewName(template.name);
    setNewDescription(template.description);
  };

  const handleTogglePause = async (wf: WorkflowSummaryItem) => {
    if (wf.status === 'ACTIVE') {
      await pauseWorkflow(wf.id);
    } else {
      await resumeWorkflow(wf.id);
    }
    router.refresh();
  };

  const handleDuplicate = async (id: string) => {
    await duplicateWorkflow(id);
    router.refresh();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    await deleteWorkflow(deleteTarget.id);
    setIsDeleting(false);
    setDeleteTarget(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="transition-colors hover:border-primary/40">
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                Total Workflows
              </span>
              <span className="p-2 rounded-lg bg-primary/10 text-primary">
                <Layers className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {totalWorkflows.toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground tabular-nums">
              {activeWorkflows} active &amp; live
            </p>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:border-success/40">
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                Active Automations
              </span>
              <span className="p-2 rounded-lg bg-success-subtle text-success-text">
                <Activity className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-semibold tracking-tight text-success-text tabular-nums">
              {activeWorkflows.toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">
              Enrolling new trigger events
            </p>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:border-info/40">
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                Total Enrolled
              </span>
              <span className="p-2 rounded-lg bg-info-subtle text-info-text">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {totalEnrolled.toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">
              Contacts processed through journeys
            </p>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:border-primary/40">
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                Completions
              </span>
              <span className="p-2 rounded-lg bg-primary/10 text-primary">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {totalCompleted.toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">
              Successfully finished all steps
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Action Controls & Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <Tabs
          value={statusFilter || 'ALL'}
          onValueChange={val => handleStatusChange(val === 'ALL' ? '' : val)}
        >
          <TabsList>
            <TabsTrigger value="ALL">All</TabsTrigger>
            <TabsTrigger value="ACTIVE">Active</TabsTrigger>
            <TabsTrigger value="DRAFT">Draft</TabsTrigger>
            <TabsTrigger value="PAUSED">Paused</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              placeholder="Search workflows..."
              value={search}
              onChange={handleSearchChange}
              className="pl-9"
              aria-label="Search workflows"
            />
          </div>
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            disabled={isPending}
          >
            <Plus className="w-4 h-4" />
            <span>New Automation</span>
          </Button>
        </div>
      </div>

      {/* Workflows Grid */}
      {initialData.items.length === 0 ? (
        <Card className="border-dashed">
          <EmptyState
            icon={Workflow}
            title="No automations found"
            description="Get started by creating your first visual marketing automation to nurture subscribers automatically."
            actionText="Create Automation"
            actionIcon={<Plus className="w-4 h-4" />}
            onAction={() => setIsCreateModalOpen(true)}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {initialData.items.map(wf => (
            <Card
              key={wf.id}
              className="transition-colors hover:border-primary/40 flex flex-col justify-between group"
            >
              <CardContent className="flex flex-col justify-between h-full gap-4">
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={wf.status} />
                        <span className="text-sm text-muted-foreground font-mono tabular-nums">
                          v{wf.currentVersion}
                        </span>
                      </div>
                      <Link
                        href={`/automation/${wf.id}`}
                        className="block text-base font-semibold text-foreground group-hover:text-primary transition-colors truncate"
                      >
                        {wf.name}
                      </Link>
                    </div>

                    {/* Actions Menu */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Actions for ${wf.name}`}
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem asChild>
                          <Link href={`/automation/${wf.id}/builder`}>
                            <Edit3 className="w-4 h-4" />
                            Edit in Builder
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleTogglePause(wf)}>
                          {wf.status === 'ACTIVE' ? (
                            <>
                              <Pause className="w-4 h-4 text-warning-text" />
                              Pause Enrollments
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4 text-success-text" />
                              Resume Workflow
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDuplicate(wf.id)}
                        >
                          <Copy className="w-4 h-4" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => setDeleteTarget(wf)}
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <p className="text-sm text-muted-foreground line-clamp-2 mt-2 min-h-10">
                    {wf.description || 'No description provided.'}
                  </p>
                </div>

                {/* Execution Metrics Bar */}
                <div className="pt-4 border-t border-border space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-lg bg-muted/50 border border-border/50">
                      <span className="block text-sm text-muted-foreground">
                        Enrolled
                      </span>
                      <span className="text-base font-semibold text-foreground tabular-nums">
                        {wf.stats.totalEnrolled.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/50 border border-border/50">
                      <span className="block text-sm text-muted-foreground">
                        Active
                      </span>
                      <span className="text-base font-semibold text-info-text tabular-nums">
                        {wf.stats.activeExecutions.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/50 border border-border/50">
                      <span className="block text-sm text-muted-foreground">
                        Completed
                      </span>
                      <span className="text-base font-semibold text-success-text tabular-nums">
                        {wf.stats.completedExecutions.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Bottom Quick Links */}
                  <div className="flex items-center justify-between pt-1">
                    <Link
                      href={`/automation/${wf.id}`}
                      className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Analytics &amp; Logs
                    </Link>
                    <Link
                      href={`/automation/${wf.id}/builder`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                    >
                      Open Builder
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Workflow Dialog */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
                <Sparkles className="w-4 h-4" />
              </span>
              Create New Automation
            </DialogTitle>
            <DialogDescription>
              Start from a proven blueprint or name a blank workflow to
              configure in the visual builder.
            </DialogDescription>
          </DialogHeader>

          {actionError && (
            <div className="p-3 rounded-lg bg-destructive-subtle border border-destructive/20 text-destructive-text text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Quick Templates */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Start from a template
            </span>
            <div className="grid grid-cols-1 gap-2">
              {TEMPLATES.map((tmpl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectTemplate(tmpl)}
                  className="p-3 rounded-lg border border-border hover:border-primary/50 text-left bg-muted/40 hover:bg-muted/70 transition-colors flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-medium text-foreground">
                      {tmpl.name}
                    </div>
                    <div className="text-sm text-muted-foreground mt-0.5">
                      {tmpl.description}
                    </div>
                  </div>
                  <Badge variant="info" className="shrink-0">
                    {tmpl.badge}
                  </Badge>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="workflow-name">Workflow Name</Label>
              <Input
                id="workflow-name"
                type="text"
                required
                placeholder="e.g., Welcome Series & Onboarding"
                value={newName}
                onChange={e => setNewName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="workflow-desc">Description (Optional)</Label>
              <Textarea
                id="workflow-desc"
                rows={2}
                placeholder="What is the business goal of this workflow?"
                value={newDescription}
                onChange={e => setNewDescription(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? 'Creating...' : 'Open Visual Builder'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={open => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete workflow?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove{' '}
              <span className="font-medium text-foreground">
                {deleteTarget?.name}
              </span>{' '}
              and halt any active contact journeys inside it. This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={confirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Workflow'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
