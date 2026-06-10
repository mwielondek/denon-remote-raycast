import { describe, expect, it } from "vitest";
import { formatSetVolumeCommand, parseMuteStatus, parsePowerStatus, parseVolumeStatus } from "../src/lib/format";

describe("formatSetVolumeCommand", () => {
  it("formats one-digit volume with a leading zero", () => {
    expect(formatSetVolumeCommand(5, 25)).toBe("MV05");
  });

  it("formats two-digit volume without changing it", () => {
    expect(formatSetVolumeCommand(25, 25)).toBe("MV25");
  });

  it("rejects values below the Denon range", () => {
    expect(() => formatSetVolumeCommand(-1, 25)).toThrow("Volume must be between 0 and 60");
  });

  it("rejects values above the Denon range", () => {
    expect(() => formatSetVolumeCommand(61, 61)).toThrow("Volume must be between 0 and 60");
  });

  it("rejects values above the configured safety maximum", () => {
    expect(() => formatSetVolumeCommand(26, 25)).toThrow("Volume 26 is above your safety maximum of 25");
  });
});

describe("status parsers", () => {
  it("parses power responses", () => {
    expect(parsePowerStatus("PWON\r")).toBe("on");
    expect(parsePowerStatus("PWSTANDBY\r")).toBe("standby");
  });

  it("parses volume responses", () => {
    expect(parseVolumeStatus("MV05\r")).toBe(5);
    expect(parseVolumeStatus("MV45\r")).toBe(45);
  });

  it("parses mute responses", () => {
    expect(parseMuteStatus("MUON\r")).toBe(true);
    expect(parseMuteStatus("MUOFF\r")).toBe(false);
  });
});
