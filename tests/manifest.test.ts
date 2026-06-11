import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import manifest from "../package.json";

describe("Raycast manifest", () => {
  it("uses store-ready Denon CEOL extension metadata", () => {
    expect(manifest).toMatchObject({
      name: "denon-ceol-remote",
      title: "Denon CEOL Remote",
      author: "mwielondek",
      license: "MIT",
      platforms: ["macOS"],
    });
    expect(manifest.scripts).toMatchObject({
      publish: "npx @raycast/api@latest publish",
    });
  });

  it("points at the theme-aware Denon speaker icon assets", () => {
    expect(manifest.icon).toBe("denon-speaker-icon.png");
    expect(existsSync(join(__dirname, "../assets/denon-speaker-icon.png"))).toBe(
      true,
    );
    expect(
      existsSync(join(__dirname, "../assets/denon-speaker-icon@dark.png")),
    ).toBe(true);
  });

  it("does not require the host preference before discovery can run", () => {
    const hostPreference = manifest.preferences.find(
      (preference) => preference.name === "host",
    );

    expect(hostPreference).toMatchObject({
      name: "host",
      required: false,
    });
  });

  it("exposes the Denon menu bar command", () => {
    const menuBarCommand = manifest.commands.find(
      (command) => command.name === "menu-bar",
    );

    expect(menuBarCommand).toMatchObject({
      name: "menu-bar",
      title: "Menu Bar",
      mode: "menu-bar",
    });
  });

  it("exposes the Denon input command", () => {
    const inputCommand = manifest.commands.find(
      (command) => command.name === "set-input",
    );

    expect(inputCommand).toMatchObject({
      name: "set-input",
      title: "Set Input",
      subtitle: "Denon CEOL",
      mode: "view",
    });
  });

  it("exposes the Denon sleep timer command", () => {
    const sleepCommand = manifest.commands.find(
      (command) => command.name === "set-sleep-timer",
    );

    expect(sleepCommand).toMatchObject({
      name: "set-sleep-timer",
      title: "Set Sleep Timer",
      subtitle: "Denon CEOL",
      mode: "no-view",
    });
    expect(sleepCommand?.arguments).toEqual([
      expect.objectContaining({
        name: "minutes",
        type: "text",
        placeholder: "off or 1-120 minutes",
        required: true,
      }),
    ]);
  });
});
