"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowLeftRightIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MapPinIcon,
  UserIcon,
  WalletIcon,
} from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type NavLabel = "home" | "accounts" | "addresses" | "transactions";

type NavItem = {
  href: string;
  label: NavLabel;
  icon: React.ComponentType<{ className?: string }>;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/home/", label: "home", icon: LayoutDashboardIcon },
  { href: "/accounts/", label: "accounts", icon: WalletIcon },
  { href: "/addresses/", label: "addresses", icon: MapPinIcon },
  { href: "/transactions/", label: "transactions", icon: ArrowLeftRightIcon },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations("layout");
  const { user, profile, role, signOut } = useAuth();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b bg-background/95 px-4 backdrop-blur">
        <Link
          href="/home/"
          className="font-heading text-sm font-semibold tracking-tight"
        >
          Falcoin
        </Link>

        <nav
          className="flex items-center gap-1 md:hidden"
          aria-label={t("mainNavigation")}
        >
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} compact />
          ))}
        </nav>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="sm" />}
            aria-label={t("accountMenu")}
          >
            <span className="max-w-40 truncate">
              {profile?.username ?? user?.email ?? t("account")}
            </span>
            {role ? (
              <Badge variant="secondary">{t(`roles.${role}`)}</Badge>
            ) : null}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="truncate">
                {user?.email}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                nativeButton={false}
                render={<Link href="/settings/" />}
              >
                <UserIcon />
                {t("settings")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void signOut()}>
                <LogOutIcon />
                {t("signOut")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <LanguageSwitcher className="px-1.5 py-1" />
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-52 shrink-0 border-r p-3 md:block">
          <nav className="flex flex-col gap-1" aria-label={t("mainNavigation")}>
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} />
            ))}
          </nav>
        </aside>

        <main className="flex-1 space-y-6 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

function NavLink({
  item,
  pathname,
  compact = false,
}: {
  item: NavItem;
  pathname: string;
  compact?: boolean;
}) {
  const t = useTranslations("layout.nav");
  const active = `${pathname.replace(/\/+$/, "")}/`.startsWith(item.href);
  const Icon = item.icon;
  const label = t(item.label);

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={label}
      className={cn(
        "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors",
        active
          ? "bg-muted font-medium text-foreground"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
      )}
    >
      <Icon className="size-4" />
      <span className={cn(compact && "sr-only")}>{label}</span>
    </Link>
  );
}
