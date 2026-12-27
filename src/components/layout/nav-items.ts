import { LayoutDashboardIcon, type LucideIcon } from "lucide-react";

import { HOME_PATH } from "@/lib/paths";

export type NavItem = {
  href: string;
  label: "home";
  icon: LucideIcon;
};

export const NAV_ITEMS: readonly NavItem[] = [
  { href: HOME_PATH, label: "home", icon: LayoutDashboardIcon },
];
