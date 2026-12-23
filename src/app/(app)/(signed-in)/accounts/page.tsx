"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PencilIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { BalanceCards } from "@/components/accounts/balance-cards";
import { RatesNotice } from "@/components/accounts/rates-notice";
import { ConfirmDelete } from "@/components/data/confirm-delete";
import { ErrorBanner } from "@/components/data/error-banner";
import { PageHeader } from "@/components/data/page-header";
import { SearchInput } from "@/components/data/search-input";
import { AccountDialog } from "@/components/entities/account-dialog";
import {
  AccountsTable,
  accountSearchableValues,
  accountSorters,
  type AccountSortKey,
} from "@/components/entities/accounts-table";
import { useList } from "@/hooks/use-list";
import { useRates } from "@/hooks/use-rates";
import { useRecord } from "@/hooks/use-record";
import { useTableControls } from "@/hooks/use-table-controls";
import { useAccountLabels } from "@/i18n/use-account-labels";
import { useToastError } from "@/i18n/use-error-messages";
import {
  fetchAccountCatalog,
  fetchAccounts,
  type Account,
} from "@/lib/queries";
import { accountsRepository } from "@/lib/repositories";
import { valueHoldings } from "@/lib/valuation";

export default function AccountsPage() {
  const router = useRouter();
  const t = useTranslations("accountsPage");
  const labels = useAccountLabels();
  const toastError = useToastError();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const load = React.useCallback(
    () => (userId ? fetchAccounts(userId) : Promise.resolve<Account[]>([])),
    [userId],
  );
  const accounts = useList(load);
  const catalog = useRecord(fetchAccountCatalog);
  const {
    rates,
    base,
    baseCurrency,
    refreshed,
    loading: ratesLoading,
    error: ratesError,
  } = useRates();

  const sorters = React.useMemo(
    () => accountSorters(base, rates, labels.ofAccount),
    [base, rates, labels],
  );

  const { search, setSearch, sort, toggleSort, visibleRows } = useTableControls<
    Account,
    AccountSortKey
  >(accounts.rows, {
    searchable: (row) => accountSearchableValues(row, labels.ofAccount),
    sorters,
    initialSort: { key: "created_at", direction: "asc" },
  });

  const valuation = React.useMemo(() => {
    const typeById = new Map(
      accounts.rows.map((account) => [account.id, account.type]),
    );
    return valueHoldings(
      accounts.rows.flatMap((account) => account.holdings),
      (id) => typeById.get(id),
      base,
      rates,
    );
  }, [accounts.rows, base, rates]);

  async function handleDelete(account: Account): Promise<boolean> {
    try {
      await accountsRepository.remove(account.id);
      toast.success(t("deleted", { name: account.name }));
      await accounts.refresh();
      return true;
    } catch (cause) {
      toastError("deleteAccount", cause);
      return false;
    }
  }

  if (!userId) return null;

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description", {
          currency: baseCurrency?.key ?? "",
        })}
      >
        <AccountDialog
          userId={userId}
          catalog={catalog.data}
          onSaved={(id) => router.push(`/accounts/view?id=${id}`)}
          triggerContent={
            <>
              <PlusIcon />
              {t("add")}
            </>
          }
        />
      </PageHeader>

      <ErrorBanner error={catalog.error} />

      <BalanceCards
        valuation={accounts.loading || ratesLoading ? null : valuation}
        base={baseCurrency}
        loading={accounts.loading || ratesLoading}
      />

      <RatesNotice
        refreshed={refreshed}
        error={ratesError}
        loading={ratesLoading}
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder={t("search")}
      />

      <AccountsTable
        rows={visibleRows}
        loading={accounts.loading}
        error={accounts.error}
        emptyMessage={accounts.rows.length === 0 ? t("empty") : t("noResult")}
        sort={sort}
        onToggleSort={toggleSort}
        catalog={catalog.data}
        base={base}
        baseCurrency={baseCurrency}
        rates={rates}
        renderActions={(account) => (
          <>
            <AccountDialog
              userId={userId}
              catalog={catalog.data}
              account={account}
              onSaved={() => void accounts.refresh()}
              triggerContent={<PencilIcon />}
              triggerProps={{
                variant: "ghost",
                size: "icon-sm",
                "aria-label": t("rename", { name: account.name }),
              }}
            />
            <ConfirmDelete
              label={account.name}
              description={t("deleteDescription")}
              onConfirm={() => handleDelete(account)}
            />
          </>
        )}
      />
    </>
  );
}
