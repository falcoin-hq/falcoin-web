/*
 * Whether the tab is served by a developer machine, read from its hostname
 * since NODE_ENV is frozen into a static export at build time. Keep the list
 * in step with allowedDevOrigins in next.config.ts.
 */
const LOCAL_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "[::1]",
  "::1",
  "falcoin.local.net",
]);

export function isLocalHostname(hostname: string | null | undefined): boolean {
  return (
    hostname !== null && hostname !== undefined && LOCAL_HOSTNAMES.has(hostname)
  );
}

export function isLocalEnvironment(): boolean {
  if (typeof window === "undefined") return false;
  return isLocalHostname(window.location.hostname);
}
