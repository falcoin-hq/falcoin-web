/*
 * A stand-in for next/navigation. Tests mock the module with
 * navigationModule and read router.push and router.replace back.
 */
import { vi } from "vitest";

export const router = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

export const pathname = { current: "/home/" };

export const navigationModule = {
  useRouter: (): typeof router => router,
  usePathname: (): string => pathname.current,
  useParams: (): Record<string, string> => ({}),
};

export function resetNavigation(): void {
  for (const method of Object.values(router)) method.mockReset();
  pathname.current = "/home/";
}
