import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  findLanguageLikeRoutes,
  runRoutesCheck,
  urlSegmentsOf,
} from "./routes.mjs";

describe("urlSegmentsOf", () => {
  it("drops route groups, private folders and parallel slots", () => {
    expect(
      urlSegmentsOf(["(app)", "_parts", "@modal", "home", "[id]"]),
    ).toEqual(["home", "[id]"]);
  });
});

describe("findLanguageLikeRoutes", () => {
  it("accepts the language prefix and app routes with longer names", () => {
    expect(
      findLanguageLikeRoutes([
        ["[locale]"],
        ["[locale]", "fr"],
        ["(app)"],
        ["(app)", "home"],
        ["(app)", "(signed-in)", "settings"],
      ]),
    ).toEqual([]);
  });

  it("reports a route whose first URL segment is two letters, behind groups or not", () => {
    expect(
      findLanguageLikeRoutes([
        ["de"],
        ["(app)", "(signed-in)", "It"],
        ["(app)", "_internal", "es"],
      ]),
    ).toEqual(["de", "(app)/(signed-in)/It", "(app)/_internal/es"]);
  });
});

describe("runRoutesCheck", () => {
  const directories = [];

  afterEach(() => {
    for (const directory of directories.splice(0)) {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  function appWith(folders) {
    const directory = mkdtempSync(path.join(tmpdir(), "routes-"));
    directories.push(directory);
    for (const folder of folders) {
      mkdirSync(path.join(directory, folder), { recursive: true });
    }
    return directory;
  }

  it("passes on the routes of the app", () => {
    const reports = [];
    const code = runRoutesCheck({
      directory: appWith(["(app)/home", "[locale]/security"]),
      report: (message) => reports.push(message),
    });
    expect({ code, reports }).toEqual({ code: 0, reports: [] });
  });

  it("fails and names each route taking a language code", () => {
    const reports = [];
    const code = runRoutesCheck({
      directory: appWith(["(app)/pt/page", "[locale]"]),
      report: (message) => reports.push(message),
    });
    expect(code).toBe(1);
    expect(reports).toEqual([
      "These routes start with a segment named like a language code, which is reserved for languages:\n(app)/pt\n(app)/pt/page",
    ]);
  });
});
