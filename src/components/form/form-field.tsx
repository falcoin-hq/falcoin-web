"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function FormField({
  label,
  htmlFor,
  error,
  message,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  message?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {message || error ? (
        <p className="text-xs text-destructive" role="alert">
          {message ?? <ValidationMessage issue={error!} />}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

type ValidationKey = Parameters<
  ReturnType<typeof useTranslations<"validation">>
>[0];

function ValidationMessage({ issue }: { issue: string }) {
  const t = useTranslations("validation");
  const [key, value = ""] = issue.split(":") as [ValidationKey, string?];

  return t.has(key) ? t(key, { value } as never) : t("invalid");
}

export function selectedValueOrEmpty(next: string | null): string {
  return next ?? "";
}

export type SelectOption = {
  value: string;
  label: string;
};

export function SelectControl({
  id,
  value,
  onChange,
  options,
  placeholder,
  invalid,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
}) {
  const t = useTranslations("common");

  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => onChange(selectedValueOrEmpty(next))}
      disabled={disabled}
    >
      <SelectTrigger id={id} className="w-full" aria-invalid={invalid}>
        <SelectValue placeholder={placeholder ?? t("select")} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
