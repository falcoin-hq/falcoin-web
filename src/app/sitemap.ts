import type { MetadataRoute } from "next";

import { listDocsPaths } from "@/features/docs/lib/docs-route";
import { buildSitemap } from "@/features/public/lib/sitemap";
import { PUBLIC_PAGE_PATHS } from "@/i18n/public-page";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap([...PUBLIC_PAGE_PATHS, ...listDocsPaths()]);
}
