"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type * as React from "react";

import type { NavItem } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

export type NavLinkProps = {
  item: NavItem;
  isCompact?: boolean;
};

export function NavLink({
  item,
  isCompact = false,
}: NavLinkProps): React.JSX.Element {
  const t = useTranslations("layout.nav");
  const pathname = usePathname();
  const isActive = `${pathname.replace(/\/+$/, "")}/`.startsWith(item.href);
  const Icon = item.icon;
  const label = t(item.label);

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      title={label}
      className={cn(
        "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors",
        isActive
          ? "bg-muted font-medium text-foreground"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
      )}
    >
      <Icon className="size-4" />
      <span className={cn(isCompact && "sr-only")}>{label}</span>
    </Link>
  );
}
