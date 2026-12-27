import type { MetadataRoute } from "next";

import { LOCALES } from "@/i18n/locales";
import {
  PUBLIC_PAGE_PATHS,
  publicPageLanguages,
  publicPageUrl,
} from "@/i18n/public-page";

export function buildSitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGE_PATHS.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: publicPageUrl(locale, path),
      alternates: { languages: publicPageLanguages(path) },
    })),
  );
}
