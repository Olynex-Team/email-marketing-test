import React, { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AppSidebar } from '../../components/layout/app-sidebar';
import { Header } from '../../components/layout/Header';
import { serverFetch } from '../../lib/api/server';
import { SidebarProvider, SidebarInset } from '@repo/ui/components/sidebar';

// User type returned by the auth API
interface AuthUser {
  id: string;
  fullName: string;
  email: string;
}

// Loading fallback shown while the async auth guard resolves
function DashboardLoading() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-2">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm font-medium text-muted-foreground">
          Verifying session...
        </p>
      </div>
    </div>
  );
}

/**
 * Server-side authentication guard.
 *
 * SECURITY: This runs on the server during SSR. The session token
 * is read from HttpOnly cookies via `next/headers` and forwarded
 * to the NestJS API. If the session is invalid or expired, the user
 * is redirected to /login before any dashboard HTML is rendered.
 *
 * This is more secure than client-side guards because:
 * 1. No dashboard content is ever sent to unauthenticated users
 * 2. The redirect happens at the server level (HTTP 307)
 * 3. The session token never appears in client JavaScript
 */
async function AuthGuard({ children }: { children: React.ReactNode }) {
  let user: AuthUser | null = null;

  try {
    user = await serverFetch<AuthUser>('/auth/me', {
      cache: 'no-store', // Always check fresh session — never cache auth
    });
  } catch {
    redirect('/login');
  }

  if (!user) {
    redirect('/login');
  }

  // Pass user data down via a wrapper that child client components can consume
  return (
    <SidebarProvider>
      <AppSidebar
        user={{
          name: user.fullName || 'Unknown',
          email: user.email,
        }}
      />
      <SidebarInset>
        <Header />
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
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

