import { afterEach, describe, expect, it, vi } from "vitest";

import {
  accountsRepository,
  addressesRepository,
  holdingsRepository,
  profilesRepository,
  transactionsRepository,
} from "@/lib/repositories";
import type { TransactionFormValues } from "@/lib/schemas";
import {
  fakeSupabase,
  hasStep,
  queries,
  queriesOn,
  respond,
  type Query,
} from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

const refused = { data: null, error: new Error("refused") };

const sent = (query: Query) => {
  const step =
    hasStep(query, "insert") ?? hasStep(query, "update") ?? undefined;
  return step?.[1];
};

afterEach(() => {
  vi.restoreAllMocks();
});

const TRANSACTION: TransactionFormValues = {
  account_id: "account-1",
  type_code: "uncategorized",
  occurred_at: "2026-09-26T14:30",
  sent_amount: "1 234,5",
  sent_currency_id: "1",
  received_amount: "",
  received_currency_id: "",
  fee_amount: " ",
  fee_currency_id: "",
  counterparty_account_id: "",
  note: "  ",
};

type Write = {
  name: string;
  table: string;
  run: () => Promise<unknown>;
  expected?: unknown;
};

const writes: Write[] = [
  {
    name: "profilesRepository.setCountry",
    table: "profiles",
    run: () => profilesRepository.setCountry("user-1", "FR"),
    expected: { last_country: "FR" },
  },
  {
    name: "profilesRepository.setBaseCurrency",
    table: "profiles",
    run: () => profilesRepository.setBaseCurrency("user-1", 2),
    expected: { base_currency_id: 2 },
  },
  {
    name: "profilesRepository.markMfaPrompted",
    table: "profiles",
    run: () => profilesRepository.markMfaPrompted("user-1"),
    expected: { mfa_prompted_at: expect.any(String) },
  },
  {
    name: "profilesRepository.update",
    table: "profiles",
    run: () => profilesRepository.update("user-1", { username: " Ada " }),
    expected: { username: "Ada" },
  },
  {
    name: "accountsRepository.rename",
    table: "accounts",
    run: () => accountsRepository.rename("account-1", " Savings "),
    expected: { name: "Savings" },
  },
  {
    name: "accountsRepository.remove",
    table: "accounts",
    run: () => accountsRepository.remove("account-1"),
  },
  {
    name: "holdingsRepository.create",
    table: "holdings",
    run: () =>
      holdingsRepository.create("user-1", "account-1", {
        name: "",
        currency_id: "31",
        amount: "0,25",
        is_liquid: true,
      }),
    expected: {
      user_id: "user-1",
      account_id: "account-1",
      name: null,
      currency_id: 31,
      amount: 0.25,
      is_liquid: true,
    },
  },
  {
    name: "holdingsRepository.update",
    table: "holdings",
    run: () =>
      holdingsRepository.update("holding-1", {
        name: "Property fund",
        currency_id: "1",
        amount: "1000",
        is_liquid: false,
      }),
    expected: {
      name: "Property fund",
      currency_id: 1,
      amount: 1000,
      is_liquid: false,
    },
  },
  {
    name: "holdingsRepository.remove",
    table: "holdings",
    run: () => holdingsRepository.remove("holding-1"),
  },
  {
    name: "addressesRepository.create",
    table: "addresses",
    run: () =>
      addressesRepository.create("user-1", {
        account_id: "account-1",
        network_code: "ethereum",
        address: " 0xABCDEF ",
        label: "",
      }),
    expected: {
      user_id: "user-1",
      account_id: "account-1",
      network_code: "ethereum",
      address: "0xabcdef",
      label: null,
    },
  },
  {
    name: "addressesRepository.relabel",
    table: "addresses",
    run: () => addressesRepository.relabel("address-1", " Cold "),
    expected: { label: "Cold" },
  },
  {
    name: "addressesRepository.remove",
    table: "addresses",
    run: () => addressesRepository.remove("address-1"),
  },
  {
    name: "transactionsRepository.create",
    table: "transactions",
    run: () => transactionsRepository.create("user-1", TRANSACTION),
    expected: {
      user_id: "user-1",
      account_id: "account-1",
      type_code: "uncategorized",
      occurred_at: new Date("2026-09-26T14:30").toISOString(),
      sent_amount: 1234.5,
      sent_currency_id: 1,
      received_amount: null,
      received_currency_id: null,
      fee_amount: null,
      fee_currency_id: null,
      counterparty_account_id: null,
      note: null,
    },
  },
  {
    name: "transactionsRepository.update",
    table: "transactions",
    run: () =>
      transactionsRepository.update("transaction-1", {
        ...TRANSACTION,
        counterparty_account_id: "account-2",
        note: "Rent",
      }),
    expected: expect.objectContaining({
      counterparty_account_id: "account-2",
      note: "Rent",
    }),
  },
  {
    name: "transactionsRepository.recategorize",
    table: "transactions",
    run: () =>
      transactionsRepository.recategorize("transaction-1", {
        type_code: "self_transfer",
        counterparty_account_id: "",
        note: "Moved",
      }),
    expected: {
      type_code: "self_transfer",
      counterparty_account_id: null,
      note: "Moved",
    },
  },
  {
    name: "transactionsRepository.remove",
    table: "transactions",
    run: () => transactionsRepository.remove("transaction-1"),
  },
];

describe("the table writes", () => {
  for (const write of writes) {
    it(`${write.name} sends what the form means`, async () => {
      await write.run();

      const [query] = queriesOn(write.table);
      if (write.expected === undefined) {
        expect(hasStep(query, "delete")).toBeDefined();
      } else {
        expect(sent(query)).toEqual(write.expected);
      }
    });

    it(`${write.name} throws what the database refused`, async () => {
      respond(write.table, refused);
      await expect(write.run()).rejects.toThrow("refused");
    });
  }
});

describe("accountsRepository.create", () => {
  const base = {
    name: " Main ",
    exchange_code: "binance",
    network_code: "ethereum",
    address: " 0xABC ",
  };

  it("drops the crypto columns from a bank account", async () => {
    respond("accounts", { data: { id: "new" }, error: null });

    await expect(
      accountsRepository.create("user-1", {
        ...base,
        type: "bank",
        source: "exchange",
      }),
    ).resolves.toBe("new");

    expect(sent(queriesOn("accounts")[0])).toEqual({
      user_id: "user-1",
      name: "Main",
      type: "bank",
      source: null,
      exchange_code: null,
      network_code: null,
    });
    expect(queriesOn("addresses")).toHaveLength(0);
  });

  it("keeps the exchange of an exchange account, and nothing else", async () => {
    respond("accounts", { data: { id: "new" }, error: null });

    await accountsRepository.create("user-1", {
      ...base,
      type: "crypto",
      source: "exchange",
    });

    expect(sent(queriesOn("accounts")[0])).toMatchObject({
      source: "exchange",
      exchange_code: "binance",
      network_code: null,
    });
  });

  it("files the address of a wallet alongside it", async () => {
    respond("accounts", { data: { id: "new" }, error: null });

    await expect(
      accountsRepository.create("user-1", {
        ...base,
        type: "crypto",
        source: "onchain",
      }),
    ).resolves.toBe("new");

    expect(sent(queriesOn("accounts")[0])).toMatchObject({
      exchange_code: null,
      network_code: "ethereum",
    });
    expect(sent(queriesOn("addresses")[0])).toEqual({
      user_id: "user-1",
      account_id: "new",
      network_code: "ethereum",
      address: "0xabc",
    });
  });

  it("removes the wallet again when its address is refused", async () => {
    respond("accounts", { data: { id: "new" }, error: null });
    respond("addresses", { data: null, error: new Error("bad address") });

    await expect(
      accountsRepository.create("user-1", {
        ...base,
        type: "crypto",
        source: "onchain",
      }),
    ).rejects.toThrow("bad address");

    const removal = queriesOn("accounts")[1];
    expect(hasStep(removal, "delete")).toBeDefined();
    expect(hasStep(removal, "eq")).toEqual(["eq", "id", "new"]);
  });

  it("throws what the database refused", async () => {
    respond("accounts", refused);
    await expect(
      accountsRepository.create("user-1", {
        ...base,
        type: "bank",
        source: "manual",
      }),
    ).rejects.toThrow("refused");
    expect(queries).toHaveLength(1);
  });
});

describe("the Edge Function calls", () => {
  const calls = [
    {
      name: "deleteOwnAccount",
      run: () => profilesRepository.deleteOwnAccount(" Ada "),
      fn: "delete-account",
      body: { username: "Ada" },
    },
    {
      name: "eraseOwnData",
      run: () => profilesRepository.eraseOwnData(),
      fn: "erase-account-data",
      body: {},
    },
  ];

  const failWith = (error: unknown) => {
    fakeSupabase.functions.invoke = vi.fn(async () => ({ data: null, error }));
  };

  const answer = (body: string, init: ResponseInit = { status: 409 }) =>
    Object.assign(new Error("non-2xx"), {
      context: new Response(body, init),
    });

  for (const call of calls) {
    it(`${call.name} calls ${call.fn} with its confirmation`, async () => {
      await call.run();
      expect(fakeSupabase.functions.invoke).toHaveBeenCalledWith(call.fn, {
        body: call.body,
      });
    });

    it(`${call.name} surfaces the function's own message`, async () => {
      failWith(answer(JSON.stringify({ error: "A superadmin cannot." })));
      await expect(call.run()).rejects.toThrow("A superadmin cannot.");
    });
  }

  it("says the service is unavailable when the reply is not one of ours", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    failWith(answer("<html>Bad gateway</html>", { status: 502 }));

    await expect(profilesRepository.eraseOwnData()).rejects.toThrow(
      "The service is unavailable. Try again in a moment.",
    );
    expect(logged).toHaveBeenCalledWith(
      "[app] an Edge Function did not answer as expected:",
      expect.objectContaining({
        status: 502,
        body: "<html>Bad gateway</html>",
      }),
    );
  });

  it("says the same of an empty reply, or a JSON one without a message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    failWith(answer(""));
    await expect(profilesRepository.eraseOwnData()).rejects.toThrow(
      "The service is unavailable.",
    );

    failWith(answer(JSON.stringify({ error: 42 })));
    await expect(profilesRepository.eraseOwnData()).rejects.toThrow(
      "The service is unavailable.",
    );
  });

  it("copes with a reply whose body cannot be read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const unreadable = new Response("ignored", { status: 500 });
    unreadable.clone = () =>
      ({ text: () => Promise.reject(new Error("aborted")) }) as never;
    failWith(Object.assign(new Error("non-2xx"), { context: unreadable }));

    await expect(profilesRepository.eraseOwnData()).rejects.toThrow(
      "The service is unavailable.",
    );
  });

  it("passes on an error that carries no response", async () => {
    failWith(new Error("Failed to fetch"));
    await expect(profilesRepository.eraseOwnData()).rejects.toThrow(
      "Failed to fetch",
    );

    failWith("offline");
    await expect(profilesRepository.eraseOwnData()).rejects.toThrow("offline");
  });
});
