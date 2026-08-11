"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Badge } from "@repo/ui/components/badge";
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

  const handleDelete = async (provider: EmailProviderT) => {
    if (
      !confirm(
        `Are you sure you want to delete "${provider.name}"? This action cannot be undone.`,
      )
    ) {
      return;
    }

    setActionLoading(provider.id);
    await deleteEmailProvider(provider.id);
    setActionLoading(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Metric Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-card/50 backdrop-blur-sm border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="text-sm">
              Configured Transports
            </CardDescription>
            <CardTitle className="text-2xl font-bold flex items-center justify-between">
              {items.length}
              <Activity className="h-5 w-5 text-muted-foreground" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {activeCount} active, {items.length - activeCount} inactive
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="text-sm">
              Default Dispatch Transport
            </CardDescription>
            <CardTitle className="text-xl font-bold flex items-center justify-between truncate">
              {defaultProvider ? defaultProvider.name : "None configured"}
              <Star className="h-5 w-5 text-amber-500 fill-amber-500/20" />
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

        <Card className="bg-card/50 backdrop-blur-sm border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="text-sm">
              Transport Security
            </CardDescription>
            <CardTitle className="text-xl font-bold flex items-center justify-between">
              AES-256-GCM
              <ShieldCheck className="h-5 w-5 text-emerald-500" />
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
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search providers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 text-base h-9"
            />
          </div>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="ALL">All Types</option>
            <option value="AWS_SES">AWS SES</option>
            <option value="SMTP">SMTP</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DISABLED">Disabled</option>
            <option value="ERROR">Error</option>
          </select>
        </div>

        <Button onClick={() => setCreateOpen(true)} className="gap-2 shrink-0">
          <Plus className="h-4 w-4" />
          Add Email Provider
        </Button>
      </div>

      {/* Provider List / Empty State */}
      {filtered.length === 0 ? (
        <Card className="border-dashed border-2 p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
            <Cloud className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-semibold">No email providers found</h3>
          <p className="text-base text-muted-foreground max-w-md mx-auto mt-1 mb-6">
            {items.length === 0
              ? "Connect an AWS SES account or SMTP server to start delivering email campaigns reliably."
              : "No providers match your active search or filter criteria."}
          </p>
          {items.length === 0 && (
            <Button onClick={() => setCreateOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Configure First Provider
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((provider) => {
            const isSES = provider.type === "AWS_SES";
            const creds = provider.credentials as any;

            return (
              <Card
                key={provider.id}
                className={`relative transition-all hover:border-primary/40 ${
                  provider.isDefault
                    ? "border-primary/40 shadow-sm bg-gradient-to-br from-card to-primary/5"
                    : "bg-card"
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={`rounded-xl p-2.5 ${
                          isSES
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                        }`}
                      >
                        {isSES ? (
                          <Cloud className="h-6 w-6" />
                        ) : (
                          <Server className="h-6 w-6" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-base font-semibold">
                            {provider.name}
                          </CardTitle>
                          {provider.isDefault && (
                            <Badge
                              variant="secondary"
                              className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px] gap-1 py-0"
                            >
                              <Star className="h-3 w-3 fill-amber-500/40" />
                              Default
                            </Badge>
                          )}
                        </div>
                        <CardDescription className="text-sm flex items-center gap-2 mt-0.5">
                          <span>{isSES ? "AWS SES" : "Custom SMTP"}</span>
                          <span>•</span>
                          <span>
                            {isSES
                              ? `Region: ${creds?.region || "us-east-1"}`
                              : `Host: ${creds?.host || ""}:${creds?.port || 587}`}
                          </span>
                        </CardDescription>
                      </div>
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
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
                          onClick={() => handleDelete(provider)}
                          className="gap-2 text-rose-600 focus:text-rose-600"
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
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Status:</span>
                      {provider.status === "ACTIVE" && (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 gap-1 text-[11px]"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Active
                        </Badge>
                      )}
                      {provider.status === "DISABLED" && (
                        <Badge
                          variant="outline"
                          className="border-muted bg-muted text-muted-foreground gap-1 text-[11px]"
                        >
                          <PowerOff className="h-3 w-3" />
                          Disabled
                        </Badge>
                      )}
                      {provider.status === "ERROR" && (
                        <Badge
                          variant="outline"
                          className="border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 gap-1 text-[11px]"
                        >
                          <XCircle className="h-3 w-3" />
                          Error
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      {provider.verifiedAt ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Unverified
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Last error if present */}
                  {provider.lastError && (
                    <div className="rounded-md bg-rose-500/10 border border-rose-500/20 p-2 text-sm text-rose-600 dark:text-rose-300 font-mono line-clamp-2">
                      {provider.lastError}
                    </div>
                  )}

                  {/* Quick Action Footer */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {provider.lastTestedAt
                        ? `Tested ${new Date(provider.lastTestedAt).toLocaleDateString()}`
                        : "Never tested"}
                    </span>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setTestProvider(provider)}
                      className="h-7 text-sm gap-1.5"
                    >
                      <Radio className="h-3 w-3 text-primary" />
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
    </div>
  );
}
