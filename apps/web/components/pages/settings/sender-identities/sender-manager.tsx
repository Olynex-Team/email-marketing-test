'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Badge } from '@repo/ui/components/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@repo/ui/components/select';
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
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@repo/ui/components/dropdown-menu';
import type {
  SenderIdentityT,
  SenderIdentitiesResponseT,
} from '../../../../types/sender-identities';
import {
  getSenderIdentities,
  setDefaultSenderIdentity,
  deleteSenderIdentity,
} from '../../../../lib/actions/sender-identities';
import { CreateSenderDialog } from './create-sender-dialog';
import { EditSenderDialog } from './edit-sender-dialog';
import { VerifySenderModal } from './verify-sender-modal';
import { TestSenderModal } from './test-sender-modal';
import {
  Plus,
  Search,
  MoreVertical,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  Star,
  Trash2,
  Edit,
  ShieldCheck,
  Server,
  Mail,
} from 'lucide-react';

interface SenderManagerProps {
  initialData: SenderIdentitiesResponseT;
}

export function SenderManager({ initialData }: SenderManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [data, setData] = useState<SenderIdentitiesResponseT>(initialData);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Dialog States
  const [createOpen, setCreateOpen] = useState(false);
  const [editSender, setEditSender] = useState<SenderIdentityT | null>(null);
  const [verifySender, setVerifySender] = useState<SenderIdentityT | null>(
    null,
  );
  const [testSender, setTestSender] = useState<SenderIdentityT | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SenderIdentityT | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const refreshData = async () => {
    const res = await getSenderIdentities({
      search: searchTerm || undefined,
      status: statusFilter !== 'ALL' ? (statusFilter as any) : undefined,
    });
    if (res.success && res.data) {
      setData(res.data);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(() => {
      refreshData();
    });
  };

  const handleSetDefault = async (sender: SenderIdentityT) => {
    const res = await setDefaultSenderIdentity(sender.id);
    if (res.success) {
      refreshData();
      router.refresh();
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const res = await deleteSenderIdentity(deleteTarget.id);
    setIsDeleting(false);
    setDeleteTarget(null);
    if (res.success) {
      refreshData();
      router.refresh();
    }
  };

  // Metrics
  const totalCount = data.total;
  const verifiedCount = data.items.filter(i => i.status === 'VERIFIED').length;
  const defaultSender = data.items.find(i => i.isDefault);

  return (
    <div className="space-y-6">
      {/* Metric Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Senders
            </CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {totalCount}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Configured From &amp; Reply-To identities
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Default Dispatch Identity
            </CardTitle>
            <Star className="h-4 w-4 text-warning-text" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-semibold truncate">
              {defaultSender ? defaultSender.name : 'None Configured'}
            </div>
            <p className="text-sm text-muted-foreground mt-1 truncate">
              {defaultSender
                ? defaultSender.email
                : 'Create a verified sender to set default'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Verified Senders
            </CardTitle>
            <ShieldCheck className="h-4 w-4 text-success-text" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-success-text tabular-nums">
              {verifiedCount}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Ready for campaign dispatch
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <form
          onSubmit={handleSearch}
          className="flex flex-wrap sm:flex-nowrap gap-2 w-full sm:w-auto flex-1 max-w-md"
        >
          <div className="relative flex-1 min-w-50">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search sender name or email..."
              className="pl-9"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              aria-label="Search sender identities"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={val => {
              setStatusFilter(val);
              startTransition(() => {
                refreshData();
              });
            }}
            disabled={isPending}
          >
            <SelectTrigger className="w-43.75" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="VERIFIED">Verified</SelectItem>
              <SelectItem value="PENDING">Pending Verification</SelectItem>
              <SelectItem value="DISABLED">Disabled</SelectItem>
            </SelectContent>
          </Select>
        </form>

        <Button onClick={() => setCreateOpen(true)} className="gap-2 shrink-0">
          <Plus className="h-4 w-4" /> Add Sender Identity
        </Button>
      </div>

      {/* Senders List */}
      {data.items.length === 0 ? (
        <Card className="border-dashed">
          <EmptyState
            icon={UserCheck}
            title="No Sender Identities Found"
            description="Add verified From email addresses to send campaigns using your configured email providers."
            actionText="Create First Sender Identity"
            actionIcon={<Plus className="h-4 w-4" />}
            onAction={() => setCreateOpen(true)}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {data.items.map(sender => (
            <Card
              key={sender.id}
              className="hover:border-primary/40 transition-colors"
            >
              <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-lg bg-muted text-foreground shrink-0 mt-0.5 sm:mt-0">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-base text-foreground">
                        {sender.name}
                      </span>
                      {sender.isDefault && (
                        <Badge variant="warning" className="gap-1">
                          <Star className="h-3 w-3" /> Default
                        </Badge>
                      )}
                      <StatusBadge
                        status={sender.status}
                        label={
                          sender.status === 'PENDING'
                            ? 'Pending Verification'
                            : undefined
                        }
                        variantOverride={
                          sender.status === 'DISABLED' ? 'neutral' : undefined
                        }
                      />
                    </div>
                    <div className="text-[15px] text-muted-foreground flex items-center gap-3 flex-wrap">
                      <span>{sender.email}</span>
                      {sender.replyTo && (
                        <span className="text-sm text-muted-foreground">
                          Reply-To: {sender.replyTo}
                        </span>
                      )}
                      <span className="text-sm bg-muted px-2.5 py-0.5 rounded text-foreground flex items-center gap-1.5 border border-border">
                        <Server className="h-3.5 w-3.5" /> {sender.provider?.name} (
                        {sender.provider?.type === 'AWS_SES'
                          ? 'AWS SES'
                          : 'SMTP'}
                        )
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {sender.status === 'VERIFIED' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setTestSender(sender)}
                      className="gap-1.5"
                    >
                      <Send className="h-3.5 w-3.5" /> Test Send
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setVerifySender(sender)}
                      className="gap-1.5 text-warning-text border-warning/30 hover:bg-warning-subtle"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" /> Verify
                    </Button>
                  )}

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Actions for ${sender.name}`}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={() => setVerifySender(sender)}>
                        <ShieldCheck className="h-4 w-4 mr-2" /> Check
                        Verification
                      </DropdownMenuItem>
                      {sender.status === 'VERIFIED' && !sender.isDefault && (
                        <DropdownMenuItem
                          onClick={() => handleSetDefault(sender)}
                        >
                          <Star className="h-4 w-4 mr-2 text-warning-text" />{' '}
                          Set as Default
                        </DropdownMenuItem>
                      )}
                      {sender.status === 'VERIFIED' && (
                        <DropdownMenuItem onClick={() => setTestSender(sender)}>
                          <Send className="h-4 w-4 mr-2" /> Test Email
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => setEditSender(sender)}>
                        <Edit className="h-4 w-4 mr-2" /> Edit Details
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setDeleteTarget(sender)}
                      >
                        <Trash2 className="h-4 w-4 mr-2" /> Delete Identity
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialogs */}
      <CreateSenderDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={() => {
          refreshData();
          router.refresh();
        }}
      />

      <EditSenderDialog
        sender={editSender}
        open={Boolean(editSender)}
        onOpenChange={open => !open && setEditSender(null)}
        onSuccess={() => {
          refreshData();
          router.refresh();
        }}
      />

      <VerifySenderModal
        sender={verifySender}
        open={Boolean(verifySender)}
        onOpenChange={open => !open && setVerifySender(null)}
        onSuccess={() => {
          refreshData();
          router.refresh();
        }}
      />

      <TestSenderModal
        sender={testSender}
        open={Boolean(testSender)}
        onOpenChange={open => !open && setTestSender(null)}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={open => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete sender identity?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-medium text-foreground">
                {deleteTarget?.name} ({deleteTarget?.email})
              </span>
              ? Campaigns referencing this sender identity will need a new
              sender.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={confirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Identity'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
