import { cookies } from "next/headers";
import { TeamClient } from "../../../../components/pages/settings/team/team-client";
import {
  getWorkspaceMembers,
  getWorkspaces,
} from "../../../../lib/actions/workspaces";

export const dynamic = "force-dynamic";

export default async function TeamSettingsPage() {
  const cookieStore = await cookies();
  const activeWorkspaceId = cookieStore.get("active_workspace_id")?.value;
  const workspacesRes = await getWorkspaces();
  const workspaces = workspacesRes.data;
  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];

  const membersRes = activeWorkspace
    ? await getWorkspaceMembers(activeWorkspace.id)
    : { success: false as const, error: "No workspace selected" };

  return (
    <div className="space-y-6">
      {activeWorkspace && membersRes.success && membersRes.data ? (
        <TeamClient
          workspaceId={activeWorkspace.id}
          workspaceName={activeWorkspace.name}
          currentUserRole={membersRes.data.currentUserRole}
          members={membersRes.data.members}
          invites={membersRes.data.invites}
        />
      ) : (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          {membersRes.error || "Unable to load workspace team information."}
        </div>
      )}
    </div>
  );
}
