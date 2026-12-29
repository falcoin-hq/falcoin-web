/*
 * The search index of the documentation, exported once at build time to
 * /docs-search and searched in the browser, so that no query ever
 * leaves the reader's device.
 */
import { createFromSource } from "fumadocs-core/search/server";

import { source } from "@/features/docs/lib/source";

export const docsSearch = createFromSource(source);
