"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/features/auth/components/choice-group";
import { FunnelHeading } from "@/features/auth/components/funnel-heading";
import type { Answers } from "@/features/auth/lib/sign-up-steps";

export type QuestionsStepProps = {
  answers: Answers;
  onChange: (answers: Answers) => void;
  onNext: () => void;
};

function walletAnswerOf(hasWallet: boolean | null): "yes" | "no" | null {
  if (hasWallet === null) return null;
  return hasWallet ? "yes" : "no";
}

export function QuestionsStep({
  answers,
  onChange,
  onNext,
}: QuestionsStepProps): React.JSX.Element {
  const t = useTranslations("start.questions");

  return (
    <>
      <FunnelHeading title={t("title")} lead={t("lead")} />

      <ChoiceGroup
        legend={t("priority.question")}
        options={[
          {
            value: "simplicity",
            label: t("priority.simplicity"),
            hint: t("priority.simplicityHint"),
          },
          {
            value: "privacy",
            label: t("priority.privacy"),
            hint: t("priority.privacyHint"),
          },
        ]}
        selected={answers.priority}
        onSelect={(priority) => onChange({ ...answers, priority })}
      />

      <ChoiceGroup
        legend={t("wallet.question")}
        options={[
          { value: "yes", label: t("wallet.yes"), hint: t("wallet.yesHint") },
          { value: "no", label: t("wallet.no"), hint: t("wallet.noHint") },
        ]}
        selected={walletAnswerOf(answers.hasWallet)}
        onSelect={(value) =>
          onChange({ ...answers, hasWallet: value === "yes" })
        }
      />

      <p className="text-xs text-muted-foreground">{t("neverStored")}</p>

      <Button size="lg" onClick={onNext}>
        {t("next")}
      </Button>
    </>
  );
}
