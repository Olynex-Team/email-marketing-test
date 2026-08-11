# Next.js Frontend Standards

Version: 1.0 (MVP)

---

# Purpose

This document defines the Next.js frontend architecture standards for the Email
Marketing Platform.

All frontend implementations must follow these patterns to ensure
production-grade performance, proper SSR/CSR boundaries, and optimal caching.

These rules are derived from the patterns established in the
olynex-portfolio-redesign project and adapted for this monorepo architecture.

---

# Rendering Strategy

## Default: Server Components

Every page and layout is a **Server Component** by default.

Never add `'use client'` to a page or layout file unless absolutely necessary.

If a page needs client-side interactivity:

- Extract the interactive part into a **separate client component**.
- Import that client component from the server page.
- The page itself remains a Server Component.

## When to use `'use client'`

Only mark a component as `'use client'` when it:

- Uses React hooks (`useState`, `useEffect`, `useRef`, etc.)
- Uses browser-only APIs (`window`, `document`, `localStorage`)
- Needs event handlers (`onClick`, `onChange`, etc.)
- Uses context providers that require client-side state

## Never use `'use client'` on

- `app/layout.tsx` (root layout)
- `app/(dashboard)/layout.tsx` (dashboard layout)
- `app/(dashboard)/*/page.tsx` (any page file)
- `loading.tsx` files
- `error.tsx` files

---

# Data Fetching

## Server-Side Data Fetching (Preferred)

All data fetching should happen on the server whenever possible.

### Pattern: Async Server Component Page

```tsx
// app/(dashboard)/dashboard/page.tsx — NO 'use client'
import { fetchDashboardData } from "@/lib/api/server";

export default async function DashboardPage() {
  const data = await fetchDashboardData();
  return <DashboardView data={data} />;
}
```

### Pattern: Server-Side API Calls

Create a dedicated server-side API utility that calls the NestJS backend using
`fetch` with proper caching:

```tsx
// lib/api/server.ts — runs on the server only
import { cookies } from "next/headers";

const API_URL = process.env.API_URL || "http://localhost:4000/api/v1";

export async function serverFetch<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("session_token")?.value;

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(sessionToken && { Cookie: `session_token=${sessionToken}` }),
      ...options.headers,
    },
  });

  if (!res.ok) {
    throw new Error(`API Error: ${res.status}`);
  }

  const json = await res.json();
  return json.data ?? json;
}
```

### Caching Rules

- Use `next: { revalidate: 60 }` for dashboard summary data (revalidate every 60
  seconds).
- Use `next: { revalidate: 0 }` or `cache: 'no-store'` for data that must always
  be fresh (e.g., current user session).
- Use `next: { tags: ['campaigns'] }` for tag-based revalidation after
  mutations.
- Call `revalidateTag('campaigns')` or `revalidatePath('/dashboard')` after
  server actions that mutate data.

## Client-Side Data Fetching (Only When Necessary)

Use client-side fetching only for:

- Real-time updates (polling, WebSocket)
- User-triggered searches with debounce
- Infinite scroll / load more
- Optimistic UI updates

For these cases, use the existing `lib/api.ts` client utility with
`'use client'` components.

---

# Authentication Guard

## Pattern: Server-Side Auth Guard

Authentication checks must happen on the server using an async component
wrapper, never with `useEffect` in the layout.

```tsx
// app/(dashboard)/layout.tsx — NO 'use client'
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SidebarProvider, SidebarInset } from "@repo/ui/components/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Header } from "@/components/layout/header";

function DashboardLoading() {
  return (
    <div className="flex h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-2">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-base font-medium text-muted-foreground">
          Loading...
        </p>
      </div>
    </div>
  );
}

async function AuthGuard({ children }: { children: React.ReactNode }) {
  const user = await serverFetch("/auth/me").catch(() => null);
  if (!user) redirect("/login");
  return <>{children}</>;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <AuthGuard>
        <SidebarProvider>
          <AppSidebar />
          <SidebarInset>
            <Header />
            <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
              {children}
            </div>
          </SidebarInset>
        </SidebarProvider>
      </AuthGuard>
    </Suspense>
  );
}
```

---

# Loading States

## Use `loading.tsx` Files

Every route segment should have a `loading.tsx` file that provides an instant
loading skeleton.

```tsx
// app/(dashboard)/dashboard/loading.tsx — NO 'use client'
import { Skeleton } from "@repo/ui/components/skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}
```

## Suspense Boundaries

Use `<Suspense>` to wrap async sub-sections within a page for progressive
rendering:

```tsx
export default async function DashboardPage() {
  return (
    <div className="space-y-6">
      <Suspense fallback={<StatsLoading />}>
        <DashboardStats />
      </Suspense>
      <div className="grid gap-6 lg:grid-cols-2">
        <Suspense fallback={<CardLoading title="Recent Campaigns" />}>
          <RecentCampaigns />
        </Suspense>
        <Suspense fallback={<CardLoading title="Recent Contacts" />}>
          <RecentContacts />
        </Suspense>
      </div>
    </div>
  );
}
```

---

# Component Architecture

## File Organization

```
components/
  layout/              # Layout components (sidebar, header, nav)
    app-sidebar.tsx     # 'use client' — uses useSidebar hook
    header.tsx          # 'use client' — uses useTheme, usePathname
    nav-group.tsx       # 'use client' — uses usePathname
    nav-user.tsx        # 'use client' — uses dropdown interactions
  dashboard/           # Dashboard-specific components
    summary-cards.tsx   # Server Component — receives data as props
    recent-campaigns.tsx # Server Component — receives data as props
    recent-contacts.tsx # Server Component — receives data as props
    quick-actions.tsx   # Server Component — static links
  providers/           # Client context providers
    ThemeProvider.tsx   # 'use client' — wraps next-themes
  ui/                  # Shared shadcn overrides (if needed)
```

## Server Component Rules

- Receive data via props.
- Do not use hooks.
- Do not use event handlers.
- Can be `async` to fetch their own data.
- Can import and render client components.

## Client Component Rules

- Marked with `'use client'` at the top.
- Keep as small as possible.
- Push client boundaries down — never up.
- Interactive wrappers around server content.

---

# Route Structure

```
app/
  layout.tsx                          # Root — Server Component
  page.tsx                            # Redirect to /dashboard
  (auth)/
    login/page.tsx                    # Server Component (form is a client component)
    register/page.tsx
    forgot-password/page.tsx
    reset-password/page.tsx
    verify-email/page.tsx
  (dashboard)/
    layout.tsx                        # Server Component — auth guard + sidebar
    dashboard/
      page.tsx                        # Server Component — async data fetch
      loading.tsx                     # Server Component — skeleton
    audience/
      contacts/page.tsx
      lists/page.tsx
      segments/page.tsx
      tags/page.tsx
    campaigns/page.tsx
    templates/page.tsx
    editor/page.tsx
    automation/page.tsx
    reports/page.tsx
    inbox-tracker/page.tsx
    settings/page.tsx
```

---

# Mutation Patterns

## Server Actions (Preferred)

For form submissions and mutations, use Next.js Server Actions:

```tsx
// actions/campaign.ts
"use server";

import { revalidatePath } from "next/cache";

export async function createCampaign(formData: FormData) {
  // Call NestJS API
  const res = await fetch(`${API_URL}/campaigns`, {
    method: "POST",
    body: JSON.stringify(Object.fromEntries(formData)),
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) throw new Error("Failed to create campaign");

  revalidatePath("/dashboard");
  revalidatePath("/campaigns");
}
```

## Client-Side Mutations (When Necessary)

For mutations that require optimistic updates or complex client-side state:

```tsx
"use client";

import { apiFetch } from "@/lib/api";

export function DeleteButton({ id }: { id: string }) {
  const handleDelete = async () => {
    await apiFetch(`/campaigns/${id}`, { method: "DELETE" });
    // Use router.refresh() to re-fetch server component data
    router.refresh();
  };

  return <Button onClick={handleDelete}>Delete</Button>;
}
```

---

# Performance Checklist

- [ ] Pages are Server Components by default.
- [ ] `'use client'` is only on leaf interactive components.
- [ ] Data fetching happens on the server.
- [ ] `loading.tsx` exists for every route segment.
- [ ] `Suspense` boundaries wrap async sub-sections.
- [ ] API responses use proper cache headers / revalidation.
- [ ] Mutations call `revalidatePath` or `revalidateTag`.
- [ ] Images use `next/image` with proper `sizes`.
- [ ] Fonts use `next/font`.
- [ ] No `useEffect` for data fetching in production pages.

---

End of Document
