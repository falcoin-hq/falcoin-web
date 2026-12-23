"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Loader2Icon } from "lucide-react";

import { GoogleIcon } from "@/components/auth/google-icon";
import { Button } from "@/components/ui/button";
import { useToastError } from "@/i18n/use-error-messages";
import { writeLastAuthMethod } from "@/lib/auth/last-method";
import { authCallbackUrl } from "@/lib/site-url";
import { getSupabase } from "@/lib/supabase";

export function GoogleSignIn({
  returnTo,
  variant = "outline",
}: {
  returnTo?: string;
  variant?: "default" | "outline";
}) {
  const t = useTranslations("auth.google");
  const toastError = useToastError();
  const [pending, setPending] = React.useState(false);

  async function signIn() {
    setPending(true);
    try {
      writeLastAuthMethod("google");

      const { error } = await getSupabase().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: authCallbackUrl(returnTo),
          queryParams: { prompt: "select_account" },
        },
      });

      if (error) throw error;
    } catch (error) {
      setPending(false);
      toastError("signIn", error);
    }
  }

  return (
    <Button
      variant={variant}
      size="lg"
      className="w-full justify-center"
      onClick={() => void signIn()}
      disabled={pending}
    >
      {pending ? (
        <Loader2Icon className="animate-spin" />
      ) : (
        <GoogleIcon className="size-4" />
      )}
      {t("continue")}
    </Button>
  );
}
