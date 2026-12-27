"use client";

import { LogOutIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { SETTINGS_PATH } from "@/lib/paths";

export function AccountMenu(): React.JSX.Element {
  const t = useTranslations("layout");
  const { user, profile, role, signOut } = useAuth();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="sm" />}
        aria-label={t("accountMenu")}
      >
        <span className="max-w-40 truncate">
          {profile?.username ?? user?.email ?? t("account")}
        </span>
        {role ? <Badge variant="secondary">{t(`roles.${role}`)}</Badge> : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">
            {user?.email}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            nativeButton={false}
            render={<Link href={SETTINGS_PATH} />}
          >
            <UserIcon />
            {t("settings")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => void signOut()}>
            <LogOutIcon />
            {t("signOut")}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <LanguageSwitcher className="px-1.5 py-1" />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
