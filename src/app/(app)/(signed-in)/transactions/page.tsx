"use client";

import * as React from "react";
import Link from "next/link";
import { PencilIcon, PlusIcon, TagIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { ConfirmDelete } from "@/components/data/confirm-delete";
import { DataTable, SortableHead } from "@/components/data/data-table";
import { Money } from "@/components/data/money";
import { PageHeader } from "@/components/data/page-header";
import { SearchInput } from "@/components/data/search-input";
import { TransactionDialog } from "@/components/entities/transaction-dialog";
import { SelectControl } from "@/components/form/form-field";
import { Badge } from "@/components/ui/badge";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";
import { useList } from "@/hooks/use-list";
import { useRates } from "@/hooks/use-rates";
import { useRecord } from "@/hooks/use-record";
import { useTableControls } from "@/hooks/use-table-controls";
import { useUrlParam } from "@/hooks/use-url-param";
import { isManualAccount } from "@/lib/accounts";
import { useToastError } from "@/i18n/use-error-messages";
import { useFormat } from "@/i18n/use-format";
import { useTransactionTypeLabel } from "@/i18n/use-transaction-type-label";
import {
  fetchAccountCatalog,
  fetchAccounts,
  fetchTransactions,
  type Account,
  type TransactionRow,
} from "@/lib/queries";
import { transactionsRepository } from "@/lib/repositories";

type TransactionSortKey = "occurred_at" | "account" | "type";

const SORTERS: Record<
  TransactionSortKey,
  (row: TransactionRow) => string | null
> = {
  occurred_at: (row) => row.occurred_at,
  account: (row) => row.account.name,
  type: (row) => row.type_code,
};

const searchable = (row: TransactionRow) => [
  row.account.name,
  row.type_code,
  row.note,
  row.tx_hash,
  row.from_address,
  row.to_address,
  row.sent_currency?.key,
  row.sent_currency?.symbol,
  row.received_currency?.key,
  row.received_currency?.symbol,
];

export default function TransactionsPage() {
  const t = useTranslations("transactionsPage");
  const toastError = useToastError();
  const format = useFormat();
  const translateType = useTransactionTypeLabel();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [accountFilter, setAccountFilter] = useUrlParam("account");
  const [typeFilter, setTypeFilter] = React.useState("");

  const loadTransactions = React.useCallback(
    () =>
      userId
        ? fetchTransactions(userId)
        : Promise.resolve<TransactionRow[]>([]),
    [userId],
  );
  const loadAccounts = React.useCallback(
    () => (userId ? fetchAccounts(userId) : Promise.resolve<Account[]>([])),
    [userId],
  );
  const transactions = useList(loadTransactions);
  const accounts = useList(loadAccounts);
  const catalog = useRecord(fetchAccountCatalog);
  const rates = useRates();

  const rows = React.useMemo(
    () =>
      transactions.rows.filter(
        (row) =>
          (!accountFilter || row.account_id === accountFilter) &&
          (!typeFilter || row.type_code === typeFilter),
      ),
    [transactions.rows, accountFilter, typeFilter],
  );

  const { search, setSearch, sort, toggleSort, visibleRows } = useTableControls<
    TransactionRow,
    TransactionSortKey
  >(rows, {
    searchable,
    sorters: SORTERS,
    initialSort: { key: "occurred_at", direction: "desc" },
  });

  const typeLabel = (code: string) =>
    translateType(
      code,
      catalog.data?.transactionTypes.find((type) => type.code === code)
        ?.label ?? code,
    );
  const accountName = (id: string | null) =>
    id
      ? (accounts.rows.find((account) => account.id === id)?.name ?? null)
      : null;

  async function handleDelete(row: TransactionRow): Promise<boolean> {
    try {
      await transactionsRepository.remove(row.id);
      toast.success(t("deleted"));
      await transactions.refresh();
      return true;
    } catch (cause) {
      toastError("deleteTransaction", cause);
      return false;
    }
  }

  if (!userId) return null;

  const refresh = () => void transactions.refresh();

  return (
    <>
      <PageHeader title={t("title")} description={t("description")}>
        <TransactionDialog
          userId={userId}
          accounts={accounts.rows}
          catalog={catalog.data}
          mode="create"
          defaultAccountId={accountFilter || undefined}
          onSaved={refresh}
          triggerContent={
            <>
              <PlusIcon />
              {t("add")}
            </>
          }
        />
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("search")}
        />
        <div className="w-52">
          <SelectControl
            id="transaction-account-filter"
            value={accountFilter}
            onChange={setAccountFilter}
            placeholder={t("allAccounts")}
            options={[
              { value: "", label: t("allAccounts") },
              ...accounts.rows.map((account) => ({
                value: account.id,
                label: account.name,
              })),
            ]}
          />
        </div>
        <div className="w-52">
          <SelectControl
            id="transaction-type-filter"
            value={typeFilter}
            onChange={setTypeFilter}
            placeholder={t("allCategories")}
            options={[
              { value: "", label: t("allCategories") },
              ...(catalog.data?.transactionTypes ?? []).map((type) => ({
                value: type.code,
                label: translateType(type.code, type.label),
              })),
            ]}
          />
        </div>
      </div>

      <DataTable
        columnCount={7}
        loading={transactions.loading}
        error={transactions.error}
        isEmpty={visibleRows.length === 0}
        emptyMessage={
          transactions.rows.length === 0 ? t("empty") : t("noResult")
        }
        headers={
          <>
            <SortableHead
              label={t("date")}
              sortKey="occurred_at"
              sort={sort}
              onToggle={toggleSort}
            />
            <SortableHead
              label={t("account")}
              sortKey="account"
              sort={sort}
              onToggle={toggleSort}
            />
            <SortableHead
              label={t("category")}
              sortKey="type"
              sort={sort}
              onToggle={toggleSort}
            />
            <TableHead className="text-right">{t("sent")}</TableHead>
            <TableHead className="text-right">{t("received")}</TableHead>
            <TableHead className="text-right" title={t("feeTitle")}>
              {t("fee")}
            </TableHead>
            <TableHead className="w-28 text-right">{t("actions")}</TableHead>
          </>
        }
      >
        {visibleRows.map((row) => {
          const manual = isManualAccount(row.account);
          const counterparty = accountName(row.counterparty_account_id);

          return (
            <TableRow key={row.id}>
              <TableCell className="text-muted-foreground">
                {format.dateTime(row.occurred_at)}
              </TableCell>
              <TableCell>
                <Link
                  href={`/accounts/view/?id=${row.account_id}`}
                  className="underline-offset-4 hover:underline"
                >
                  {row.account.name}
                </Link>
                {counterparty ? (
                  <p className="text-xs text-muted-foreground">
                    ↔ {counterparty}
                  </p>
                ) : null}
              </TableCell>
              <TableCell>
                <Badge
                  variant={
                    row.type_code === "uncategorized" ? "outline" : "secondary"
                  }
                >
                  {typeLabel(row.type_code)}
                </Badge>
                {row.note ? (
                  <p
                    className="max-w-56 truncate text-xs text-muted-foreground"
                    title={row.note}
                  >
                    {row.note}
                  </p>
                ) : null}
              </TableCell>
              <TableCell className="text-right">
                <SideMoney
                  amount={row.sent_amount}
                  currency={row.sent_currency}
                  rates={rates}
                />
              </TableCell>
              <TableCell className="text-right">
                <SideMoney
                  amount={row.received_amount}
                  currency={row.received_currency}
                  rates={rates}
                />
              </TableCell>
              <TableCell className="text-right">
                <SideMoney
                  amount={row.fee_amount}
                  currency={row.fee_currency}
                  rates={rates}
                />
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <TransactionDialog
                    userId={userId}
                    accounts={accounts.rows}
                    catalog={catalog.data}
                    transaction={row}
                    mode={manual ? "edit" : "recategorize"}
                    onSaved={refresh}
                    triggerContent={manual ? <PencilIcon /> : <TagIcon />}
                    triggerProps={{
                      variant: "ghost",
                      size: "icon-sm",
                      "aria-label": manual ? t("editLabel") : t("recategorize"),
                      title: manual ? t("edit") : t("recategorize"),
                    }}
                  />
                  {manual ? (
                    <ConfirmDelete
                      label={t("thisTransaction")}
                      description={t("deleteDescription")}
                      onConfirm={() => handleDelete(row)}
                    />
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </DataTable>

      <p className="text-xs text-muted-foreground">{t("todayRates")}</p>
    </>
  );
}

function SideMoney({
  amount,
  currency,
  rates,
}: {
  amount: number | null;
  currency: TransactionRow["sent_currency"];
  rates: ReturnType<typeof useRates>;
}) {
  if (amount === null || !currency) {
    return <span className="text-muted-foreground/60">—</span>;
  }

  return (
    <Money
      amount={amount}
      currencyId={currency.id}
      currency={currency}
      base={rates.base}
      baseCurrency={rates.baseCurrency}
      rates={rates.rates}
      quotedAt={rates.quotedAt.get(currency.id)}
      staleAfter={rates.staleAfter.get(currency.id)}
      align="right"
    />
  );
}
