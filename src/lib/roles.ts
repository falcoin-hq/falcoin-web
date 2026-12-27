export const APP_ROLES = ["member", "admin", "superadmin"] as const;

export type AppRole = (typeof APP_ROLES)[number];

export function rankOf(role: string | null | undefined): number {
  return APP_ROLES.findIndex((candidate) => candidate === role);
}

export function hasRoleAtLeast(
  role: string | null | undefined,
  required: AppRole,
): boolean {
  return rankOf(role) >= rankOf(required);
}
