import type { MetadataRoute } from "next";

import { buildSitemap } from "@/features/public/lib/sitemap";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap();
}
