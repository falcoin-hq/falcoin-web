import { describe, expect, it } from "vitest";

import { displayText, formatDateTime } from "@/lib/format";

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
