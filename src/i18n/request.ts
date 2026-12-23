import { getRequestConfig } from "next-intl/server";

import { loadMessages } from "@/i18n/load-messages";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/locales";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = isLocale(requested) ? requested : DEFAULT_LOCALE;
  return { locale, messages: await loadMessages(locale) };
});
