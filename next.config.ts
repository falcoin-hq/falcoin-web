import path from "node:path";
import { fileURLToPath } from "node:url";

import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  turbopack: { root: path.dirname(fileURLToPath(import.meta.url)) },
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

const withMdx = createMDX({
  macro: { include: ["src/features/docs/lib/source.ts"] },
});

export default createNextIntlPlugin("./src/i18n/request.ts")(
  withMdx(nextConfig),
);
