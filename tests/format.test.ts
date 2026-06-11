import { describe, expect, it } from "vitest";
import {
  DENON_INPUT_OPTIONS,
  formatInputCommand,
  formatSetVolumeCommand,
  parseMuteStatus,
  parsePowerStatus,
  parseSetVolumeInput,
  parseVolumeStatus,
} from "../src/lib/format";

describe("formatSetVolumeCommand", () => {
  it("formats one-digit volume with a leading zero", () => {
    expect(formatSetVolumeCommand(5, 25)).toBe("MV05");
  });

  it("formats two-digit volume without changing it", () => {
    expect(formatSetVolumeCommand(25, 25)).toBe("MV25");
  });

  it("rejects values below the Denon range", () => {
    expect(() => formatSetVolumeCommand(-1, 25)).toThrow(
      "Volume must be between 0 and 60",
    );
  });

  it("rejects values above the Denon range", () => {
    expect(() => formatSetVolumeCommand(61, 61)).toThrow(
      "Volume must be between 0 and 60",
    );
  });

  it("rejects values above the configured safety maximum", () => {
    expect(() => formatSetVolumeCommand(26, 25)).toThrow(
      "Volume 26 is above your safety maximum of 25",
    );
  });
});

describe("formatInputCommand", () => {
  it("formats supported input commands", () => {
    expect(formatInputCommand("IRADIO")).toBe("SIIRADIO");
    expect(formatInputCommand("AUXD")).toBe("SIAUXD");
  });

  it("keeps RCD-N8-only inputs explicit in the option list", () => {
    expect(DENON_INPUT_OPTIONS).toContainEqual({
      label: "CD",
      value: "CD",
      description: "RCD-N8 only",
    });
  });

  it("excludes untested regional services from the option list", () => {
    expect(
      DENON_INPUT_OPTIONS.some((option) =>
        ["LASTFM", "PANDORA", "SIRIUSXM"].includes(option.value),
      ),
    ).toBe(false);
  });
});

describe("parseSetVolumeInput", () => {
  it("parses plain decimal whole numbers", () => {
    expect(parseSetVolumeInput(" 05 ")).toBe(5);
  });

  it("rejects scientific notation", () => {
    expect(() => parseSetVolumeInput("1e1")).toThrow(
      "Volume must be a whole number from 0 to 60",
    );
  });

  it("rejects hexadecimal notation", () => {
    expect(() => parseSetVolumeInput("0x10")).toThrow(
      "Volume must be a whole number from 0 to 60",
    );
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
