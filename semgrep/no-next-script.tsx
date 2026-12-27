// ruleid: no-next-script
import Script from "next/script";
// ok: no-next-script
import Link from "next/link";

export async function load(): Promise<unknown> {
  // ruleid: no-next-script
  return import("next/script");
}

export function Page(): React.JSX.Element {
  return (
    <>
      <Script src="/a.js" />
      <Link href="/">home</Link>
    </>
  );
}
