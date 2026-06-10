import { describe, expect, it } from "vitest";
import { parseControlPreferences } from "../src/lib/preferences";

describe("parseControlPreferences", () => {
  it("uses safe defaults", () => {
    expect(parseControlPreferences({ host: "192.168.1.32" })).toEqual({
      host: "192.168.1.32",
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
      port: 2323,
      timeoutMs: 2000,
      maxSetVolume: 30,
    });
  });

  it("rejects a blank host", () => {
    expect(() => parseControlPreferences({ host: " " })).toThrow(
      "Set the Denon DRA-N5 host in Raycast preferences or use Discover to save one",
    );
  });

  it("uses a saved discovered host when the Host preference is blank", () => {
    expect(parseControlPreferences({ host: " " }, "192.168.1.32")).toEqual({
      host: "192.168.1.32",
      port: 23,
      timeoutMs: 1500,
      maxSetVolume: 25,
    });
  });

  it("lets a saved discovered host override a manual Host preference", () => {
    expect(
      parseControlPreferences({ host: "old-denon.local" }, "192.168.1.32").host,
    ).toBe("192.168.1.32");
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
