export function run(code: string): unknown {
  // ruleid: no-eval
  eval(code);
  // ruleid: no-eval
  const compiled = new Function("a", code);
  // ruleid: no-eval
  setTimeout("tick()", 10);
  // ok: no-eval
  setTimeout(() => compiled(), 10);
  // ok: no-eval
  return JSON.parse(code);
}
