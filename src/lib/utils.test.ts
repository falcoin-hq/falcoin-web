import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn", () => {
  it("joins the classes that apply and lets the last Tailwind one win", () => {
    expect(cn("px-2", false && "hidden", "text-sm", "px-4")).toBe(
      "text-sm px-4",
    );
  });
});
