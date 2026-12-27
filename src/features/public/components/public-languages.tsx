import type * as React from "react";

import { type Locale, LOCALES } from "@/i18n/locales";

export type PublicLanguagesProps = {
  locale: Locale;
  label: string;
  names: Record<Locale, string>;
};

export function PublicLanguages({
  locale,
  label,
  names,
}: PublicLanguagesProps): React.JSX.Element {
  return (
    <nav aria-label={label} className="flex gap-1 text-sm">
      {LOCALES.map((option) => (
        <a
          key={option}
          href={`/${option}/`}
          hrefLang={option}
          lang={option}
          aria-current={option === locale ? "page" : undefined}
          className={
            option === locale
              ? "rounded-md bg-muted px-2 py-1 font-medium"
              : "rounded-md px-2 py-1 text-muted-foreground hover:text-foreground"
          }
        >
          {names[option]}
        </a>
      ))}
    </nav>
  );
}
