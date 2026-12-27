"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormField } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { updateUsername } from "@/features/settings/lib/repositories";
import {
  profileFormSchema,
  type ProfileFormValues,
} from "@/features/settings/lib/schemas";
import { useAuth } from "@/hooks/use-auth";
import { useToastError } from "@/i18n/use-toast-error";
import type { Profile } from "@/lib/profile";

export type ProfileCardProps = { profile: Profile };

export function ProfileCard({ profile }: ProfileCardProps): React.JSX.Element {
  const t = useTranslations("settings.profile");
  const fields = useTranslations("profile");
  const toastError = useToastError();
  const { refreshProfile } = useAuth();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { username: profile.username },
  });

  React.useEffect(() => {
    reset({ username: profile.username });
  }, [profile.username, reset]);

  async function handleValid(values: ProfileFormValues): Promise<void> {
    try {
      await updateUsername(profile.id, values);
      toast.success(t("updated"));
      refreshProfile();
    } catch (error) {
      toastError("saveProfile", error);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          id="settings-profile"
          onSubmit={handleSubmit(handleValid)}
          className="space-y-4"
          noValidate
        >
          <FormField
            label={fields("username")}
            htmlFor="settings-username"
            error={errors.username?.message}
            hint={fields("usernameHint")}
          >
            <Input
              id="settings-username"
              autoComplete="username"
              spellCheck={false}
              aria-invalid={Boolean(errors.username)}
              {...register("username")}
            />
          </FormField>
        </form>
      </CardContent>
      <CardFooter className="justify-end">
        <Button
          type="submit"
          form="settings-profile"
          disabled={isSubmitting || !isDirty}
        >
          {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
          {t("save")}
        </Button>
      </CardFooter>
    </Card>
  );
}
