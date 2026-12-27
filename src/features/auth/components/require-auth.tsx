/*
 * The client-side guard of the signed-in pages. A static export has no
 * middleware, so this is where a visitor without a session is sent to /login,
 * along with a password recovery or an unanswered second factor. It hides the
 * interface only; the data is protected by RLS.
 */
"use client";

import { TriangleAlertIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";

import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/hooks/use-auth";
import { LOGIN_PATH } from "@/lib/paths";

export type RequireAuthProps = { children: React.ReactNode };

export function RequireAuth({ children }: RequireAuthProps): React.JSX.Element {
  const {
    isLoading,
    session,
    configError,
    isPasswordRecovery,
    isMfaChallengeRequired,
  } = useAuth();
  const router = useRouter();
  const t = useTranslations("requireAuth");

  const isAllowed =
    Boolean(session) && !isPasswordRecovery && !isMfaChallengeRequired;
  const shouldSendToLogin = !isLoading && !configError && !isAllowed;

  React.useEffect(() => {
    if (shouldSendToLogin) router.replace(LOGIN_PATH);
  }, [shouldSendToLogin, router]);

  if (configError) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 px-6 text-center">
        <TriangleAlertIcon className="size-6 text-destructive" aria-hidden />
        <h1 className="text-base font-medium">{t("configMissing")}</h1>
        <p className="max-w-md text-sm text-muted-foreground">{configError}</p>
      </div>
    );
  }

  if (isLoading || !isAllowed) return <Spinner />;

  return <>{children}</>;
}
