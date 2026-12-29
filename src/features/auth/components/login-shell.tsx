import type * as React from "react";

import { DocsHeaderLink } from "@/components/docs/docs-header-link";
import { LanguageSwitcher } from "@/components/layout/language-switcher";

export type LoginShellProps = { children: React.ReactNode };

export function LoginShell({ children }: LoginShellProps): React.JSX.Element {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 py-10">
      {children}
      <div className="flex items-center gap-1">
        <DocsHeaderLink />
        <LanguageSwitcher />
      </div>
    </div>
  );
}
