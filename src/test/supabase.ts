/*
 * A stand-in for the Supabase client. Tests mock "@/lib/supabase" with
 * supabaseModule, script answers per table, rpc and function, and read back
 * every query the code under test built. vitest.setup.ts resets it after each
 * test.
 */
import { vi } from "vitest";

export type Result = { data: unknown; error: unknown };
export type Step = [method: string, ...args: unknown[]];
export type Query = { table: string; steps: Step[] };

type Responder = (query: Query) => Result | Promise<Result>;

const CHAINABLE = [
  "select",
  "insert",
  "update",
  "delete",
  "upsert",
  "eq",
  "in",
  "order",
  "range",
  "limit",
  "maybeSingle",
  "single",
] as const;

const EMPTY: Result = { data: null, error: null };

const tableResponders = new Map<string, Responder>();

const queries: Query[] = [];

export function respond(table: string, answer: Result | Responder): void {
  tableResponders.set(
    table,
    typeof answer === "function" ? answer : () => answer,
  );
}

export function queriesOn(table: string): Query[] {
  return queries.filter((query) => query.table === table);
}

export function hasStep(query: Query, method: string): Step | undefined {
  return query.steps.find(([name]) => name === method);
}

function queryBuilder(table: string) {
  const query: Query = { table, steps: [] };
  queries.push(query);

  const chain: Record<string, unknown> = {};
  for (const method of CHAINABLE) {
    chain[method] = (...args: unknown[]) => {
      query.steps.push([method, ...args]);
      return chain;
    };
  }
  chain.then = (
    onFulfilled: (value: Result) => unknown,
    onRejected: (reason: unknown) => unknown,
  ) =>
    Promise.resolve()
      .then(() => (tableResponders.get(table) ?? (() => EMPTY))(query))
      .then(onFulfilled, onRejected);

  return chain;
}

type Answer = (...args: unknown[]) => Promise<Result>;
type AuthListener = (event: string, session: unknown) => void;

const answered = (data: unknown = null) =>
  vi.fn<Answer>(async () => ({ data, error: null }));

function createAuth() {
  return {
    getSession: vi.fn(
      async (): Promise<{ data: { session: unknown }; error: unknown }> => ({
        data: { session: null },
        error: null,
      }),
    ),
    onAuthStateChange: vi.fn<
      (listener: AuthListener) => {
        data: { subscription: { unsubscribe: () => void } };
      }
    >(() => ({
      data: { subscription: { unsubscribe: vi.fn() } },
    })),
    signOut: vi.fn(async (): Promise<{ error: unknown }> => ({ error: null })),
    signInWithOAuth: answered(),
    signInWithPassword: answered(),
    signUp: answered({ user: null, session: null }),
    signInWithOtp: answered({ user: null, session: null }),
    signInWithWeb3: answered({ user: null, session: null }),
    signInWithPasskey: answered({ user: null, session: null }),
    registerPasskey: answered(),
    passkey: { list: answered([]), update: answered(), delete: answered() },
    resetPasswordForEmail: answered(),
    updateUser: answered(),
    mfa: {
      getAuthenticatorAssuranceLevel: answered({
        currentLevel: "aal1",
        nextLevel: "aal1",
      }),
      listFactors: answered({ all: [] }),
      enroll: answered(),
      challengeAndVerify: answered(),
      unenroll: answered(),
    },
  };
}

export const fakeSupabase = {
  from: vi.fn(queryBuilder),
  rpc: answered(),
  functions: { invoke: answered() },
  auth: createAuth(),
};

export const supabaseModule = {
  getSupabase: (): typeof fakeSupabase => fakeSupabase,
  isSupabaseConfigured: vi.fn(() => true),
};

export function resetSupabase(): void {
  tableResponders.clear();
  queries.length = 0;
  fakeSupabase.from.mockClear();
  fakeSupabase.rpc = answered();
  fakeSupabase.functions.invoke = answered();
  fakeSupabase.auth = createAuth();
  supabaseModule.isSupabaseConfigured.mockReset();
  supabaseModule.isSupabaseConfigured.mockReturnValue(true);
}
