import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  checkLicenses,
  isPermissive,
  packagesOf,
  runLicensesCheck,
} from "./licenses.mjs";

const CANIUSE = {
  package: "caniuse-lite",
  license: "CC-BY-4.0",
  reason: "Build-time data.",
};
const LIBVIPS = {
  package: "@img/sharp-libvips-*",
  license: "LGPL-3.0-or-later",
  reason: "Never shipped.",
};

function dependency(name, license, version = "1.0.0") {
  return { name, version, license };
}

describe("isPermissive", () => {
  it("accepts each allowed license alone", () => {
    for (const license of [
      "MIT",
      "ISC",
      "BSD-2-Clause",
      "BSD-3-Clause",
      "Apache-2.0",
      "0BSD",
      "BlueOak-1.0.0",
    ]) {
      expect(isPermissive(license), license).toBe(true);
    }
  });

  it("accepts combinations of allowed licenses", () => {
    expect(isPermissive("Apache-2.0 AND MIT")).toBe(true);
    expect(isPermissive("(MIT OR Apache-2.0)")).toBe(true);
    expect(isPermissive("(MIT and ISC) or GPL-3.0")).toBe(true);
    expect(isPermissive("GPL-3.0 OR (MIT AND 0BSD)")).toBe(true);
  });

  it("accepts a choice when one side is allowed", () => {
    expect(isPermissive("(MIT OR CC0-1.0)")).toBe(true);
    expect(isPermissive("GPL-2.0 OR MIT")).toBe(true);
  });

  it("refuses other licenses, and combinations that require one", () => {
    expect(isPermissive("GPL-3.0")).toBe(false);
    expect(isPermissive("CC-BY-4.0")).toBe(false);
    expect(isPermissive("MIT AND LGPL-3.0")).toBe(false);
    expect(isPermissive("GPL-2.0 OR LGPL-3.0")).toBe(false);
    expect(isPermissive("Unknown")).toBe(false);
    expect(isPermissive("mit")).toBe(false);
  });

  it("refuses a license with an exception clause", () => {
    expect(isPermissive("Apache-2.0 WITH LLVM-exception")).toBe(false);
    expect(isPermissive("Apache-2.0 WITH LLVM-exception OR MIT")).toBe(true);
  });

  it("refuses an expression it cannot read", () => {
    for (const expression of [
      "",
      undefined,
      "MIT AND",
      "AND MIT",
      "(MIT",
      "(MIT ISC)",
      "MIT)",
      "MIT ISC",
      ")",
    ]) {
      expect(isPermissive(expression), String(expression)).toBe(false);
    }
  });
});

describe("packagesOf", () => {
  it("flattens the report of pnpm licenses list, one entry per version", () => {
    expect(
      packagesOf({
        MIT: [
          { name: "a", versions: ["1.0.0", "2.0.0"], license: "MIT" },
          { name: "b", versions: ["3.0.0"], license: "MIT" },
        ],
        "CC-BY-4.0": [
          { name: "caniuse-lite", versions: ["1.0.1"], license: "CC-BY-4.0" },
        ],
      }),
    ).toEqual([
      dependency("a", "MIT", "1.0.0"),
      dependency("a", "MIT", "2.0.0"),
      dependency("b", "MIT", "3.0.0"),
      dependency("caniuse-lite", "CC-BY-4.0", "1.0.1"),
    ]);
  });
});

describe("checkLicenses", () => {
  it("passes permissive packages and listed exceptions", () => {
    expect(
      checkLicenses({
        packages: [
          dependency("next", "MIT"),
          dependency("caniuse-lite", "CC-BY-4.0"),
          dependency("@img/sharp-libvips-linux-x64", "LGPL-3.0-or-later"),
        ],
        exceptions: [CANIUSE, LIBVIPS],
      }),
    ).toEqual([]);
  });

  it("fails on a package under another license", () => {
    expect(
      checkLicenses({
        packages: [dependency("argparse", "Python-2.0", "2.0.1")],
        exceptions: [],
      }),
    ).toEqual(["argparse@2.0.1 is under Python-2.0, which is not allowed"]);
  });

  it("fails when a listed package changes license", () => {
    expect(
      checkLicenses({
        packages: [dependency("caniuse-lite", "GPL-3.0", "2.0.0")],
        exceptions: [CANIUSE],
      }),
    ).toEqual([
      "caniuse-lite@2.0.0 is under GPL-3.0, which is not allowed",
      "the exception for caniuse-lite (CC-BY-4.0) matches no production dependency: remove it",
    ]);
  });

  it("matches the wildcard of a name only, with the rest taken literally", () => {
    expect(
      checkLicenses({
        packages: [dependency("@img/sharp-libvipsXlinux", "LGPL-3.0-or-later")],
        exceptions: [{ ...LIBVIPS, package: "@img/sharp.libvips*" }],
      }),
    ).toEqual([
      "@img/sharp-libvipsXlinux@1.0.0 is under LGPL-3.0-or-later, which is not allowed",
      "the exception for @img/sharp.libvips* (LGPL-3.0-or-later) matches no production dependency: remove it",
    ]);
  });

  it("fails on an exception without its reason", () => {
    expect(
      checkLicenses({
        packages: [dependency("caniuse-lite", "CC-BY-4.0")],
        exceptions: [
          { package: "caniuse-lite", license: "CC-BY-4.0", reason: " " },
        ],
      }),
    ).toEqual([
      'the exception {"package":"caniuse-lite","license":"CC-BY-4.0","reason":" "} needs a package, a license and a reason',
    ]);
  });
});

describe("runLicensesCheck", () => {
  function run(report, exceptions) {
    const logs = [];
    const problems = [];
    const code = runLicensesCheck({
      report,
      exceptions,
      log: (message) => logs.push(message),
      reportProblems: (message) => problems.push(message),
    });
    return { code, logs, problems };
  }

  it("passes and counts the packages", () => {
    expect(
      run({ MIT: [{ name: "a", versions: ["1.0.0"], license: "MIT" }] }, []),
    ).toEqual({
      code: 0,
      logs: ["[licenses] 1 production packages, all allowed"],
      problems: [],
    });
  });

  it("fails and lists every problem", () => {
    expect(
      run(
        { "GPL-3.0": [{ name: "b", versions: ["1.0.0"], license: "GPL-3.0" }] },
        [],
      ),
    ).toEqual({
      code: 1,
      logs: [],
      problems: [
        "The license check failed:\nb@1.0.0 is under GPL-3.0, which is not allowed",
      ],
    });
  });

  it("gives a reason for every exception of the repository", () => {
    const exceptions = JSON.parse(
      readFileSync("scripts/license-exceptions.json", "utf8"),
    );
    expect(exceptions.length).toBeGreaterThan(0);
    for (const exception of exceptions) {
      expect(exception.reason.length, exception.package).toBeGreaterThan(20);
    }
  });
});
