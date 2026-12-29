import type { MetadataRoute } from "next";

import { LOCALES } from "@/i18n/locales";
import { publicPageLanguages, publicPageUrl } from "@/i18n/public-page";

export function buildSitemap(paths: readonly string[]): MetadataRoute.Sitemap {
  return paths.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: publicPageUrl(locale, path),
      alternates: { languages: publicPageLanguages(path) },
    })),
  );
}
