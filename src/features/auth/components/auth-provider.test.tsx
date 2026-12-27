import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthProvider } from "@/features/auth/components/auth-provider";
import { useAuth } from "@/hooks/use-auth";
import { profile } from "@/test/fixtures";
import { session } from "@/test/render";
import {
  fakeSupabase,
  queriesOn,
  respond,
  supabaseModule,
} from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

const detectCountry = vi.fn<() => Promise<string | null>>();
let isRecovering = false;

vi.mock("@/lib/country", () => ({ detectCountry: () => detectCountry() }));
vi.mock("@/lib/auth-callback", () => ({
  isPasswordRecoveryCallback: () => isRecovering,
}));

afterEach(() => {
  isRecovering = false;
});

function restores(current: ReturnType<typeof session> | null) {
  fakeSupabase.auth.getSession.mockResolvedValue({
    data: { session: current },
    error: null,
  });
}

function assurance(currentLevel: string, nextLevel: string) {
  fakeSupabase.auth.mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({
    data: { currentLevel, nextLevel },
    error: null,
  });
}

function renderAuth() {
  detectCountry.mockResolvedValue(null);
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

function authListener(): (event: string, session: unknown) => void {
  const [call] = fakeSupabase.auth.onAuthStateChange.mock.calls;
  if (!call) throw new Error("Nothing listens to the session");
  return call[0];
}

describe("the auth provider", () => {
  it("is not loading and says so when Supabase is not configured", () => {
    supabaseModule.isSupabaseConfigured.mockReturnValue(false);
    const { result } = renderAuth();

    expect(result.current.isLoading).toBe(false);
    expect(result.current.configError).toMatch(
      /NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
    );
    expect(fakeSupabase.auth.getSession).not.toHaveBeenCalled();
  });

  it("settles on no session for a visitor", async () => {
    const { result } = renderAuth();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.session).toBeNull();
    expect(result.current.user).toBeNull();
    expect(result.current.profile).toBeNull();
    expect(result.current.role).toBeNull();
    expect(result.current.configError).toBeNull();
  });

  it("restores the session and reads the profile that goes with it", async () => {
    restores(session());
    respond("profiles", {
      data: profile({ role: "superadmin" }),
      error: null,
    });
    const { result } = renderAuth();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user?.id).toBe("user-1");
    expect(result.current.profile?.username).toBe("WittyFalcon4821");
    expect(result.current.role).toBe("superadmin");
    expect(result.current.isSuperadmin).toBe(true);
    expect(result.current.isMfaChallengeRequired).toBe(false);
  });

  it("reads no profile while a second factor is owed, and reads it once answered", async () => {
    restores(session());
    assurance("aal1", "aal2");
    respond("profiles", { data: profile(), error: null });
    const { result } = renderAuth();

    await waitFor(() =>
      expect(result.current.isMfaChallengeRequired).toBe(true),
    );
    expect(result.current.isLoading).toBe(false);
    expect(queriesOn("profiles")).toHaveLength(0);

    assurance("aal2", "aal2");
    act(() =>
      authListener()(
        "MFA_CHALLENGE_VERIFIED",
        session({ access_token: "aal2" }),
      ),
    );

    await waitFor(() => expect(result.current.profile).not.toBeNull());
    expect(result.current.isMfaChallengeRequired).toBe(false);
  });

  it("claims no challenge when the level cannot be read", async () => {
    restores(session());
    fakeSupabase.auth.mfa.getAuthenticatorAssuranceLevel.mockRejectedValue(
      new Error("bad token"),
    );
    respond("profiles", { data: profile(), error: null });
    const { result } = renderAuth();

    await waitFor(() => expect(result.current.profile).not.toBeNull());
    expect(result.current.isMfaChallengeRequired).toBe(false);
  });

  it("reports a session that could not be restored", async () => {
    fakeSupabase.auth.getSession.mockResolvedValue({
      data: { session: null },
      error: new Error("expired"),
    });
    const { result } = renderAuth();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.failure).toEqual({
      title: "restoreSession",
      error: expect.any(Error),
    });
  });

  it("reports a session restore that threw", async () => {
    fakeSupabase.auth.getSession.mockRejectedValue(new Error("offline"));
    const { result } = renderAuth();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.failure).toEqual({
      title: "restoreSession",
      error: expect.any(Error),
    });
  });

  it("reports a profile that could not be read, and carries on without it", async () => {
    restores(session());
    respond("profiles", { data: null, error: new Error("refused") });
    const { result } = renderAuth();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.profile).toBeNull();
    expect(result.current.failure).toEqual({
      title: "loadProfile",
      error: expect.any(Error),
    });
  });

  it("rereads the profile on request", async () => {
    restores(session());
    let username = "Before";
    respond("profiles", () => ({ data: profile({ username }), error: null }));
    const { result } = renderAuth();
    await waitFor(() =>
      expect(result.current.profile?.username).toBe("Before"),
    );

    username = "After";
    act(() => result.current.refreshProfile());

    await waitFor(() => expect(result.current.profile?.username).toBe("After"));
  });

  it("reports the country it is signing in from when it changed", async () => {
    restores(session());
    respond("profiles", { data: profile({ last_country: "DE" }), error: null });
    renderAuth();
    detectCountry.mockResolvedValue("FR");

    await waitFor(() => expect(queriesOn("profiles")).toHaveLength(2));
    expect(queriesOn("profiles")[1]?.steps[0]).toEqual([
      "update",
      { last_country: "FR" },
    ]);
  });

  it("writes nothing when the country is unchanged or unknown", async () => {
    restores(session());
    respond("profiles", { data: profile({ last_country: "FR" }), error: null });
    detectCountry.mockResolvedValue("FR");
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });

    await waitFor(() => expect(result.current.profile).not.toBeNull());
    await waitFor(() => expect(detectCountry).toHaveBeenCalled());
    expect(queriesOn("profiles")).toHaveLength(1);
  });

  it("keeps a failure to report the country to itself", async () => {
    restores(session());
    let call = 0;
    respond("profiles", () =>
      call++ === 0
        ? { data: profile(), error: null }
        : { data: null, error: new Error("refused") },
    );
    detectCountry.mockResolvedValue("FR");
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });

    await waitFor(() => expect(queriesOn("profiles")).toHaveLength(2));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.failure).toBeNull();
  });

  it("enters the recovery flow from the URL or from the event", async () => {
    isRecovering = true;
    const { result } = renderAuth();
    expect(result.current.isPasswordRecovery).toBe(true);

    act(() => result.current.endPasswordRecovery());
    expect(result.current.isPasswordRecovery).toBe(false);

    act(() => authListener()("PASSWORD_RECOVERY", session()));
    expect(result.current.isPasswordRecovery).toBe(true);
  });

  it("signs out and forgets the profile and the recovery", async () => {
    restores(session());
    respond("profiles", { data: profile(), error: null });
    isRecovering = true;
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(() => result.current.signOut());
    act(() => authListener()("SIGNED_OUT", null));

    expect(fakeSupabase.auth.signOut).toHaveBeenCalled();
    expect(result.current.isPasswordRecovery).toBe(false);
    expect(result.current.session).toBeNull();
    expect(result.current.profile).toBeNull();
  });

  it("reports a sign-out that failed", async () => {
    fakeSupabase.auth.signOut.mockResolvedValue({
      error: new Error("offline"),
    });
    const { result } = renderAuth();

    await act(() => result.current.signOut());

    expect(result.current.failure).toEqual({
      title: "signOut",
      error: expect.any(Error),
    });

    act(() => result.current.dismissFailure());
    expect(result.current.failure).toBeNull();
  });

  it("drops every answer that arrives after unmounting", async () => {
    restores(session());
    respond("profiles", { data: profile(), error: null });
    detectCountry.mockResolvedValue("FR");
    const { unmount, result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });
    await waitFor(() => expect(result.current.profile).not.toBeNull());
    unmount();

    const listener = fakeSupabase.auth.onAuthStateChange.mock.results[0]?.value;
    expect(listener?.data.subscription.unsubscribe).toHaveBeenCalled();
  });

  it("ignores a restore, a level and a profile that arrive too late", async () => {
    let finishSession: (value: unknown) => void = () => {};
    let failSession: (cause: unknown) => void = () => {};
    fakeSupabase.auth.getSession
      .mockImplementationOnce(
        () => new Promise((resolve) => (finishSession = resolve)) as never,
      )
      .mockImplementationOnce(
        () => new Promise((_, reject) => (failSession = reject)) as never,
      );

    const early = renderAuth();
    early.unmount();
    finishSession({ data: { session: session() }, error: null });

    const failing = renderAuth();
    failing.unmount();
    failSession(new Error("late"));
    await Promise.resolve();

    let finishLevel: (value: unknown) => void = () => {};
    let failLevel: (cause: unknown) => void = () => {};
    let finishProfile: (value: unknown) => void = () => {};
    let finishCountry: (value: string | null) => void = () => {};
    restores(session());
    fakeSupabase.auth.mfa.getAuthenticatorAssuranceLevel
      .mockImplementationOnce(
        () => new Promise((resolve) => (finishLevel = resolve)) as never,
      )
      .mockImplementationOnce(
        () => new Promise((_, reject) => (failLevel = reject)) as never,
      );

    const levelLate = renderAuth();
    await waitFor(() =>
      expect(
        fakeSupabase.auth.mfa.getAuthenticatorAssuranceLevel,
      ).toHaveBeenCalledTimes(1),
    );
    levelLate.unmount();
    finishLevel({
      data: { currentLevel: "aal1", nextLevel: "aal1" },
      error: null,
    });

    const levelFails = renderAuth();
    await waitFor(() =>
      expect(
        fakeSupabase.auth.mfa.getAuthenticatorAssuranceLevel,
      ).toHaveBeenCalledTimes(2),
    );
    levelFails.unmount();
    failLevel(new Error("late"));

    respond(
      "profiles",
      () => new Promise((resolve) => (finishProfile = resolve)) as never,
    );
    const profileLate = renderAuth();
    await waitFor(() => expect(queriesOn("profiles")).toHaveLength(1));
    profileLate.unmount();
    finishProfile({ data: profile(), error: null });

    respond("profiles", { data: profile(), error: null });
    detectCountry.mockImplementation(
      () => new Promise((resolve) => (finishCountry = resolve)),
    );
    const { result, unmount } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });
    await waitFor(() => expect(result.current.profile).not.toBeNull());
    unmount();
    finishCountry("FR");
    await Promise.resolve();

    expect(
      queriesOn("profiles").every((query) => query.steps[0]?.[0] === "select"),
    ).toBe(true);
  });
});

describe("useAuth", () => {
  it("refuses to be used outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    function Orphan() {
      useAuth();
      return null;
    }

    expect(() => render(<Orphan />)).toThrow(
      "useAuth must be used inside an <AuthProvider>.",
    );
  });

  it("renders the children it wraps", () => {
    render(
      <AuthProvider>
        <p>inside</p>
      </AuthProvider>,
    );
    expect(screen.getByText("inside")).toBeInTheDocument();
  });
});
