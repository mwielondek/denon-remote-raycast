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

  it("points at the extension icon asset", () => {
    expect(manifest.icon).toBe("extension_icon.png");
    expect(existsSync(join(__dirname, "../assets/extension_icon.png"))).toBe(
      true,
    );
  });

  it("uses a single optional Host field shared with Discover", () => {
    expect(manifest.preferences.filter((pref) => pref.name === "host")).toEqual(
      [expect.objectContaining({ required: false })],
    );
    const discover = manifest.commands.find(
      (command) => command.name === "discover",
    );
    expect(discover).toMatchObject({ mode: "view" });
    expect(discover).not.toHaveProperty("preferences");
  });

  it("exposes the Denon menu bar command", () => {
    const menuBarCommand = manifest.commands.find(
      (command) => command.name === "menu-bar",
    );

    expect(menuBarCommand).toMatchObject({
      name: "menu-bar",
      title: "Menu Bar",
      mode: "menu-bar",
      interval: "1m",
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
      mode: "view",
    });
    expect(sleepCommand?.arguments).toEqual([
      expect.objectContaining({
        name: "minutes",
        type: "text",
        placeholder: "off or 1-120 minutes",
        required: false,
      }),
    ]);
  });
});

it("gives each text preference a hint matching its default when present", () => {
  for (const field of manifest.preferences) {
    expect(field.placeholder).toBeTruthy();
    if (field.default) expect(field.placeholder).toBe(field.default);
  }
});
