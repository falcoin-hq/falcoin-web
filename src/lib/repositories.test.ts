import { afterEach, describe, expect, it, vi } from "vitest";

import { profilesRepository } from "@/lib/repositories";
import {
  fakeSupabase,
  hasStep,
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
