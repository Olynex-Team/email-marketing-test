import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppSidebar } from "../../components/layout/app-sidebar";
import { Header } from "../../components/layout/Header";
import { cookies } from "next/headers";
import { serverFetch } from "../../lib/api/server";
import type { WorkspaceSummary } from "../../lib/actions/workspaces";
import { SidebarProvider, SidebarInset } from "@repo/ui/components/sidebar";

interface AuthUser {
  id: string;
  name?: string;
  fullName?: string;
  email: string;
}

function DashboardLoading() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-2.5">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm font-medium text-muted-foreground">
          Verifying session...
        </p>
      </div>
    </div>
  );
}

async function AuthGuard({ children }: { children: React.ReactNode }) {
  let user: AuthUser | null = null;

  try {
    user = await serverFetch<AuthUser>("/auth/me", {
      cache: "no-store",
    });
  } catch {
    redirect("/login");
  }

  if (!user) {
    redirect("/login");
  }

  const cookieStore = await cookies();
  const activeWorkspaceId = cookieStore.get("active_workspace_id")?.value;
  const workspaces = await serverFetch<WorkspaceSummary[]>("/workspaces", {
    cache: "no-store",
  }).catch(() => [] as WorkspaceSummary[]);

  return (
    <SidebarProvider>
      <AppSidebar
        user={{
          name: user.name || user.fullName || "User",
          email: user.email,
        }}
        workspaces={Array.isArray(workspaces) ? workspaces : []}
        activeWorkspaceId={activeWorkspaceId}
      />
      <SidebarInset>
        <Header />
        <div className="flex flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

export default function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <AuthGuard>{children}</AuthGuard>
    </Suspense>
  );
}
