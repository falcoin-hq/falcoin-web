"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { DocsHeaderLink } from "@/components/docs/docs-header-link";
import { AccountMenu } from "@/components/layout/account-menu";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { NavLink } from "@/components/layout/nav-link";
import { HOME_PATH } from "@/lib/paths";

export type AppShellProps = { children: React.ReactNode };

export function AppShell({ children }: AppShellProps): React.JSX.Element {
  const t = useTranslations("layout");

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b bg-background/95 px-4 backdrop-blur">
        <Link
          href={HOME_PATH}
          className="font-heading text-sm font-semibold tracking-tight"
        >
          Falcoin
        </Link>

        <nav
          className="flex items-center gap-1 md:hidden"
          aria-label={t("mainNavigation")}
        >
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} isCompact />
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <DocsHeaderLink />
          <AccountMenu />
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-52 shrink-0 border-r p-3 md:block">
          <nav className="flex flex-col gap-1" aria-label={t("mainNavigation")}>
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.href} item={item} />
            ))}
          </nav>
        </aside>

        <main className="flex-1 space-y-6 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
