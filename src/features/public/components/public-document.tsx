import type * as React from "react";

import { Markdown } from "@/features/public/components/markdown";
import {
  type PublicDoc,
  readPublicDoc,
} from "@/features/public/lib/public-docs";
import type { Locale } from "@/i18n/locales";

export type PublicDocumentProps = { locale: Locale; doc: PublicDoc };

export async function PublicDocument({
  locale,
  doc,
}: PublicDocumentProps): Promise<React.JSX.Element> {
  return <Markdown source={await readPublicDoc(locale, doc)} />;
}
