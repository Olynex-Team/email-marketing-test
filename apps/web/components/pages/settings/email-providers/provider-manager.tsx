"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Badge } from "@repo/ui/components/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@repo/ui/components/alert-dialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import {
  Plus,
  Search,
  Cloud,
  Server,
  MoreVertical,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Star,
  Activity,
  Trash2,
  Edit2,
  Power,
  PowerOff,
  Radio,
  Clock,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { CreateProviderDialog } from "./create-provider-dialog";
import { EditProviderDialog } from "./edit-provider-dialog";
import { TestConnectionModal } from "./test-connection-modal";
import {
  setDefaultEmailProvider,
  enableEmailProvider,
  disableEmailProvider,
  deleteEmailProvider,
} from "../../../../lib/actions/email-providers";
import type {
  EmailProviderT,
  EmailProvidersResponseT,
} from "../../../../types/email-providers";

interface ProviderManagerProps {
  initialData: EmailProvidersResponseT;
}

export function ProviderManager({ initialData }: ProviderManagerProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "AWS_SES" | "SMTP">(
    "ALL",
  );
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "DISABLED" | "ERROR"
  >("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [editProvider, setEditProvider] = useState<EmailProviderT | null>(null);
  const [testProvider, setTestProvider] = useState<EmailProviderT | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmailProviderT | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const items = initialData.items || [];

  // Filtered providers
  const filtered = items.filter((item) => {
    if (search && !item.name.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    if (typeFilter !== "ALL" && item.type !== typeFilter) {
      return false;
    }
    if (statusFilter !== "ALL" && item.status !== statusFilter) {
      return false;
    }
    return true;
  });

  const activeCount = items.filter((i) => i.status === "ACTIVE").length;
  const defaultProvider = items.find((i) => i.isDefault);

  const handleSetDefault = async (id: string) => {
    setActionLoading(id);
    await setDefaultEmailProvider(id);
    setActionLoading(null);
    router.refresh();
  };

  const handleToggleStatus = async (provider: EmailProviderT) => {
    setActionLoading(provider.id);
    if (provider.status === "ACTIVE") {
      await disableEmailProvider(provider.id);
    } else {
      await enableEmailProvider(provider.id);
    }
    setActionLoading(null);
    router.refresh();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setActionLoading(deleteTarget.id);
    await deleteEmailProvider(deleteTarget.id);
    setActionLoading(null);
    setIsDeleting(false);
    setDeleteTarget(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Metric Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-sm font-medium">
              Configured Transports
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums flex items-center justify-between">
              {items.length}
              <Activity className="h-5 w-5 text-muted-foreground" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground tabular-nums">
              {activeCount} active, {items.length - activeCount} inactive
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-sm font-medium">
              Default Dispatch Transport
            </CardDescription>
            <CardTitle className="text-lg font-semibold flex items-center justify-between gap-2 truncate">
              <span className="truncate">
                {defaultProvider ? defaultProvider.name : "None configured"}
              </span>
              <Star className="h-5 w-5 text-warning-text shrink-0" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {defaultProvider
                ? `Type: ${defaultProvider.type === "AWS_SES" ? "AWS SES" : "SMTP"}`
                : "Configure a default provider to send campaigns"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-sm font-medium">
              Transport Security
            </CardDescription>
            <CardTitle className="text-lg font-semibold flex items-center justify-between">
              AES-256-GCM
              <ShieldCheck className="h-5 w-5 text-success-text" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              All credentials encrypted at rest with authenticated encryption
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Control Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap flex-1 items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search providers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              aria-label="Search email providers"
            />
          </div>

          <Select
            value={typeFilter}
            onValueChange={(val) => setTypeFilter(val as any)}
          >
            <SelectTrigger className="w-[140px]" aria-label="Filter by type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Types</SelectItem>
              <SelectItem value="AWS_SES">AWS SES</SelectItem>
              <SelectItem value="SMTP">SMTP</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(val) => setStatusFilter(val as any)}
          >
            <SelectTrigger className="w-[145px]" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="DISABLED">Disabled</SelectItem>
              <SelectItem value="ERROR">Error</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button onClick={() => setCreateOpen(true)} className="gap-2 shrink-0">
          <Plus className="h-4 w-4" />
          Add Email Provider
        </Button>
      </div>

      {/* Provider List / Empty State */}
      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <EmptyState
            icon={Cloud}
            title="No email providers found"
            description={
              items.length === 0
                ? "Connect an AWS SES account or SMTP server to start delivering email campaigns reliably."
                : "No providers match your active search or filter criteria."
            }
            actionText={items.length === 0 ? "Configure First Provider" : undefined}
            actionIcon={items.length === 0 ? <Plus className="h-4 w-4" /> : undefined}
            onAction={items.length === 0 ? () => setCreateOpen(true) : undefined}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((provider) => {
            const isSES = provider.type === "AWS_SES";
            const creds = provider.credentials as any;

            return (
              <Card
                key={provider.id}
                className={`relative transition-colors hover:border-primary/40 ${
                  provider.isDefault
                    ? "border-primary/50 ring-1 ring-primary/15"
                    : ""
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`rounded-lg p-2.5 shrink-0 ${
                          isSES
                            ? "bg-warning-subtle text-warning-text"
                            : "bg-info-subtle text-info-text"
                        }`}
                      >
                        {isSES ? (
                          <Cloud className="h-5 w-5" />
                        ) : (
                          <Server className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <CardTitle className="text-base font-semibold truncate">
                            {provider.name}
                          </CardTitle>
                          {provider.isDefault && (
                            <Badge variant="warning" className="gap-1">
                              <Star className="h-3 w-3" />
                              Default
                            </Badge>
                          )}
                        </div>
                        <CardDescription className="text-sm flex items-center gap-2 mt-0.5">
                          <span>{isSES ? "AWS SES" : "Custom SMTP"}</span>
                          <span>•</span>
                          <span className="truncate font-mono">
                            {isSES
                              ? `Region: ${creds?.region || "us-east-1"}`
                              : `Host: ${creds?.host || ""}:${creds?.port || 587}`}
                          </span>
                        </CardDescription>
                      </div>
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={actionLoading === provider.id}
                          aria-label={`Actions for ${provider.name}`}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => setTestProvider(provider)}
                          className="gap-2"
                        >
                          <Radio className="h-4 w-4" />
                          Test Connection
                        </DropdownMenuItem>
                        {!provider.isDefault &&
                          provider.status === "ACTIVE" && (
                            <DropdownMenuItem
                              onClick={() => handleSetDefault(provider.id)}
                              className="gap-2"
                            >
                              <Star className="h-4 w-4" />
                              Set as Default
                            </DropdownMenuItem>
                          )}
                        <DropdownMenuItem
                          onClick={() => handleToggleStatus(provider)}
                          className="gap-2"
                        >
                          {provider.status === "ACTIVE" ? (
                            <>
                              <PowerOff className="h-4 w-4" />
                              Disable Provider
                            </>
                          ) : (
                            <>
                              <Power className="h-4 w-4" />
                              Enable Provider
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setEditProvider(provider)}
                          className="gap-2"
                        >
                          <Edit2 className="h-4 w-4" />
                          Edit Details
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => setDeleteTarget(provider)}
                          className="gap-2"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete Provider
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pt-0">
                  {/* Status & Verification Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Status:</span>
                      <StatusBadge
                        status={provider.status}
                        variantOverride={
                          provider.status === "DISABLED" ? "neutral" : undefined
                        }
                      />
                    </div>

                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      {provider.verifiedAt ? (
                        <span className="inline-flex items-center gap-1.5 text-success-text font-medium">
                          <ShieldCheck className="h-4 w-4" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-warning-text font-medium">
                          <AlertTriangle className="h-4 w-4" />
                          Unverified
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Last error if present */}
                  {provider.lastError && (
                    <div className="rounded-md bg-destructive-subtle border border-destructive/20 p-2.5 text-sm text-destructive-text font-mono line-clamp-2">
                      {provider.lastError}
                    </div>
                  )}

                  {/* Quick Action Footer */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-sm text-muted-foreground flex items-center gap-1.5 tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {provider.lastTestedAt
                        ? `Tested ${new Date(provider.lastTestedAt).toLocaleDateString()}`
                        : "Never tested"}
                    </span>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setTestProvider(provider)}
                      className="gap-1.5"
                    >
                      <Radio className="h-3.5 w-3.5 text-primary" />
                      Test
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      <CreateProviderDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={() => router.refresh()}
      />

      <EditProviderDialog
        provider={editProvider}
        open={Boolean(editProvider)}
        onOpenChange={(open) => !open && setEditProvider(null)}
        onSuccess={() => router.refresh()}
      />

      <TestConnectionModal
        provider={testProvider}
        open={Boolean(testProvider)}
        onOpenChange={(open) => !open && setTestProvider(null)}
        onSuccess={() => router.refresh()}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete email provider?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.name}
              </span>
              ? Campaigns using this transport will require another provider.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={confirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete Provider"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
