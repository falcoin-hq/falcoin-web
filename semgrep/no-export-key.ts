export async function leak(key: CryptoKey): Promise<unknown> {
  // ruleid: no-export-key
  const raw = await crypto.subtle.exportKey("raw", key);
  // ruleid: no-export-key
  const { exportKey } = crypto.subtle;
  // ok: no-export-key
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(1));
  return [raw, exportKey, digest];
}
