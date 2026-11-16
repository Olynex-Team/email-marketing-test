"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, type LucideIcon } from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@repo/ui/components/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@repo/ui/components/sidebar";

export interface NavItem {
  name: string;
  href?: string;
  icon: LucideIcon;
  exactMatch?: boolean;
  children?: {
    name: string;
    href: string;
    exactMatch?: boolean;
  }[];
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

function isRouteActive(
  pathname: string | null,
  href?: string,
  exactMatch?: boolean,
): boolean {
  if (!pathname || !href || href === "#") return false;
  if (pathname === href) return true;
  if (exactMatch || href === "/dashboard" || href === "/settings") {
    return false;
  }
  return pathname.startsWith(`${href}/`);
}

function CollapsibleNavItem({
  item,
  pathname,
}: {
  item: NavItem;
  pathname: string | null;
}) {
  const isChildActive = Boolean(
    item.children?.some((child) =>
      isRouteActive(pathname, child.href, child.exactMatch),
    ),
  );
  const isActive =
    isRouteActive(pathname, item.href, item.exactMatch) || isChildActive;

  const [open, setOpen] = React.useState(isActive);

  React.useEffect(() => {
    if (isActive) {
      setOpen(true);
    }
  }, [isActive]);

  return (
    <Collapsible
      asChild
      open={open}
      onOpenChange={setOpen}
      className="group/collapsible"
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.name} isActive={isActive}>
            {item.icon && <item.icon />}
            <span>{item.name}</span>
            <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {item.children?.map((subItem) => {
              const subActive = isRouteActive(
                pathname,
                subItem.href,
                subItem.exactMatch,
              );
              return (
                <SidebarMenuSubItem key={subItem.href}>
                  <SidebarMenuSubButton asChild isActive={subActive}>
                    <Link href={subItem.href}>
                      <span>{subItem.name}</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              );
            })}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

export function NavGroup({
  items,
  label = "Platform",
}: {
  items: NavItem[];
  label?: string;
}) {
  const pathname = usePathname();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          if (item.children && item.children.length > 0) {
            return (
              <CollapsibleNavItem
                key={item.name}
                item={item}
                pathname={pathname}
              />
            );
          }

          const active = isRouteActive(pathname, item.href, item.exactMatch);

          return (
            <SidebarMenuItem key={item.name}>
              <SidebarMenuButton
                asChild
                isActive={active}
                tooltip={item.name}
              >
                <Link href={item.href || "#"}>
                  {item.icon && <item.icon />}
                  <span>{item.name}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
