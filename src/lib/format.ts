/*
 * Dates and amounts in the reader's language. Each formatter takes the locale,
 * and useFormat() binds it to the active one.
 */
const EMPTY = "—";

function dateFormatter(locale: string) {
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDate(
  value: string | null | undefined,
  locale: string,
): string {
  if (!value) return EMPTY;
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return EMPTY;
  return dateFormatter(locale).format(new Date(Date.UTC(year, month - 1, day)));
}

export function formatDateTime(
  value: string | null | undefined,
  locale: string,
): string {
  if (!value) return EMPTY;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return EMPTY;
  const time = parsed.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${dateFormatter(locale).format(parsed)}, ${time}`;
}

export function displayText(value: string | null | undefined): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : EMPTY;
}
