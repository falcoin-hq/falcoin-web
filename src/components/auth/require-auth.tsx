/*
 * The client-side guard of the signed-in pages. A static export has no
 * middleware, so this is where a visitor without a session is sent to /login,
 * along with a password recovery or an unanswered second factor. It hides the
 * interface only; the data is protected by RLS.
 */
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { TriangleAlertIcon } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { Spinner } from "@/components/spinner";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const {
    loading,
    session,
    configError,
    passwordRecovery,
    mfaChallengeRequired,
  } = useAuth();
  const router = useRouter();
  const t = useTranslations("requireAuth");

  const sendToLogin =
    !loading &&
    !configError &&
    (!session || passwordRecovery || mfaChallengeRequired);

  React.useEffect(() => {
    if (sendToLogin) {
      router.replace("/login");
    }
  }, [sendToLogin, router]);

  if (configError) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 px-6 text-center">
        <TriangleAlertIcon className="size-6 text-destructive" aria-hidden />
        <h1 className="text-base font-medium">{t("configMissing")}</h1>
        <p className="max-w-md text-sm text-muted-foreground">{configError}</p>
      </div>
    );
  }

  if (loading) {
    return <Spinner />;
  }

  if (!session || passwordRecovery || mfaChallengeRequired) {
    return <Spinner />;
  }

  return <>{children}</>;
}
