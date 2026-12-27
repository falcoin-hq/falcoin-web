/*
 * Where the app is published and where its source lives. The public pages
 * need absolute URLs for their language links and the sitemap.
 */
export const SITE_ORIGIN = "https://v3.falcoin.app";

export const SOURCE_REPOSITORY_URL =
  "https://github.com/falcoin-hq/falcoin-web";

const COMMIT_SHA = /^[0-9a-f]{40}$/;

export function sourceCodeUrl(commit: string | undefined): string {
  return commit !== undefined && COMMIT_SHA.test(commit)
    ? `${SOURCE_REPOSITORY_URL}/tree/${commit}`
    : SOURCE_REPOSITORY_URL;
}

export function deployedSourceCodeUrl(): string {
  return sourceCodeUrl(process.env.WORKERS_CI_COMMIT_SHA);
}
