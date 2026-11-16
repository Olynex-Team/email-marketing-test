'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Edit3,
  Play,
  Pause,
  UserPlus,
  Users,
  AlertCircle,
  Search,
  ChevronRight,
} from 'lucide-react';
import type {
  WorkflowDetailResponse,
  WorkflowStatsResponse,
  WorkflowExecutionsListResponse,
} from '@repo/validation';
import {
  pauseWorkflow,
  resumeWorkflow,
  enrollContact,
} from '@/lib/actions/automation';
import { Button } from '@repo/ui/components/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@repo/ui/components/card';
import { Badge } from '@repo/ui/components/badge';
import { Input } from '@repo/ui/components/input';
import { Label } from '@repo/ui/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@repo/ui/components/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@repo/ui/components/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/components/dialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';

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
  initialSearch = '',
  initialStatus = '',
}: WorkflowDetailClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [enrollContactId, setEnrollContactId] = useState('');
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
    if (params.search) searchParams.append('search', params.search);
    if (params.status) searchParams.append('status', params.status);
    startTransition(() => {
      router.push(`/automation/${workflow.id}?${searchParams.toString()}`);
    });
  };

  const handleTogglePause = async () => {
    if (workflow.status === 'ACTIVE') {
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
      setEnrollContactId('');
      router.refresh();
    } else {
      setEnrollError(res.error || 'Failed to enroll contact');
    }
  };

  const renderExecutionStatus = (status: string) => {
    if (status === 'WAITING') {
      return (
        <StatusBadge
          status="WAITING"
          label="Delayed"
          variantOverride="warning"
        />
      );
    }
    return <StatusBadge status={status} />;
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-10">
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
        <span className="text-foreground font-medium truncate">
          {workflow.name}
        </span>
      </nav>

      {/* Main Header & Action Bar */}
      <PageHeader
        backHref="/automation"
        backLabel="Back to Automations"
        title={workflow.name}
        description={workflow.description || 'No description provided.'}
        badge={
          <div className="flex items-center gap-2">
            <StatusBadge status={workflow.status} />
            <Badge variant="neutral" className="font-mono tabular-nums">
              v{workflow.currentVersion}
            </Badge>
          </div>
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEnrollModalOpen(true)}
            >
              <UserPlus className="w-4 h-4 text-primary" />
              <span>Enroll Contact</span>
            </Button>

            <Button variant="outline" size="sm" onClick={handleTogglePause}>
              {workflow.status === 'ACTIVE' ? (
                <>
                  <Pause className="w-4 h-4 text-warning-text" />
                  <span>Pause Workflow</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 text-success-text" />
                  <span>Resume Workflow</span>
                </>
              )}
            </Button>

            <Button size="sm" asChild>
              <Link href={`/automation/${workflow.id}/builder`}>
                <Edit3 className="w-4 h-4" />
                <span>Open Visual Builder</span>
              </Link>
            </Button>
          </>
        }
      />

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="space-y-1">
            <span className="text-sm font-medium text-muted-foreground">
              Total Enrolled
            </span>
            <div className="text-2xl font-semibold text-foreground tabular-nums">
              {(
                stats?.totalEnrolled ?? workflow.stats.totalEnrolled
              ).toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">Contacts in journey</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <span className="text-sm font-medium text-muted-foreground">
              Active / In-Flight
            </span>
            <div className="text-2xl font-semibold text-info-text tabular-nums">
              {(
                stats?.activeExecutions ?? workflow.stats.activeExecutions
              ).toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">
              Waiting or executing
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <span className="text-sm font-medium text-muted-foreground">
              Completed
            </span>
            <div className="text-2xl font-semibold text-success-text tabular-nums">
              {(
                stats?.completedExecutions ?? workflow.stats.completedExecutions
              ).toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">Finished all nodes</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <span className="text-sm font-medium text-muted-foreground">
              Failed / Errors
            </span>
            <div className="text-2xl font-semibold text-destructive-text tabular-nums">
              {(
                stats?.failedExecutions ?? workflow.stats.failedExecutions
              ).toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">Aborted steps</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <span className="text-sm font-medium text-muted-foreground">
              Completion Rate
            </span>
            <div className="text-2xl font-semibold text-primary tabular-nums">
              {stats?.completionRate ?? 0}%
            </div>
            <p className="text-sm text-muted-foreground">
              End-to-end throughput
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Node Drop-off / Funnel Visualizer */}
      {stats && stats.nodeDropoffs && stats.nodeDropoffs.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Step Progression &amp; Drop-off Funnel</CardTitle>
              <CardDescription>
                Analyze subscriber flow and bottlenecks across each configured
                node.
              </CardDescription>
            </div>
            <Badge variant="neutral" className="tabular-nums shrink-0">
              {stats.nodeDropoffs.length} Steps in Graph
            </Badge>
          </CardHeader>

          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {stats.nodeDropoffs.map((node, idx) => {
                const passRate =
                  node.enteredCount > 0
                    ? Math.round(
                        (node.completedCount / node.enteredCount) * 100,
                      )
                    : 0;

                return (
                  <div
                    key={node.nodeId}
                    className="p-4 rounded-xl bg-muted/40 border border-border space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="info" className="font-mono tabular-nums">
                        Step {idx + 1}
                      </Badge>
                      <span className="text-sm font-medium text-muted-foreground">
                        {node.nodeType}
                      </span>
                    </div>

                    <div className="text-[15px] font-semibold text-foreground truncate">
                      {node.nodeName}
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-success h-2 rounded-full transition-all"
                        style={{ width: `${passRate}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-sm text-muted-foreground pt-0.5 tabular-nums">
                      <span>
                        Entered:{' '}
                        <strong className="text-foreground">
                          {node.enteredCount}
                        </strong>
                      </span>
                      <span>
                        Success:{' '}
                        <strong className="text-success-text">
                          {node.completedCount}
                        </strong>
                      </span>
                      {node.failedCount > 0 && (
                        <span>
                          Failed:{' '}
                          <strong className="text-destructive-text">
                            {node.failedCount}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Executions Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle>Execution History &amp; Audit Log</CardTitle>
            <CardDescription>
              Real-time log of contacts progressing through this workflow.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={statusFilter || 'ALL'}
              onValueChange={val =>
                handleStatusChange(val === 'ALL' ? '' : val)
              }
              disabled={isPending}
            >
              <SelectTrigger className="w-40" aria-label="Filter by status">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="RUNNING">Running</SelectItem>
                <SelectItem value="WAITING">Waiting (Delay)</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
              </SelectContent>
            </Select>

            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                placeholder="Search contact email..."
                value={search}
                onChange={handleSearchChange}
                className="pl-9"
                aria-label="Search executions by contact email"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {executions.items.length === 0 ? (
            <div className="border border-dashed border-border rounded-xl">
              <EmptyState
                compact
                icon={Users}
                title="No executions yet"
                description="Contacts will appear here as trigger events fire or when enrolled manually."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Contact</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Steps Executed</TableHead>
                  <TableHead>Started</TableHead>
                  <TableHead>Completed</TableHead>
                  <TableHead className="text-right">Audit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {executions.items.map(exec => (
                  <TableRow key={exec.id}>
                    <TableCell>
                      <div className="font-medium text-foreground">
                        {exec.contactEmail}
                      </div>
                      {exec.contactName && (
                        <div className="text-sm text-muted-foreground">
                          {exec.contactName}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{renderExecutionStatus(exec.status)}</TableCell>
                    <TableCell className="font-mono text-sm tabular-nums">
                      {exec.stepsCount} steps
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm tabular-nums">
                      {exec.startedAt
                        ? new Date(exec.startedAt).toLocaleString()
                        : 'Pending'}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm tabular-nums">
                      {exec.completedAt
                        ? new Date(exec.completedAt).toLocaleString()
                        : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/automation/${workflow.id}/executions/${exec.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                      >
                        Inspect Timeline
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Manual Enroll Dialog */}
      <Dialog open={isEnrollModalOpen} onOpenChange={setIsEnrollModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Manual Contact Enrollment</DialogTitle>
            <DialogDescription>
              Enroll a contact directly into{' '}
              <span className="font-medium text-foreground">
                {workflow.name}
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          {enrollError && (
            <div className="p-3 rounded-lg bg-destructive-subtle border border-destructive/20 text-destructive-text text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{enrollError}</span>
            </div>
          )}

          <form onSubmit={handleManualEnroll} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="enroll-contact-id">Contact ID</Label>
              <Input
                id="enroll-contact-id"
                type="text"
                required
                placeholder="Paste contact UUID or ID"
                value={enrollContactId}
                onChange={e => setEnrollContactId(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEnrollModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Enrolling...' : 'Enroll Now'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
