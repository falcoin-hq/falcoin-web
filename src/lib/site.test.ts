import { afterEach, describe, expect, it, vi } from "vitest";

import {
  deployedSourceCodeUrl,
  SOURCE_REPOSITORY_URL,
  sourceCodeUrl,
} from "@/lib/site";

const COMMIT = "0123456789abcdef0123456789abcdef01234567";

describe("sourceCodeUrl", () => {
  it("points to the commit that was built", () => {
    expect(sourceCodeUrl(COMMIT)).toBe(
      `https://github.com/falcoin-hq/falcoin-web/tree/${COMMIT}`,
    );
  });

  it("points to the repository without a commit, or with something else", () => {
    expect(sourceCodeUrl(undefined)).toBe(SOURCE_REPOSITORY_URL);
    expect(sourceCodeUrl("")).toBe(SOURCE_REPOSITORY_URL);
    expect(sourceCodeUrl("main")).toBe(SOURCE_REPOSITORY_URL);
    expect(sourceCodeUrl(`${COMMIT}/../x`)).toBe(SOURCE_REPOSITORY_URL);
  });
});

describe("deployedSourceCodeUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reads the commit Workers Builds is building", () => {
    vi.stubEnv("WORKERS_CI_COMMIT_SHA", COMMIT);
    expect(deployedSourceCodeUrl()).toBe(sourceCodeUrl(COMMIT));
  });

  it("falls back to the repository outside Workers Builds", () => {
    vi.stubEnv("WORKERS_CI_COMMIT_SHA", undefined);
    expect(deployedSourceCodeUrl()).toBe(SOURCE_REPOSITORY_URL);
  });
});
