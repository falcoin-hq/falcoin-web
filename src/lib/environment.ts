/*
 * Whether the tab is served by a developer machine, read from its hostname
 * since NODE_ENV is frozen into a static export at build time. Only
 * localhost counts: it is the one local hostname WebAuthn accepts.
 */
const LOCAL_HOSTNAMES = new Set(["localhost", "[::1]", "::1"]);

export function isLocalHostname(hostname: string | null | undefined): boolean {
  return (
    hostname !== null && hostname !== undefined && LOCAL_HOSTNAMES.has(hostname)
  );
}

export function isLocalEnvironment(): boolean {
  if (typeof window === "undefined") return false;
  return isLocalHostname(window.location.hostname);
}
