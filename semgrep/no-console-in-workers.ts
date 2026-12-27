export function handle(message: unknown): unknown {
  // ruleid: no-console-in-workers
  console.log(message);
  // ruleid: no-console-in-workers
  console.error("failed", message);
  // ok: no-console-in-workers
  return { ok: false };
}
