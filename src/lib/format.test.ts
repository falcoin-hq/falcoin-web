import { describe, expect, it } from "vitest";

import { displayText, formatDate, formatDateTime } from "@/lib/format";

describe("formatDate", () => {
  it("writes the month in the reader's language", () => {
    expect(formatDate("2026-08-05", "fr-FR")).toBe(
      new Intl.DateTimeFormat("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(Date.UTC(2026, 7, 5))),
    );
    expect(formatDate("2026-08-05", "fr-FR")).not.toBe(
      formatDate("2026-08-05", "en-GB"),
    );
  });

  it("formats a date column", () => {
    expect(formatDate("2026-08-05", "en-GB")).toBe("05 Aug 2026");
  });

  it("does not slip a day west of UTC", () => {
    expect(formatDate("2026-01-01", "en-GB")).toBe("01 Jan 2026");
  });

  it("falls back on an em dash for empty or malformed input", () => {
    expect(formatDate(null, "en-GB")).toBe("—");
    expect(formatDate("", "en-GB")).toBe("—");
    expect(formatDate("not-a-date", "en-GB")).toBe("—");
  });
});

describe("formatDateTime", () => {
  it("refuses an unparsable timestamp", () => {
    expect(formatDateTime("nonsense", "en-GB")).toBe("—");
    expect(formatDateTime(undefined, "en-GB")).toBe("—");
  });

  it("keeps the date and appends a time", () => {
    expect(formatDateTime("2026-08-05T09:30:00Z", "en-GB")).toMatch(
      /^\d{2} \w{3} \d{4}, \d{2}:\d{2}/,
    );
  });
});

describe("displayText", () => {
  it("treats blank strings as missing", () => {
    expect(displayText("   ")).toBe("—");
    expect(displayText(null)).toBe("—");
  });

  it("trims what it returns", () => {
    expect(displayText("  Aurore  ")).toBe("Aurore");
  });
});
