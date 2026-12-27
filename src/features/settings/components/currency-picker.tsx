"use client";

import { Combobox } from "@base-ui/react/combobox";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import {
  type Currency,
  currencyLabel,
  matchesCurrency,
} from "@/features/settings/lib/currencies";

const LIMIT = 50;

const INPUT_CLASS =
  "h-8 w-full rounded-lg border border-input bg-transparent py-2 pr-8 pl-2.5 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30";

const ITEM_CLASS =
  "relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground";

export type CurrencyPickerProps = {
  id: string;
  value: string;
  onChange: (id: string) => void;
  currencies: Currency[];
  isInvalid: boolean;
};

export function CurrencyPicker({
  id,
  value,
  onChange,
  currencies,
  isInvalid,
}: CurrencyPickerProps): React.JSX.Element {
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
      itemToStringLabel={currencyLabel}
      itemToStringValue={(currency) => String(currency.id)}
      isItemEqualToValue={(item, current) => item.id === current.id}
      filter={matchesCurrency}
      limit={LIMIT}
      autoHighlight
    >
      <div className="relative">
        <Combobox.Input
          id={id}
          placeholder={t("placeholder")}
          aria-invalid={isInvalid}
          className={INPUT_CLASS}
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
                  className={ITEM_CLASS}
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
