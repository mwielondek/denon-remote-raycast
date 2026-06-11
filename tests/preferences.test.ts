import { describe, expect, it } from "vitest";
import {
  MissingReceiverHostError,
  getReceiverHostConfigurationFromValues,
  parseControlPreferences,
} from "../src/lib/preferences";

describe("parseControlPreferences", () => {
  it("uses safe defaults", () => {
    expect(parseControlPreferences({ host: "192.168.1.32" })).toEqual({
      host: "192.168.1.32",
      hostSource: "manual",
      port: 23,
      timeoutMs: 1500,
      maxSetVolume: 25,
    });
  });

  it("parses numeric text preferences", () => {
    expect(
      parseControlPreferences({
        host: "denon.local",
        port: "2323",
        timeoutMs: "2000",
        maxSetVolume: "30",
      }),
    ).toEqual({
      host: "denon.local",
      hostSource: "manual",
      port: 2323,
      timeoutMs: 2000,
      maxSetVolume: 30,
    });
  });

  it("uses a discovered host when the manual override is blank", () => {
    expect(parseControlPreferences({ host: " " }, "192.168.1.33")).toEqual({
      host: "192.168.1.33",
      hostSource: "discovered",
      port: 23,
      timeoutMs: 1500,
      maxSetVolume: 25,
    });
  });

  it("prefers manual host override over a discovered host", () => {
    expect(
      parseControlPreferences({ host: "denon.local" }, "192.168.1.33"),
    ).toMatchObject({
      host: "denon.local",
      hostSource: "manual",
    });
  });

  it("rejects a blank host when no receiver was discovered", () => {
    expect(() => parseControlPreferences({ host: " " })).toThrow(
      MissingReceiverHostError,
    );
  });

  it("rejects invalid port values", () => {
    expect(() =>
      parseControlPreferences({ host: "192.168.1.32", port: "abc" }),
    ).toThrow("Port must be a decimal whole number");
  });

  it("rejects non-decimal numeric port values", () => {
    expect(() =>
      parseControlPreferences({ host: "192.168.1.32", port: "0x17" }),
    ).toThrow("Port must be a decimal whole number");
  });

  it("rejects scientific notation for numeric preferences", () => {
    expect(() =>
      parseControlPreferences({ host: "192.168.1.32", timeoutMs: "1e3" }),
    ).toThrow("Timeout must be a decimal whole number");
  });

  it("rejects invalid maximum volume values", () => {
    expect(() =>
      parseControlPreferences({ host: "192.168.1.32", maxSetVolume: "61" }),
    ).toThrow("Maximum Set Volume must be between 0 and 60");
  });
});

describe("getReceiverHostConfigurationFromValues", () => {
  it("uses the manual override first", () => {
    expect(
      getReceiverHostConfigurationFromValues(
        { host: "denon.local" },
        "192.168.1.33",
      ),
    ).toEqual({
      manualHost: "denon.local",
      discoveredHost: "192.168.1.33",
      effectiveHost: "denon.local",
      source: "manual",
    });
  });

  it("uses the discovered host when the manual override is blank", () => {
    expect(getReceiverHostConfigurationFromValues({}, "192.168.1.33")).toEqual(
      {
        discoveredHost: "192.168.1.33",
        effectiveHost: "192.168.1.33",
        source: "discovered",
      },
    );
  });

  it("returns no effective host when neither source is configured", () => {
    expect(getReceiverHostConfigurationFromValues({ host: " " }, " ")).toEqual(
      {},
    );
  });
});
