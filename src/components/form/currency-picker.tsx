"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Combobox } from "@base-ui/react/combobox";
import { CheckIcon, ChevronDownIcon } from "lucide-react";

import { currencyLabel } from "@/lib/currencies";
import type { Currency } from "@/lib/queries";
import { cn } from "@/lib/utils";

const LIMIT = 50;

export function matchesCurrency(currency: Currency, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle === "") return true;

  return [currency.symbol, currency.name, currency.key].some((value) =>
    value.toLowerCase().includes(needle),
  );
}

export function CurrencyPicker({
  id,
  value,
  onChange,
  currencies,
  invalid,
  disabled,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (id: string) => void;
  currencies: Currency[];
  invalid?: boolean;
  disabled?: boolean;
  placeholder?: string;
}) {
  const t = useTranslations("currencyPicker");
  const selected = React.useMemo(
    () => currencies.find((currency) => String(currency.id) === value) ?? null,
    [currencies, value],
  );

  return (
    <Combobox.Root<Currency>
      items={currencies}
      value={selected}
      onValueChange={(next) => onChange(next ? String(next.id) : "")}
      itemToStringLabel={(currency) => currencyLabel(currency)}
      itemToStringValue={(currency) => String(currency.id)}
      isItemEqualToValue={(item, current) => item.id === current.id}
      filter={(currency, query) => matchesCurrency(currency, query)}
      limit={LIMIT}
      disabled={disabled}
      autoHighlight
    >
      <div className="relative">
        <Combobox.Input
          id={id}
          placeholder={placeholder ?? t("placeholder")}
          aria-invalid={invalid}
          className={cn(
            "h-8 w-full rounded-lg border border-input bg-transparent py-2 pr-8 pl-2.5 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30",
          )}
        />
        <Combobox.Trigger
          aria-label={t("show")}
          className="absolute inset-y-0 right-0 flex items-center pr-2 text-muted-foreground"
        >
          <ChevronDownIcon className="size-4" />
        </Combobox.Trigger>
      </div>

      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4} className="isolate z-50">
          <Combobox.Popup className="max-h-72 w-(--anchor-width) min-w-56 overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10">
            <Combobox.Empty className="px-2 py-1.5 text-sm text-muted-foreground empty:hidden">
              {t("empty")}
            </Combobox.Empty>
            <Combobox.List>
              {(currency: Currency) => (
                <Combobox.Item
                  key={currency.id}
                  value={currency}
                  className="relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  <span className="truncate">{currencyLabel(currency)}</span>
                  {currency.delisted_at ? (
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                      {t("delisted")}
                    </span>
                  ) : null}
                  <Combobox.ItemIndicator className="absolute right-2 flex items-center">
                    <CheckIcon className="size-4" />
                  </Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
