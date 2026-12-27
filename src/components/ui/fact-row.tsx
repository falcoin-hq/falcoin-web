import type * as React from "react";

import { displayText } from "@/lib/format";

export type FactRowProps = {
  label: string;
  value: string | null | undefined;
};

export function FactRow({ label, value }: FactRowProps): React.JSX.Element {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="truncate font-medium">{displayText(value)}</span>
    </div>
  );
}
