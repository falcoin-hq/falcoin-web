import { describe, expect, it, vi } from "vitest";

import {
  addPasskey,
  deleteOwnAccount,
  deletePasskey,
  eraseOwnData,
  markMfaPrompted,
  renamePasskey,
  setBaseCurrency,
  updateUsername,
} from "@/features/settings/lib/repositories";
import { fakeSupabase, hasStep, queriesOn, respond } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

const refused = { data: null, error: new Error("refused") };

const writes = [
  {
    name: "updateUsername",
    run: () => updateUsername("user-1", { username: " Ada " }),
    expected: { username: "Ada" },
  },
  {
    name: "setBaseCurrency",
    run: () => setBaseCurrency("user-1", 2),
    expected: { base_currency_id: 2 },
  },
  {
    name: "markMfaPrompted",
    run: () => markMfaPrompted("user-1"),
    expected: { mfa_prompted_at: expect.any(String) },
  },
];

describe("the profile writes", () => {
  for (const write of writes) {
    it(`${write.name} updates the own profile with what the form means`, async () => {
      await write.run();

      const [query] = queriesOn("profiles");
      expect(query && hasStep(query, "update")).toEqual([
        "update",
        write.expected,
      ]);
      expect(query && hasStep(query, "eq")).toEqual(["eq", "id", "user-1"]);
    });

    it(`${write.name} throws what the database refused`, async () => {
      respond("profiles", refused);
      await expect(write.run()).rejects.toThrow("refused");
    });
  }
});

describe("the Edge Function calls", () => {
  it("deletes the account with the username typed, trimmed", async () => {
    fakeSupabase.functions.invoke.mockResolvedValueOnce({
      data: { user_id: "user-1" },
      error: null,
    });

    await deleteOwnAccount(" Ada ");

    expect(fakeSupabase.functions.invoke).toHaveBeenCalledWith(
      "delete-account",
      { body: { username: "Ada" } },
    );
  });

  it("erases the data with an empty body", async () => {
    fakeSupabase.functions.invoke.mockResolvedValueOnce({
      data: { erased: true },
      error: null,
    });

    await eraseOwnData();

    expect(fakeSupabase.functions.invoke).toHaveBeenCalledWith(
      "erase-account-data",
      { body: {} },
    );
  });

  it("refuses a reply that does not say the data was erased", async () => {
    fakeSupabase.functions.invoke.mockResolvedValueOnce({
      data: { erased: false },
      error: null,
    });

    await expect(eraseOwnData()).rejects.toThrow();
  });
});

describe("the passkey writes", () => {
  it("adds a passkey through the browser ceremony", async () => {
    await addPasskey();
    expect(fakeSupabase.auth.registerPasskey).toHaveBeenCalledTimes(1);
  });

  it("renames a passkey with the name typed, trimmed", async () => {
    await renamePasskey("phone", { name: " Phone " });
    expect(fakeSupabase.auth.passkey.update).toHaveBeenCalledWith({
      passkeyId: "phone",
      friendlyName: "Phone",
    });
  });

  it("deletes the passkey asked for", async () => {
    await deletePasskey("phone");
    expect(fakeSupabase.auth.passkey.delete).toHaveBeenCalledWith({
      passkeyId: "phone",
    });
  });

  it("throws what Supabase Auth refused", async () => {
    const { auth } = fakeSupabase;
    auth.registerPasskey.mockResolvedValueOnce(refused);
    auth.passkey.update.mockResolvedValueOnce(refused);
    auth.passkey.delete.mockResolvedValueOnce(refused);

    await expect(addPasskey()).rejects.toThrow("refused");
    await expect(renamePasskey("phone", { name: "Phone" })).rejects.toThrow(
      "refused",
    );
    await expect(deletePasskey("phone")).rejects.toThrow("refused");
  });
});
