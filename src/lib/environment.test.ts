import { describe, expect, it } from "vitest";

import { isLocalEnvironment, isLocalHostname } from "@/lib/environment";

describe("isLocalHostname", () => {
  it("recognises the hostnames a dev server answers on", () => {
    expect(isLocalHostname("localhost")).toBe(true);
    expect(isLocalHostname("127.0.0.1")).toBe(true);
    expect(isLocalHostname("[::1]")).toBe(true);
  });

  it("recognises the remote dev box by its name, not by an IP address", () => {
    expect(isLocalHostname("falcoin.local.net")).toBe(true);
    expect(isLocalHostname("192.0.2.10")).toBe(false);
  });

  it("treats anything else as a real environment", () => {
    expect(isLocalHostname("example.app")).toBe(false);
    expect(isLocalHostname("staging.example.app")).toBe(false);
  });

  it("does not fall for a hostname that merely contains a local one", () => {
    expect(isLocalHostname("localhost.attacker.test")).toBe(false);
    expect(isLocalHostname("my-localhost")).toBe(false);
    expect(isLocalHostname("127.0.0.1.nip.io")).toBe(false);
  });

  it("treats a missing hostname as remote", () => {
    expect(isLocalHostname(null)).toBe(false);
    expect(isLocalHostname(undefined)).toBe(false);
    expect(isLocalHostname("")).toBe(false);
  });
});

describe("isLocalEnvironment", () => {
  it("reads the hostname of the tab, not the build environment", () => {
    expect(isLocalEnvironment()).toBe(true);
  });
});

describe("isLocalEnvironment on a remote host", () => {
  it("is false for a tab served from anywhere else", () => {
    const location = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...location, hostname: "v3.falcoin.app" },
    });

    try {
      expect(isLocalEnvironment()).toBe(false);
    } finally {
      Object.defineProperty(window, "location", {
        configurable: true,
        value: location,
      });
    }
  });
});
