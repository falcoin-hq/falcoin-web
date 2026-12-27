import { LOGIN_PATH } from "@/lib/paths";

export function authCallbackUrl(path = LOGIN_PATH): string {
  return `${window.location.origin.replace(/\/+$/, "")}${path}`;
}
