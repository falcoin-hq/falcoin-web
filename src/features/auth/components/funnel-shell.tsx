import type * as React from "react";

import { DocsHeaderLink } from "@/components/docs/docs-header-link";
import { LanguageSwitcher } from "@/components/layout/language-switcher";

export type FunnelShellProps = { children: React.ReactNode };

export function FunnelShell({ children }: FunnelShellProps): React.JSX.Element {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between gap-4 px-4 py-3">
        <span className="font-heading text-sm font-semibold tracking-tight">
          Falcoin
        </span>
        <div className="flex items-center gap-1">
          <DocsHeaderLink />
          <LanguageSwitcher />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-6 px-4 pb-16">
        {children}
      </main>
    </div>
  );
}
