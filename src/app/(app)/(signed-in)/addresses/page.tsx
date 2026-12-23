"use client";

import * as React from "react";
import Link from "next/link";
import { CopyIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { ConfirmDelete } from "@/components/data/confirm-delete";
import { DataTable, SortableHead } from "@/components/data/data-table";
import { PageHeader } from "@/components/data/page-header";
import { SearchInput } from "@/components/data/search-input";
import { AddressDialog } from "@/components/entities/address-dialog";
import { SelectControl } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";
import { useList } from "@/hooks/use-list";
import { useRecord } from "@/hooks/use-record";
import { useTableControls } from "@/hooks/use-table-controls";
import { shortenAddress } from "@/lib/accounts";
import { useToastError } from "@/i18n/use-error-messages";
import { useFormat } from "@/i18n/use-format";
import {
  fetchAccountCatalog,
  fetchAccounts,
  fetchAddresses,
  type Account,
  type AddressRow,
} from "@/lib/queries";
import { addressesRepository } from "@/lib/repositories";

type AddressSortKey = "address" | "network" | "account" | "created_at";

const SORTERS: Record<AddressSortKey, (row: AddressRow) => string | null> = {
  address: (row) => row.address,
  network: (row) => row.network_code,
  account: (row) => row.account.name,
  created_at: (row) => row.created_at,
};

const searchable = (row: AddressRow) => [
  row.address,
  row.label,
  row.network_code,
  row.account.name,
];

export default function AddressesPage() {
  const t = useTranslations("addressesPage");
  const toastError = useToastError();
  const format = useFormat();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const loadAddresses = React.useCallback(
    () => (userId ? fetchAddresses(userId) : Promise.resolve<AddressRow[]>([])),
    [userId],
  );
  const loadAccounts = React.useCallback(
    () => (userId ? fetchAccounts(userId) : Promise.resolve<Account[]>([])),
    [userId],
  );
  const addresses = useList(loadAddresses);
  const accounts = useList(loadAccounts);
  const catalog = useRecord(fetchAccountCatalog);
  const [network, setNetwork] = React.useState("");

  const rows = React.useMemo(
    () =>
      network
        ? addresses.rows.filter((row) => row.network_code === network)
        : addresses.rows,
    [addresses.rows, network],
  );

  const { search, setSearch, sort, toggleSort, visibleRows } = useTableControls<
    AddressRow,
    AddressSortKey
  >(rows, {
    searchable,
    sorters: SORTERS,
    initialSort: { key: "created_at", direction: "desc" },
  });

  const perAccount = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of addresses.rows) {
      counts.set(row.account_id, (counts.get(row.account_id) ?? 0) + 1);
    }
    return counts;
  }, [addresses.rows]);

  const networkName = (code: string) =>
    catalog.data?.networks.find((entry) => entry.code === code)?.name ?? code;

  async function handleDelete(row: AddressRow): Promise<boolean> {
    try {
      await addressesRepository.remove(row.id);
      toast.success(t("deleted"));
      await addresses.refresh();
      return true;
    } catch (cause) {
      toastError("deleteAddress", cause);
      return false;
    }
  }

  async function copy(address: string) {
    try {
      await navigator.clipboard.writeText(address);
      toast.success(t("copied"));
    } catch (cause) {
      toastError("copyAddress", cause);
    }
  }

  if (!userId) return null;

  const refreshAll = () => {
    void addresses.refresh();
    void accounts.refresh();
  };

  return (
    <>
      <PageHeader title={t("title")} description={t("description")}>
        {catalog.data ? (
          <AddressDialog
            userId={userId}
            accounts={accounts.rows}
            networks={catalog.data.networks}
            onSaved={refreshAll}
            triggerContent={
              <>
                <PlusIcon />
                {t("add")}
              </>
            }
          />
        ) : null}
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("search")}
        />
        <div className="w-48">
          <SelectControl
            id="address-network-filter"
            value={network}
            onChange={setNetwork}
            placeholder={t("allNetworks")}
            options={[
              { value: "", label: t("allNetworks") },
              ...(catalog.data?.networks ?? []).map((entry) => ({
                value: entry.code,
                label: entry.name,
              })),
            ]}
          />
        </div>
      </div>

      <DataTable
        columnCount={5}
        loading={addresses.loading}
        error={addresses.error}
        isEmpty={visibleRows.length === 0}
        emptyMessage={addresses.rows.length === 0 ? t("empty") : t("noResult")}
        headers={
          <>
            <SortableHead
              label={t("address")}
              sortKey="address"
              sort={sort}
              onToggle={toggleSort}
            />
            <SortableHead
              label={t("network")}
              sortKey="network"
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
              label={t("added")}
              sortKey="created_at"
              sort={sort}
              onToggle={toggleSort}
            />
            <TableHead className="w-32 text-right">{t("actions")}</TableHead>
          </>
        }
      >
        {visibleRows.map((row) => {
          const lastOfWallet =
            row.account.source === "onchain" &&
            perAccount.get(row.account_id) === 1;

          return (
            <TableRow key={row.id}>
              <TableCell>
                <span className="font-mono text-xs" title={row.address}>
                  {shortenAddress(row.address, 10)}
                </span>
                {row.label ? (
                  <p className="text-xs text-muted-foreground">{row.label}</p>
                ) : null}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {networkName(row.network_code)}
              </TableCell>
              <TableCell>
                <Link
                  href={`/accounts/view?id=${row.account_id}`}
                  className="underline-offset-4 hover:underline"
                >
                  {row.account.name}
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {format.dateTime(row.created_at)}
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("copy")}
                    title={t("copy")}
                    onClick={() => void copy(row.address)}
                  >
                    <CopyIcon />
                  </Button>
                  {catalog.data ? (
                    <AddressDialog
                      userId={userId}
                      accounts={accounts.rows}
                      networks={catalog.data.networks}
                      address={row}
                      onSaved={refreshAll}
                      triggerContent={<PencilIcon />}
                      triggerProps={{
                        variant: "ghost",
                        size: "icon-sm",
                        "aria-label": t("editLabel"),
                      }}
                    />
                  ) : null}
                  <ConfirmDelete
                    label={t("thisAddress")}
                    description={t("deleteDescription")}
                    onConfirm={() => handleDelete(row)}
                    disabled={lastOfWallet}
                    disabledReason={t("walletKeepsAddress")}
                  />
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </DataTable>
    </>
  );
}
