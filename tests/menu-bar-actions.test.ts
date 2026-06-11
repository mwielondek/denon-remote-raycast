import { describe, expect, it } from "vitest";
import {
  getMenuBarInputActions,
  MENU_BAR_CONTROL_ACTIONS,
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

  it("includes only favorite input switching actions", () => {
    expect(getMenuBarInputActions(["CD", "IRADIO"])).toEqual([
      {
        title: "Internet Radio",
        command: "SIIRADIO",
        successTitle: "Input set to Internet Radio",
      },
      {
        title: "CD",
        command: "SICD",
        successTitle: "Input set to CD",
      },
    ]);
  });

  it("hides input switching actions when no inputs are favorited", () => {
    expect(getMenuBarInputActions([])).toEqual([]);
  });
});
