import type * as React from "react";

import { cn } from "@/lib/utils";

type ChoiceOption<Value extends string> = {
  value: Value;
  label: string;
  hint: string;
};

export type ChoiceGroupProps<Value extends string> = {
  legend: string;
  options: ChoiceOption<Value>[];
  selected: Value | null;
  onSelect: (value: Value) => void;
};

export function ChoiceGroup<Value extends string>({
  legend,
  options,
  selected,
  onSelect,
}: ChoiceGroupProps<Value>): React.JSX.Element {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected === option.value}
            onClick={() => onSelect(option.value)}
            className={cn(
              "flex flex-col gap-0.5 rounded-lg border p-3 text-left text-sm transition-colors",
              selected === option.value
                ? "border-primary bg-primary/5"
                : "hover:bg-muted/60",
            )}
          >
            <span className="font-medium">{option.label}</span>
            <span className="text-xs text-muted-foreground">{option.hint}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
