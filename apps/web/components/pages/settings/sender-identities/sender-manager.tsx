"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Badge } from "@repo/ui/components/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@repo/ui/components/dropdown-menu";
import type {
  SenderIdentityT,
  SenderIdentitiesResponseT,
} from "../../../../types/sender-identities";
import {
  getSenderIdentities,
  setDefaultSenderIdentity,
  deleteSenderIdentity,
} from "../../../../lib/actions/sender-identities";
import { CreateSenderDialog } from "./create-sender-dialog";
import { EditSenderDialog } from "./edit-sender-dialog";
import { VerifySenderModal } from "./verify-sender-modal";
import { TestSenderModal } from "./test-sender-modal";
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
} from "lucide-react";

interface SenderManagerProps {
  initialData: SenderIdentitiesResponseT;
}

export function SenderManager({ initialData }: SenderManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [data, setData] = useState<SenderIdentitiesResponseT>(initialData);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Dialog States
  const [createOpen, setCreateOpen] = useState(false);
  const [editSender, setEditSender] = useState<SenderIdentityT | null>(null);
  const [verifySender, setVerifySender] = useState<SenderIdentityT | null>(
    null,
  );
  const [testSender, setTestSender] = useState<SenderIdentityT | null>(null);

  const refreshData = async () => {
    const res = await getSenderIdentities({
      search: searchTerm || undefined,
      status: statusFilter !== "ALL" ? (statusFilter as any) : undefined,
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

  const handleDelete = async (sender: SenderIdentityT) => {
    if (
      !confirm(
        `Are you sure you want to delete the sender identity "${sender.name}" (${sender.email})?`,
      )
    ) {
      return;
    }
    const res = await deleteSenderIdentity(sender.id);
    if (res.success) {
      refreshData();
      router.refresh();
    }
  };

  // Metrics
  const totalCount = data.total;
  const verifiedCount = data.items.filter(
    (i) => i.status === "VERIFIED",
  ).length;
  const defaultSender = data.items.find((i) => i.isDefault);

  return (
    <div className="space-y-6">
      {/* Metric Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-medium text-muted-foreground">
              Total Senders
            </CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCount}</div>
            <p className="text-sm text-muted-foreground mt-1">
              Configured From &amp; Reply-To identities
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-medium text-muted-foreground">
              Default Dispatch Identity
            </CardTitle>
            <Star className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold truncate">
              {defaultSender ? defaultSender.name : "None Configured"}
            </div>
            <p className="text-sm text-muted-foreground mt-1 truncate">
              {defaultSender
                ? defaultSender.email
                : "Create a verified sender to set default"}
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-medium text-muted-foreground">
              Verified Senders
            </CardTitle>
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {verifiedCount}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Ready for campaign dispatch
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <form
          onSubmit={handleSearch}
          className="flex gap-2 w-full sm:w-auto flex-1 max-w-md"
        >
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search sender name or email..."
              className="pl-9 h-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="px-3 h-9 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              startTransition(() => {
                refreshData();
              });
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="VERIFIED">Verified</option>
            <option value="PENDING">Pending Verification</option>
            <option value="DISABLED">Disabled</option>
          </select>
        </form>

        <Button onClick={() => setCreateOpen(true)} className="gap-2 shrink-0">
          <Plus className="h-4 w-4" /> Add Sender Identity
        </Button>
      </div>

      {/* Senders List */}
      {data.items.length === 0 ? (
        <Card className="border-dashed py-12 text-center">
          <CardContent className="flex flex-col items-center justify-center space-y-3">
            <div className="p-3 rounded-full bg-primary/10 text-primary">
              <UserCheck className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold">
                No Sender Identities Found
              </h3>
              <p className="text-base text-muted-foreground max-w-sm">
                Add verified From email addresses to send campaigns using your
                configured email providers.
              </p>
            </div>
            <Button onClick={() => setCreateOpen(true)} className="gap-2 mt-2">
              <Plus className="h-4 w-4" /> Create First Sender Identity
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {data.items.map((sender) => (
            <Card
              key={sender.id}
              className="shadow-sm hover:border-primary/40 transition-colors"
            >
              <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-lg bg-muted text-foreground shrink-0 mt-0.5 sm:mt-0">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-base">
                        {sender.name}
                      </span>
                      {sender.isDefault && (
                        <Badge
                          variant="secondary"
                          className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[11px] gap-1"
                        >
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />{" "}
                          Default
                        </Badge>
                      )}
                      {sender.status === "VERIFIED" ? (
                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[11px] gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </Badge>
                      ) : sender.status === "PENDING" ? (
                        <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[11px] gap-1">
                          <Clock className="h-3 w-3" /> Pending Verification
                        </Badge>
                      ) : (
                        <Badge
                          variant="destructive"
                          className="text-[11px] gap-1"
                        >
                          <AlertCircle className="h-3 w-3" /> {sender.status}
                        </Badge>
                      )}
                    </div>
                    <div className="text-base text-muted-foreground flex items-center gap-3 flex-wrap">
                      <span>{sender.email}</span>
                      {sender.replyTo && (
                        <span className="text-sm text-muted-foreground/80">
                          Reply-To: {sender.replyTo}
                        </span>
                      )}
                      <span className="text-sm bg-muted px-2 py-0.5 rounded text-foreground/80 flex items-center gap-1">
                        <Server className="h-3 w-3" /> {sender.provider?.name} (
                        {sender.provider?.type === "AWS_SES"
                          ? "AWS SES"
                          : "SMTP"}
                        )
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {sender.status === "VERIFIED" ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setTestSender(sender)}
                      className="gap-1.5 h-8 text-sm"
                    >
                      <Send className="h-3.5 w-3.5" /> Test Send
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setVerifySender(sender)}
                      className="gap-1.5 h-8 text-sm text-amber-600 border-amber-500/30 hover:bg-amber-500/10"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" /> Verify
                    </Button>
                  )}

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={() => setVerifySender(sender)}>
                        <ShieldCheck className="h-4 w-4 mr-2" /> Check
                        Verification
                      </DropdownMenuItem>
                      {sender.status === "VERIFIED" && !sender.isDefault && (
                        <DropdownMenuItem
                          onClick={() => handleSetDefault(sender)}
                        >
                          <Star className="h-4 w-4 mr-2 text-amber-500" /> Set
                          as Default
                        </DropdownMenuItem>
                      )}
                      {sender.status === "VERIFIED" && (
                        <DropdownMenuItem onClick={() => setTestSender(sender)}>
                          <Send className="h-4 w-4 mr-2" /> Test Email
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => setEditSender(sender)}>
                        <Edit className="h-4 w-4 mr-2" /> Edit Details
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => handleDelete(sender)}
                        className="text-destructive focus:text-destructive"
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
        onOpenChange={(open) => !open && setEditSender(null)}
        onSuccess={() => {
          refreshData();
          router.refresh();
        }}
      />

      <VerifySenderModal
        sender={verifySender}
        open={Boolean(verifySender)}
        onOpenChange={(open) => !open && setVerifySender(null)}
        onSuccess={() => {
          refreshData();
          router.refresh();
        }}
      />

      <TestSenderModal
        sender={testSender}
        open={Boolean(testSender)}
        onOpenChange={(open) => !open && setTestSender(null)}
      />
    </div>
  );
}
