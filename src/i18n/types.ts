import type { Locale } from "@/i18n/locales";
import type { Messages } from "@/i18n/load-messages";

declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
  }
}
