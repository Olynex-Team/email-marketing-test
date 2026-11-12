import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppSidebar } from "../../components/layout/app-sidebar";
import { Header } from "../../components/layout/Header";
import { serverFetch } from "../../lib/api/server";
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
      <div className="flex flex-col items-center gap-2">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-base font-medium text-muted-foreground">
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

  return (
    <SidebarProvider>
      <AppSidebar
        user={{
          name: user.name || user.fullName || "User",
          email: user.email,
        }}
      />
      <SidebarInset>
        <Header />
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">{children}</div>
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
