import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useTranslations } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LocaleProvider } from "@/i18n/locale-provider";
import { useLocale } from "@/i18n/use-locale";
import { AuthContext } from "@/lib/auth-context";
import { frMessage } from "@/test/intl";
import { authValue, session } from "@/test/render";
import { fakeSupabase } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

function Probe() {
  const t = useTranslations("login");
  const { locale, setLocale } = useLocale();
  return (
    <>
      <p>{t("description")}</p>
      <button type="button" onClick={() => setLocale("fr")}>
        {locale}
      </button>
    </>
  );
}

function renderProvider(auth = authValue({ session: null, user: null })) {
  return render(
    <AuthContext.Provider value={auth}>
      <LocaleProvider>
        <Probe />
      </LocaleProvider>
    </AuthContext.Provider>,
    { wrapper: undefined },
  );
}

function browserSpeaks(...languages: string[]) {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
}

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.lang = "";
});

describe("LocaleProvider", () => {
  it("shows a silent spinner until the messages are loaded", async () => {
    browserSpeaks("en-US");
    renderProvider();

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(await screen.findByText("Sign in to continue.")).toBeInTheDocument();
  });

  it("speaks the browser's language to a visitor, and tags the page with it", async () => {
    browserSpeaks("fr-FR", "en");
    renderProvider();

    expect(
      await screen.findByText(frMessage("login.description")),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("fr");
  });

  it("prefers the language the account chose, and does not write it again", async () => {
    browserSpeaks("en-US");
    const signedIn = session();
    signedIn.user.user_metadata = { locale: "fr" };
    renderProvider(authValue({ session: signedIn, user: signedIn.user }));

    expect(
      await screen.findByText(frMessage("login.description")),
    ).toBeInTheDocument();
    expect(fakeSupabase.auth.updateUser).not.toHaveBeenCalled();
  });

  it("writes the resolved language onto an account that has none", async () => {
    browserSpeaks("fr");
    const signedIn = session();
    renderProvider(authValue({ session: signedIn, user: signedIn.user }));

    await waitFor(() =>
      expect(fakeSupabase.auth.updateUser).toHaveBeenCalledWith({
        data: { locale: "fr" },
      }),
    );
  });

  it("does not touch the account while the session is still loading", async () => {
    browserSpeaks("fr");
    renderProvider(authValue({ isLoading: true }));

    await screen.findByText(frMessage("login.description"));
    expect(fakeSupabase.auth.updateUser).not.toHaveBeenCalled();
  });

  it("survives an account update that fails", async () => {
    browserSpeaks("fr");
    fakeSupabase.auth.updateUser.mockRejectedValue(new Error("offline"));
    const signedIn = session();
    renderProvider(authValue({ session: signedIn, user: signedIn.user }));

    expect(
      await screen.findByText(frMessage("login.description")),
    ).toBeInTheDocument();
  });

  it("switches language in place and remembers it on this device", async () => {
    browserSpeaks("en");
    renderProvider();
    await screen.findByText("Sign in to continue.");

    await userEvent.click(screen.getByRole("button", { name: "en" }));

    expect(
      await screen.findByText(frMessage("login.description")),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem("app.locale")).toBe("fr");
  });

  it("ignores messages that arrive after it is gone", async () => {
    browserSpeaks("en");
    const { unmount } = renderProvider();
    unmount();
    await act(async () => undefined);
  });
});

describe("useLocale", () => {
  it("refuses to work outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    function Outside() {
      useLocale();
      return null;
    }
    expect(() => render(<Outside />)).toThrow(
      "useLocale must be used inside a <LocaleProvider>.",
    );
  });
});
