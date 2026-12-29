/*
 * Where each part of the app is explained in the public documentation: the
 * page, and the section when there is one. Section IDs come from the English
 * headings and are the same in every language.
 */
import type { Locale } from "@/i18n/locales";
import {
  HOME_PATH,
  LOGIN_PATH,
  PASSWORD_STEP_PATH,
  SETTINGS_PATH,
  START_PATH,
} from "@/lib/paths";

export type DocsTarget = { page: string; section?: string };

export const DOCS_TOPICS = {
  home: { page: "" },
  security: { page: "security" },
  signIn: { page: "security", section: "choosing-how-to-sign-in" },
  twoFactor: { page: "security", section: "recommendations" },
  passkeys: { page: "security", section: "choosing-how-to-sign-in" },
  dataKept: { page: "security", section: "what-we-know-about-you" },
  privacy: { page: "privacy" },
  rights: { page: "privacy", section: "your-rights" },
} as const satisfies Record<string, DocsTarget>;

export type DocsTopic = keyof typeof DOCS_TOPICS;

const TOPIC_BY_APP_PATH: Readonly<Record<string, DocsTopic>> = {
  [HOME_PATH]: "home",
  [SETTINGS_PATH]: "security",
  [LOGIN_PATH]: "signIn",
  [START_PATH]: "signIn",
  [PASSWORD_STEP_PATH]: "signIn",
};

export function buildDocsHref(locale: Locale, topic: DocsTopic): string {
  const target: DocsTarget = DOCS_TOPICS[topic];
  const page = target.page === "" ? "" : `${target.page}/`;
  const section = target.section === undefined ? "" : `#${target.section}`;
  return `/${locale}/docs/${page}${section}`;
}

export function findTopicOfAppPath(pathname: string): DocsTopic {
  const normalized = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return TOPIC_BY_APP_PATH[normalized] ?? "home";
}
