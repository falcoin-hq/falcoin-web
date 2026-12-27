/*
 * Renders a component under a fake AuthContext, signed in as a member unless
 * the test says otherwise.
 */
import type { Session } from "@supabase/supabase-js";
import { render } from "@testing-library/react";
import type * as React from "react";
import { vi } from "vitest";

import { LocaleContext } from "@/i18n/locale-context";
import type { Locale } from "@/i18n/locales";
import { AuthContext, type AuthContextValue } from "@/lib/auth-context";
import { profile } from "@/test/fixtures";
import { IntlWrapper } from "@/test/intl";

export function session(fields: Partial<Session> = {}): Session {
  return {
    access_token: "access-token",
    refresh_token: "refresh-token",
    expires_in: 3600,
    token_type: "bearer",
    user: {
      id: "user-1",
      email: "ada@example.test",
      app_metadata: {},
      user_metadata: {},
      aud: "authenticated",
      created_at: "2026-09-26T12:00:00.000Z",
    },
    ...fields,
  };
}

export function authValue(
  overrides: Partial<AuthContextValue> = {},
): AuthContextValue {
  const current = session();
  return {
    failure: null,
    dismissFailure: vi.fn(),
    isLoading: false,
    session: current,
    user: current.user,
    profile: profile(),
    role: "member",
    configError: null,
    isSuperadmin: false,
    isPasswordRecovery: false,
    endPasswordRecovery: vi.fn(),
    isMfaChallengeRequired: false,
    refreshProfile: vi.fn(),
    signOut: vi.fn(async () => undefined),
    ...overrides,
  };
}

export const setLocale = vi.fn();

type ProvidersProps = {
  auth: AuthContextValue;
  locale?: Locale;
  children: React.ReactNode;
};

export function Providers({
  auth,
  locale = "en",
  children,
}: ProvidersProps): React.JSX.Element {
  return (
    <AuthContext.Provider value={auth}>
      <LocaleContext.Provider value={{ locale, setLocale }}>
        <IntlWrapper locale={locale}>{children}</IntlWrapper>
      </LocaleContext.Provider>
    </AuthContext.Provider>
  );
}

function renderWrapped(
  ui: React.ReactElement,
  wrapper: (props: { children: React.ReactNode }) => React.JSX.Element,
) {
  return render(ui, { wrapper });
}

export function renderWithAuth(
  ui: React.ReactElement,
  overrides: Partial<AuthContextValue> = {},
  locale: Locale = "en",
): ReturnType<typeof renderWrapped> & { auth: AuthContextValue } {
  const value = authValue(overrides);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <Providers auth={value} locale={locale}>
      {children}
    </Providers>
  );
  return { auth: value, ...renderWrapped(ui, wrapper) };
}
