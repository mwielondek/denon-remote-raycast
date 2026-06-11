import { describe, expect, it } from "vitest";
import {
  MENU_BAR_CONTROL_ACTIONS,
  MENU_BAR_INPUT_ACTIONS,
  MENU_BAR_SLEEP_TIMER_ACTIONS,
} from "../src/lib/menu-bar-actions";

describe("menu bar actions", () => {
  it("keeps the existing power, volume, and mute controls", () => {
    expect(MENU_BAR_CONTROL_ACTIONS.map((action) => action.title)).toEqual([
      "Power on",
      "Standby",
      "Volume up",
      "Volume down",
      "Mute on",
      "Mute off",
    ]);
  });

  it("includes input switching actions", () => {
    expect(MENU_BAR_INPUT_ACTIONS).toContainEqual(
      expect.objectContaining({
        title: "Internet Radio",
        command: "SIIRADIO",
      }),
    );
    expect(MENU_BAR_INPUT_ACTIONS).toContainEqual(
      expect.objectContaining({
        title: "CD",
        command: "SICD",
      }),
    );
  });

  it("includes sleep timer actions", () => {
    expect(MENU_BAR_SLEEP_TIMER_ACTIONS).toContainEqual(
      expect.objectContaining({
        title: "Off",
        command: "SLPOFF",
      }),
    );
    expect(MENU_BAR_SLEEP_TIMER_ACTIONS).toContainEqual(
      expect.objectContaining({
        title: "30 minutes",
        command: "SLP030",
      }),
    );
  });
});
