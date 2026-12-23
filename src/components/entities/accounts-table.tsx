"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { DataTable, SortableHead } from "@/components/data/data-table";
import { Badge } from "@/components/ui/badge";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";
import type { SortState } from "@/hooks/use-table-controls";
import { useAccountLabels } from "@/i18n/use-account-labels";
import { useFormat } from "@/i18n/use-format";
import { shortenAddress, type CurrencyLike } from "@/lib/accounts";
import type { Account, AccountCatalog } from "@/lib/queries";
import { valueHoldings, type Rates } from "@/lib/valuation";

export type AccountSortKey = "name" | "type" | "value" | "created_at";

export function accountSource(
  account: Account,
  catalog: AccountCatalog | null,
): string | null {
  if (account.source === "exchange" && account.exchange_code) {
    return (
      catalog?.exchanges.find(
        (exchange) => exchange.code === account.exchange_code,
      )?.name ?? account.exchange_code
    );
  }

  if (account.source === "onchain" && account.network_code) {
    const network =
      catalog?.networks.find((entry) => entry.code === account.network_code)
        ?.name ?? account.network_code;
    const address = account.addresses[0]?.address;

    return address ? `${network} · ${shortenAddress(address)}` : network;
  }

  return null;
}

export function accountValuation(account: Account, base: number, rates: Rates) {
  return valueHoldings(account.holdings, () => account.type, base, rates);
}

type AccountTypeLabel = (account: {
  type: string;
  source: string | null;
}) => string;

export function accountSorters(
  base: number,
  rates: Rates,
  typeLabel: AccountTypeLabel,
): Record<
  AccountSortKey,
  (row: Account) => string | number | null | undefined
> {
  return {
    name: (row) => row.name,
    type: (row) => typeLabel(row),
    value: (row) => accountValuation(row, base, rates).total,
    created_at: (row) => row.created_at,
  };
}

export const accountSearchableValues = (
  row: Account,
  typeLabel: AccountTypeLabel,
) => [
  row.name,
  typeLabel(row),
  row.exchange_code,
  row.network_code,
  ...row.holdings.flatMap((holding) => [
    holding.name,
    holding.currency.key,
    holding.currency.symbol,
    holding.currency.name,
  ]),
  ...row.addresses.map((address) => address.address),
];

export function AccountsTable({
  rows,
  loading,
  error,
  emptyMessage,
  sort,
  onToggleSort,
  catalog,
  base,
  baseCurrency,
  rates,
  renderActions,
}: {
  rows: Account[];
  loading: boolean;
  error: unknown;
  emptyMessage: string;
  sort: SortState<AccountSortKey>;
  onToggleSort: (key: AccountSortKey) => void;
  catalog: AccountCatalog | null;
  base: number;
  baseCurrency: CurrencyLike | null;
  rates: Rates;
  renderActions: (account: Account) => React.ReactNode;
}) {
  const t = useTranslations("accountsTable");
  const labels = useAccountLabels();
  const format = useFormat();

  return (
    <DataTable
      columnCount={6}
      loading={loading}
      error={error}
      isEmpty={rows.length === 0}
      emptyMessage={emptyMessage}
      headers={
        <>
          <SortableHead
            label={t("name")}
            sortKey="name"
            sort={sort}
            onToggle={onToggleSort}
          />
          <SortableHead
            label={t("type")}
            sortKey="type"
            sort={sort}
            onToggle={onToggleSort}
          />
          <TableHead>{t("assets")}</TableHead>
          <SortableHead
            label={t("value")}
            sortKey="value"
            sort={sort}
            onToggle={onToggleSort}
            className="text-right"
          />
          <SortableHead
            label={t("added")}
            sortKey="created_at"
            sort={sort}
            onToggle={onToggleSort}
          />
          <TableHead className="w-24 text-right">{t("actions")}</TableHead>
        </>
      }
    >
      {rows.map((account) => {
        const source = accountSource(account, catalog);
        const valuation = accountValuation(account, base, rates);
        const count = account.holdings.length;

        return (
          <TableRow key={account.id}>
            <TableCell>
              <Link
                href={`/accounts/view?id=${account.id}`}
                className="font-medium underline-offset-4 hover:underline"
              >
                {account.name}
              </Link>
              {source ? (
                <p
                  className="font-mono text-xs text-muted-foreground"
                  title={account.addresses[0]?.address}
                >
                  {source}
                </p>
              ) : null}
            </TableCell>
            <TableCell>
              <Badge variant="secondary">{labels.ofAccount(account)}</Badge>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {count === 0
                ? account.source === "exchange" || account.source === "onchain"
                  ? t("notSynced")
                  : t("empty")
                : holdingsSummary(account)}
            </TableCell>
            <TableCell className="text-right">
              {count === 0 ? (
                <span className="text-muted-foreground/60">—</span>
              ) : (
                <span className="inline-flex flex-col items-end leading-tight">
                  <span className="font-medium tabular-nums">
                    {format.money(valuation.total, baseCurrency)}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {valuation.nonLiquid > 0
                      ? t("liquidPart", {
                          amount: format.money(valuation.liquid, baseCurrency),
                        })
                      : t("allLiquid")}
                    {valuation.unpriced.length > 0
                      ? t("withoutRate", { count: valuation.unpriced.length })
                      : ""}
                  </span>
                </span>
              )}
            </TableCell>
            <TableCell className="text-muted-foreground">
              {format.dateTime(account.created_at)}
            </TableCell>
            <TableCell>
              <div className="flex items-center justify-end gap-1">
                {renderActions(account)}
              </div>
            </TableCell>
          </TableRow>
        );
      })}
    </DataTable>
  );
}

export function holdingsSummary(account: Account): string {
  const names = account.holdings.map(
    (holding) => holding.name ?? holding.currency.key,
  );
  const unique = [...new Set(names)];
  const shown = unique.slice(0, 3).join(", ");

  return unique.length > 3 ? `${shown} +${unique.length - 3}` : shown;
}
