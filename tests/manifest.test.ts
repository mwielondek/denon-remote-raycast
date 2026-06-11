import { describe, expect, it } from "vitest";
import manifest from "../package.json";

describe("Raycast manifest", () => {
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
});
