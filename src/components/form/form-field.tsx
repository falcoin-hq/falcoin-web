import type * as React from "react";

import { FieldNote } from "@/components/form/field-note";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export type FormFieldProps = {
  label: string;
  htmlFor: string;
  error?: string | undefined;
  message?: string | null | undefined;
  hint?: string | undefined;
  className?: string;
  children: React.ReactNode;
};

export function FormField({
  label,
  htmlFor,
  error,
  message,
  hint,
  className,
  children,
}: FormFieldProps): React.JSX.Element {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      <FieldNote error={error} message={message} hint={hint} />
    </div>
  );
}
