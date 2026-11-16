'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Settings, Search, Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { SidebarTrigger } from '@repo/ui/components/sidebar';
import { Separator } from '@repo/ui/components/separator';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@repo/ui/components/breadcrumb';

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  audience: 'Audience',
  contacts: 'Contacts',
  lists: 'Lists',
  segments: 'Segments',
  tags: 'Tags',
  suppressions: 'Suppressions',
  import: 'Import Contacts',
  forms: 'Web Forms',
  'landing-pages': 'Landing Pages',
  campaigns: 'Campaigns',
  'transactional-history': 'Transactional History',
  templates: 'Templates',
  automation: 'Automation',
  reports: 'Reports',
  settings: 'Settings',
  domains: 'Domains',
  'email-providers': 'Email Providers',
  providers: 'Email Providers',
  'sender-identities': 'Sender Identities',
  identities: 'Sender Identities',
  'api-keys': 'API Keys',
  webhooks: 'Webhooks',
  team: 'Team & Members',
  billing: 'Billing & Plan',
  profile: 'Profile',
  wizard: 'Campaign Wizard',
  builder: 'Visual Studio',
  new: 'New',
  edit: 'Edit',
  preview: 'Preview',
};

function formatSegment(segment: string): string {
  if (SEGMENT_LABELS[segment]) {
    return SEGMENT_LABELS[segment];
  }
  const looksLikeId =
    /^[0-9a-f]{8,}$/i.test(segment) ||
    /^c[a-z0-9]{12,}$/i.test(segment) ||
    /^[0-9a-f]{8}-[0-9a-f-]{12,}$/i.test(segment);
  if (looksLikeId) {
    return 'Details';
  }
  return segment.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/audience/contacts?search=${encodeURIComponent(q)}`);
  };

  const segments = (pathname || '').split('/').filter(Boolean);
  const crumbs =
    segments.length === 0
      ? [{ label: 'Dashboard', href: '/dashboard', isNonClickable: false }]
      : segments.map((seg, index) => ({
          label: formatSegment(seg),
          href: `/${segments.slice(0, index + 1).join('/')}`,
          isNonClickable: seg === 'audience',
        }));

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur-sm transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger
          className="-ml-1"
          aria-label="Toggle navigation sidebar"
        />
        <Separator orientation="vertical" className="mr-1.5 h-4" />
        <Breadcrumb className="text-sm">
          <BreadcrumbList className="text-sm">
            {crumbs.map((crumb, index) => {
              const isLast = index === crumbs.length - 1;
              return (
                <React.Fragment key={crumb.href}>
                  <BreadcrumbItem className="max-w-45 truncate">
                    {isLast ? (
                      <BreadcrumbPage className="truncate font-medium">
                        {crumb.label}
                      </BreadcrumbPage>
                    ) : crumb.isNonClickable ? (
                      <span className="truncate text-muted-foreground">
                        {crumb.label}
                      </span>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link href={crumb.href} className="truncate">
                          {crumb.label}
                        </Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                  {!isLast && <BreadcrumbSeparator />}
                </React.Fragment>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex items-center gap-2">
        <form
          onSubmit={handleSearch}
          className="relative hidden md:flex items-center"
        >
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search contacts..."
            aria-label="Search contacts"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="h-9 w-55 lg:w-70 rounded-md border-border bg-muted/40 pl-9 text-sm placeholder:text-muted-foreground focus-visible:bg-background"
          />
        </form>

        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Toggle color theme"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          title="Toggle color theme"
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle color theme</span>
        </Button>

        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Workspace settings"
          asChild
        >
          <Link href="/settings" title="Workspace Settings">
            <Settings className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </header>
  );
}
