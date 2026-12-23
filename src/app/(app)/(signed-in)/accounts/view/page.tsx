"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { BalanceCard } from "@/components/accounts/balance-cards";
import { RatesNotice } from "@/components/accounts/rates-notice";
import { ConfirmDelete } from "@/components/data/confirm-delete";
import { DataTable } from "@/components/data/data-table";
import { Money } from "@/components/data/money";
import { PageHeader } from "@/components/data/page-header";
import { AccountDialog } from "@/components/entities/account-dialog";
import {
  accountSource,
  accountValuation,
} from "@/components/entities/accounts-table";
import { AddressDialog } from "@/components/entities/address-dialog";
import { HoldingDialog } from "@/components/entities/holding-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";
import { useRates } from "@/hooks/use-rates";
import { useRecord } from "@/hooks/use-record";
import { useUrlParam } from "@/hooks/use-url-param";
import { useAccountLabels } from "@/i18n/use-account-labels";
import { useErrorMessage, useToastError } from "@/i18n/use-error-messages";
import { isManualAccount, shortenAddress } from "@/lib/accounts";
import {
  fetchAccount,
  fetchAccountCatalog,
  type Account,
  type Holding,
} from "@/lib/queries";
import { accountsRepository, holdingsRepository } from "@/lib/repositories";

export default function AccountPage() {
  const router = useRouter();
  const t = useTranslations("accountView");
  const labels = useAccountLabels();
  const toastError = useToastError();
  const describe = useErrorMessage();
  const { user } = useAuth();
  const [id] = useUrlParam("id");

  const load = React.useCallback(
    () => (id ? fetchAccount(id) : Promise.resolve(null)),
    [id],
  );
  const account = useRecord(load);
  const catalog = useRecord(fetchAccountCatalog);
  const {
    rates,
    base,
    baseCurrency,
    refreshed,
    quotedAt,
    staleAfter,
    loading: ratesLoading,
    error: ratesError,
  } = useRates();

  const data = account.data;
  const userId = user?.id ?? null;

  if (!userId) return null;

  if (!account.loading && !data) {
    return (
      <>
        <BackLink />
        <PageHeader
          title={t("notFound")}
          description={
            account.error ? describe(account.error) : t("notFoundDetail")
          }
        />
      </>
    );
  }

  const manual = data ? isManualAccount(data) : true;
  const valuation = data ? accountValuation(data, base, rates) : null;
  const source = data ? accountSource(data, catalog.data) : null;

  async function handleDeleteAccount(deleted: Account): Promise<boolean> {
    try {
      await accountsRepository.remove(deleted.id);
      toast.success(t("accountDeleted", { name: deleted.name }));
      router.push("/accounts/");
      return true;
    } catch (cause) {
      toastError("deleteAccount", cause);
      return false;
    }
  }

  async function handleDeleteHolding(holding: Holding): Promise<boolean> {
    try {
      await holdingsRepository.remove(holding.id);
      toast.success(t("assetDeleted"));
      await account.refresh();
      return true;
    } catch (cause) {
      toastError("deleteAsset", cause);
      return false;
    }
  }

  return (
    <>
      <BackLink />

      <PageHeader
        title={data?.name ?? ""}
        description={
          data
            ? [labels.ofAccount(data), source].filter(Boolean).join(" · ")
            : undefined
        }
      >
        {data ? (
          <>
            <AccountDialog
              userId={userId}
              catalog={catalog.data}
              account={data}
              onSaved={() => void account.refresh()}
              triggerContent={
                <>
                  <PencilIcon />
                  {t("rename")}
                </>
              }
              triggerProps={{ variant: "outline" }}
            />
            <ConfirmDelete
              label={data.name}
              description={t("deleteAccountDescription")}
              onConfirm={() => handleDeleteAccount(data)}
            />
          </>
        ) : null}
      </PageHeader>

      <BalanceCard
        label={t("value")}
        split={account.loading || ratesLoading ? null : valuation}
        base={baseCurrency}
        loading={account.loading || ratesLoading}
        emphasis
        footnote={
          valuation && valuation.unpriced.length > 0
            ? t("unpriced", { count: valuation.unpriced.length })
            : undefined
        }
      />

      <RatesNotice
        refreshed={refreshed}
        error={ratesError}
        loading={ratesLoading}
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>{t("assets")}</CardTitle>
          {data && manual && catalog.data ? (
            <HoldingDialog
              userId={userId}
              account={data}
              currencies={catalog.data.currencies}
              onSaved={() => void account.refresh()}
              triggerContent={
                <>
                  <PlusIcon />
                  {t("addAsset")}
                </>
              }
              triggerProps={{ size: "sm" }}
            />
          ) : null}
        </CardHeader>
        <CardContent>
          {data && !manual ? (
            <p className="mb-3 text-sm text-muted-foreground">
              {t("synchronised")}
            </p>
          ) : null}

          <DataTable
            columnCount={4}
            loading={account.loading}
            error={account.error}
            isEmpty={(data?.holdings.length ?? 0) === 0}
            emptyMessage={manual ? t("emptyManual") : t("emptySynchronised")}
            headers={
              <>
                <TableHead>{t("asset")}</TableHead>
                <TableHead>{t("liquidity")}</TableHead>
                <TableHead className="text-right">{t("assetValue")}</TableHead>
                <TableHead className="w-24 text-right">
                  {t("actions")}
                </TableHead>
              </>
            }
          >
            {(data?.holdings ?? []).map((holding) => (
              <HoldingRow
                key={holding.id}
                holding={holding}
                account={data as Account}
                manual={manual}
                userId={userId}
                currencies={catalog.data?.currencies ?? []}
                base={base}
                baseCurrency={baseCurrency}
                rates={rates}
                quotedAt={quotedAt.get(holding.currency_id)}
                staleAfter={staleAfter.get(holding.currency_id) ?? null}
                onChanged={() => void account.refresh()}
                onDelete={() => handleDeleteHolding(holding)}
              />
            ))}
          </DataTable>
        </CardContent>
      </Card>

      {data?.type === "crypto" ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{t("addresses")}</CardTitle>
            {catalog.data ? (
              <AddressDialog
                userId={userId}
                accounts={[data]}
                networks={catalog.data.networks}
                defaultAccountId={data.id}
                onSaved={() => void account.refresh()}
                triggerContent={
                  <>
                    <PlusIcon />
                    {t("addAddress")}
                  </>
                }
                triggerProps={{ size: "sm", variant: "outline" }}
              />
            ) : null}
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {data.addresses.length === 0 ? (
              <p className="text-muted-foreground">{t("noAddress")}</p>
            ) : (
              data.addresses.map((address) => (
                <div
                  key={address.id}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="font-mono text-xs" title={address.address}>
                    {shortenAddress(address.address, 10)}
                  </span>
                  <span className="text-muted-foreground">
                    {address.label ?? address.network_code}
                  </span>
                </div>
              ))
            )}
            <p className="pt-2">
              <Link
                href={`/transactions/?account=${data.id}`}
                className="text-sm underline-offset-4 hover:underline"
              >
                {t("seeTransactions")}
              </Link>
            </p>
          </CardContent>
        </Card>
      ) : data ? (
        <p className="text-sm">
          <Link
            href={`/transactions/?account=${data.id}`}
            className="underline-offset-4 hover:underline"
          >
            {t("seeTransactions")}
          </Link>
        </p>
      ) : null}
    </>
  );
}

function BackLink() {
  const t = useTranslations("accountView");

  return (
    <Link
      href="/accounts/"
      className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeftIcon className="size-4" />
      {t("back")}
    </Link>
  );
}

function HoldingRow({
  holding,
  account,
  manual,
  userId,
  currencies,
  base,
  baseCurrency,
  rates,
  quotedAt,
  staleAfter,
  onChanged,
  onDelete,
}: {
  holding: Holding;
  account: Account;
  manual: boolean;
  userId: string;
  currencies: React.ComponentProps<typeof HoldingDialog>["currencies"];
  base: number;
  baseCurrency: React.ComponentProps<typeof Money>["baseCurrency"];
  rates: React.ComponentProps<typeof Money>["rates"];
  quotedAt?: Date;
  staleAfter: Date | null;
  onChanged: () => void;
  onDelete: () => Promise<boolean>;
}) {
  const t = useTranslations("accountView");
  const label = holding.name ?? holding.currency.symbol;

  return (
    <TableRow>
      <TableCell className="font-medium">{label}</TableCell>
      <TableCell>
        {holding.is_liquid ? (
          <Badge variant="secondary">{t("liquid")}</Badge>
        ) : (
          <Badge variant="outline">{t("nonLiquid")}</Badge>
        )}
      </TableCell>
      <TableCell className="text-right">
        <Money
          amount={holding.amount}
          currencyId={holding.currency_id}
          currency={holding.currency}
          base={base}
          baseCurrency={baseCurrency}
          rates={rates}
          quotedAt={quotedAt}
          staleAfter={staleAfter}
          align="right"
        />
      </TableCell>
      <TableCell>
        <div className="flex items-center justify-end gap-1">
          {manual ? (
            <>
              <HoldingDialog
                userId={userId}
                account={account}
                currencies={currencies}
                holding={holding}
                onSaved={onChanged}
                triggerContent={<PencilIcon />}
                triggerProps={{
                  variant: "ghost",
                  size: "icon-sm",
                  "aria-label": t("editAsset", { name: label }),
                }}
              />
              <ConfirmDelete
                label={label}
                description={t("deleteAssetDescription")}
                onConfirm={onDelete}
              />
            </>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  );
}
