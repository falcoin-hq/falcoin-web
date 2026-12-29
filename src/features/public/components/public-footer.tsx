import Link from "next/link";
import type * as React from "react";

import type { Locale } from "@/i18n/locales";
import { LOGIN_PATH, START_PATH } from "@/lib/paths";

type PublicFooterLabels = {
  footer: string;
  start: string;
  signIn: string;
  security: string;
  privacy: string;
  sourceCode: string;
};

export type PublicFooterProps = {
  locale: Locale;
  labels: PublicFooterLabels;
  sourceCodeUrl: string;
};

export function PublicFooter({
  locale,
  labels,
  sourceCodeUrl,
}: PublicFooterProps): React.JSX.Element {
  return (
    <footer className="border-t px-4 py-6 text-sm text-muted-foreground">
      <nav
        aria-label={labels.footer}
        className="mx-auto flex max-w-3xl flex-wrap gap-4"
      >
        <Link href={START_PATH}>{labels.start}</Link>
        <Link href={LOGIN_PATH}>{labels.signIn}</Link>
        <Link href={`/${locale}/docs/security/`}>{labels.security}</Link>
        <Link href={`/${locale}/docs/privacy/`}>{labels.privacy}</Link>
        <a href={sourceCodeUrl}>{labels.sourceCode}</a>
      </nav>
    </footer>
  );
}
