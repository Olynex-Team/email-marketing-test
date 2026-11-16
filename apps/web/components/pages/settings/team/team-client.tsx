"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Copy, Loader2, MailPlus, Shield, Trash2, Users } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import {
  inviteWorkspaceMember,
  removeWorkspaceMember,
  revokeWorkspaceInvite,
  updateWorkspaceMemberRole,
  type WorkspaceInviteItem,
  type WorkspaceMemberItem,
} from "../../../../lib/actions/workspaces";

/**
 * Workspace team management console for inviting members, updating roles, and revoking invites.
 */
export function TeamClient({
  workspaceId,
  workspaceName,
  currentUserRole,
  members,
  invites,
}: {
  workspaceId: string;
  workspaceName: string;
  currentUserRole: "OWNER" | "ADMIN" | "MEMBER";
  members: WorkspaceMemberItem[];
  invites: WorkspaceInviteItem[];
}) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<"ADMIN" | "MEMBER">("MEMBER");
  const [isPending, setIsPending] = React.useState(false);
  const [lastInviteUrl, setLastInviteUrl] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const canManage = currentUserRole === "OWNER" || currentUserRole === "ADMIN";

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setFeedback(null);
    setIsPending(true);
    try {
      const res = await inviteWorkspaceMember(workspaceId, {
        email: email.trim(),
        role,
      });
      if (!res.success || !res.data) {
        setFeedback({
          type: "error",
          message: res.error || "Failed to create workspace invitation.",
        });
        return;
      }
      setEmail("");
      setLastInviteUrl(res.data.inviteUrl);
      setFeedback({
        type: "success",
        message: `Invitation created for ${res.data.email}.`,
      });
      router.refresh();
    } finally {
      setIsPending(false);
    }
  };

  const handleRoleChange = async (userId: string, nextRole: "ADMIN" | "MEMBER") => {
    setFeedback(null);
    const res = await updateWorkspaceMemberRole(workspaceId, userId, nextRole);
    if (!res.success) {
      setFeedback({
        type: "error",
        message: res.error || "Failed to update role.",
      });
      return;
    }
    router.refresh();
  };

  const handleRemoveMember = async (userId: string) => {
    setFeedback(null);
    const res = await removeWorkspaceMember(workspaceId, userId);
    if (!res.success) {
      setFeedback({
        type: "error",
        message: res.error || "Failed to remove member.",
      });
      return;
    }
    router.refresh();
  };

  const handleRevokeInvite = async (inviteId: string) => {
    setFeedback(null);
    const res = await revokeWorkspaceInvite(workspaceId, inviteId);
    if (!res.success) {
      setFeedback({
        type: "error",
        message: res.error || "Failed to revoke invitation.",
      });
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-destructive/30 bg-destructive-subtle text-destructive-text"
              : "border-success/30 bg-success-subtle text-success-text"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MailPlus className="h-5 w-5 text-primary" />
              Invite Member to {workspaceName}
            </CardTitle>
            <CardDescription>
              Send an invitation link with Admin or Member permissions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={handleInvite}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="invite-email">Email address</Label>
                <Input
                  id="invite-email"
                  type="email"
                  required
                  placeholder="colleague@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="w-full space-y-1.5 sm:w-40">
                <Label htmlFor="invite-role">Role</Label>
                <Select
                  value={role}
                  onValueChange={(val) => setRole(val as "ADMIN" | "MEMBER")}
                >
                  <SelectTrigger id="invite-role" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MEMBER">Member</SelectItem>
                    <SelectItem value="ADMIN">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send Invite
              </Button>
            </form>

            {lastInviteUrl && (
              <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/40 p-3 text-xs">
                <code className="truncate font-mono">{lastInviteUrl}</code>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => navigator.clipboard.writeText(lastInviteUrl)}
                >
                  <Copy className="mr-1 h-3.5 w-3.5" />
                  Copy Link
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 tabular-nums">
            <Users className="h-5 w-5 text-primary" />
            Workspace Members ({members.length})
          </CardTitle>
          <CardDescription>
            People with access to this workspace and its campaigns, templates, and contacts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
                {canManage && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">
                    {member.user.fullName || member.user.email}
                  </TableCell>
                  <TableCell>{member.user.email}</TableCell>
                  <TableCell>
                    {canManage && member.role !== "OWNER" ? (
                      <Select
                        value={member.role}
                        onValueChange={(val) =>
                          handleRoleChange(
                            member.userId,
                            val as "ADMIN" | "MEMBER",
                          )
                        }
                      >
                        <SelectTrigger size="sm" className="w-[120px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="MEMBER">MEMBER</SelectItem>
                          <SelectItem value="ADMIN">ADMIN</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant={member.role === "OWNER" ? "default" : "secondary"}>
                        <Shield className="mr-1 h-3 w-3" />
                        {member.role}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {new Date(member.createdAt).toLocaleDateString()}
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      {member.role !== "OWNER" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive-text hover:text-destructive-text hover:bg-destructive-subtle"
                          onClick={() => handleRemoveMember(member.userId)}
                          aria-label={`Remove ${member.user.fullName || member.user.email}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {invites.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="tabular-nums">
              Pending Invitations ({invites.length})
            </CardTitle>
            <CardDescription>
              Outstanding workspace invites waiting to be accepted.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Expires</TableHead>
                  {canManage && <TableHead className="text-right">Action</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {invites.map((invite) => (
                  <TableRow key={invite.id}>
                    <TableCell>{invite.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{invite.role}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {new Date(invite.expiresAt).toLocaleDateString()}
                    </TableCell>
                    {canManage && (
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRevokeInvite(invite.id)}
                        >
                          Revoke
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
