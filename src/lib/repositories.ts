/*
 * Every write the app makes. The forms' "empty string means NULL" convention
 * is applied here and nowhere else, and anything needing a privileged key is
 * an Edge Function call: a static export has no server to hide one in.
 */
import { getSupabase } from "@/lib/supabase";
import { normalizeAddress } from "@/lib/accounts";
import {
  emptyToNull,
  parseAmount,
  type AccountFormValues,
  type AddressFormValues,
  type HoldingFormValues,
  type ProfileFormValues,
  type RecategorizeFormValues,
  type TransactionFormValues,
} from "@/lib/schemas";

async function describeFunctionError(error: unknown): Promise<Error> {
  const context = (error as { context?: unknown }).context;

  if (context instanceof Response) {
    const body = await context
      .clone()
      .text()
      .catch(() => "");

    let payload: unknown = null;
    try {
      payload = body ? JSON.parse(body) : null;
    } catch {
      payload = null;
    }

    const message = (payload as { error?: unknown } | null)?.error;
    if (typeof message === "string") return new Error(message);

    console.error("[app] an Edge Function did not answer as expected:", {
      url: context.url,
      status: context.status,
      statusText: context.statusText,
      body: body.slice(0, 1000),
    });

    return new Error("The service is unavailable. Try again in a moment.");
  }

  return error instanceof Error ? error : new Error(String(error));
}

export const profilesRepository = {
  async setCountry(userId: string, code: string): Promise<void> {
    const { error } = await getSupabase()
      .from("profiles")
      .update({ last_country: code })
      .eq("id", userId);

    if (error) throw error;
  },

  async deleteOwnAccount(username: string): Promise<void> {
    const { error } = await getSupabase().functions.invoke("delete-account", {
      body: { username: username.trim() },
    });

    if (error) throw await describeFunctionError(error);
  },

  async eraseOwnData(): Promise<void> {
    const { error } = await getSupabase().functions.invoke(
      "erase-account-data",
      {
        body: {},
      },
    );

    if (error) throw await describeFunctionError(error);
  },

  async setBaseCurrency(userId: string, currencyId: number): Promise<void> {
    const { error } = await getSupabase()
      .from("profiles")
      .update({ base_currency_id: currencyId })
      .eq("id", userId);

    if (error) throw error;
  },

  async markMfaPrompted(userId: string): Promise<void> {
    const { error } = await getSupabase()
      .from("profiles")
      .update({ mfa_prompted_at: new Date().toISOString() })
      .eq("id", userId);

    if (error) throw error;
  },

  async update(id: string, values: ProfileFormValues): Promise<void> {
    const { error } = await getSupabase()
      .from("profiles")
      .update({
        username: values.username.trim(),
      })
      .eq("id", id);

    if (error) throw error;
  },
};

export const accountsRepository = {
  async create(userId: string, values: AccountFormValues): Promise<string> {
    const supabase = getSupabase();
    const crypto = values.type === "crypto";

    const { data, error } = await supabase
      .from("accounts")
      .insert({
        user_id: userId,
        name: values.name.trim(),
        type: values.type,
        source: crypto ? values.source : null,
        exchange_code:
          crypto && values.source === "exchange" ? values.exchange_code : null,
        network_code:
          crypto && values.source === "onchain" ? values.network_code : null,
      })
      .select("id")
      .single();

    if (error) throw error;

    if (!crypto || values.source !== "onchain") return data.id;

    const { error: addressError } = await supabase.from("addresses").insert({
      user_id: userId,
      account_id: data.id,
      network_code: values.network_code,
      address: normalizeAddress(values.network_code, values.address),
    });

    if (addressError) {
      await supabase.from("accounts").delete().eq("id", data.id);
      throw addressError;
    }

    return data.id;
  },

  async rename(id: string, name: string): Promise<void> {
    const { error } = await getSupabase()
      .from("accounts")
      .update({ name: name.trim() })
      .eq("id", id);

    if (error) throw error;
  },

  async remove(id: string): Promise<void> {
    const { error } = await getSupabase()
      .from("accounts")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },
};

function holdingColumns(values: HoldingFormValues) {
  return {
    name: emptyToNull(values.name),
    currency_id: Number(values.currency_id),
    amount: parseAmount(values.amount),
    is_liquid: values.is_liquid,
  };
}

export const holdingsRepository = {
  async create(
    userId: string,
    accountId: string,
    values: HoldingFormValues,
  ): Promise<void> {
    const { error } = await getSupabase()
      .from("holdings")
      .insert({
        user_id: userId,
        account_id: accountId,
        ...holdingColumns(values),
      });

    if (error) throw error;
  },

  async update(id: string, values: HoldingFormValues): Promise<void> {
    const { error } = await getSupabase()
      .from("holdings")
      .update(holdingColumns(values))
      .eq("id", id);

    if (error) throw error;
  },

  async remove(id: string): Promise<void> {
    const { error } = await getSupabase()
      .from("holdings")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },
};

export const addressesRepository = {
  async create(userId: string, values: AddressFormValues): Promise<void> {
    const { error } = await getSupabase()
      .from("addresses")
      .insert({
        user_id: userId,
        account_id: values.account_id,
        network_code: values.network_code,
        address: normalizeAddress(values.network_code, values.address),
        label: emptyToNull(values.label),
      });

    if (error) throw error;
  },

  async relabel(id: string, label: string): Promise<void> {
    const { error } = await getSupabase()
      .from("addresses")
      .update({ label: emptyToNull(label) })
      .eq("id", id);

    if (error) throw error;
  },

  async remove(id: string): Promise<void> {
    const { error } = await getSupabase()
      .from("addresses")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },
};

function side(amount: string, currency: string) {
  return amount.trim() === ""
    ? { amount: null, currency: null }
    : { amount: parseAmount(amount), currency: Number(currency) };
}

function transactionColumns(values: TransactionFormValues) {
  const sent = side(values.sent_amount, values.sent_currency_id);
  const received = side(values.received_amount, values.received_currency_id);
  const fee = side(values.fee_amount, values.fee_currency_id);

  return {
    account_id: values.account_id,
    type_code: values.type_code,
    occurred_at: new Date(values.occurred_at).toISOString(),
    sent_amount: sent.amount,
    sent_currency_id: sent.currency,
    received_amount: received.amount,
    received_currency_id: received.currency,
    fee_amount: fee.amount,
    fee_currency_id: fee.currency,
    counterparty_account_id: emptyToNull(values.counterparty_account_id),
    note: emptyToNull(values.note),
  };
}

export const transactionsRepository = {
  async create(userId: string, values: TransactionFormValues): Promise<void> {
    const { error } = await getSupabase()
      .from("transactions")
      .insert({ user_id: userId, ...transactionColumns(values) });

    if (error) throw error;
  },

  async update(id: string, values: TransactionFormValues): Promise<void> {
    const { error } = await getSupabase()
      .from("transactions")
      .update(transactionColumns(values))
      .eq("id", id);

    if (error) throw error;
  },

  async recategorize(
    id: string,
    values: RecategorizeFormValues,
  ): Promise<void> {
    const { error } = await getSupabase()
      .from("transactions")
      .update({
        type_code: values.type_code,
        counterparty_account_id: emptyToNull(values.counterparty_account_id),
        note: emptyToNull(values.note),
      })
      .eq("id", id);

    if (error) throw error;
  },

  async remove(id: string): Promise<void> {
    const { error } = await getSupabase()
      .from("transactions")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },
};
