import { describe, expect, it } from "vitest";
import { getMenuBarStatusPresentation } from "../src/lib/menu-bar-status";

describe("getMenuBarStatusPresentation", () => {
  it("fades the icon and hides the title when the receiver is in standby", () => {
    expect(
      getMenuBarStatusPresentation({
        power: "standby",
        volume: 12,
        muted: false,
      }),
    ).toMatchObject({
      title: undefined,
      iconTintColor: "#8E8E93",
      tooltip: "Denon DRA-N5: standby",
      powerLabel: "Standby",
      volumeLabel: "12",
      muteLabel: "Off",
    });
  });

  it("shows the volume number next to the icon when the receiver is on", () => {
    expect(
      getMenuBarStatusPresentation({
        power: "on",
        volume: 9,
        muted: true,
      }),
    ).toMatchObject({
      title: "9",
      iconTintColor: "#FFFFFF",
      tooltip: "Denon DRA-N5: volume 9, muted",
      powerLabel: "On",
      volumeLabel: "9",
      muteLabel: "On",
    });
  });

  it("keeps unknown status readable without showing a title", () => {
    expect(
      getMenuBarStatusPresentation({
        power: "unknown",
        volume: null,
        muted: null,
      }),
    ).toMatchObject({
      title: undefined,
      iconTintColor: "#FFFFFF",
      tooltip: "Denon DRA-N5: status unknown",
      powerLabel: "Unknown",
      volumeLabel: "Unknown",
      muteLabel: "Unknown",
    });
  });

  it("reports load errors without showing a title", () => {
    expect(getMenuBarStatusPresentation(null, "Connection failed")).toMatchObject(
      {
        title: undefined,
        iconTintColor: "#FF453A",
        tooltip: "Denon DRA-N5: Connection failed",
        powerLabel: "Unknown",
        volumeLabel: "Unknown",
        muteLabel: "Unknown",
      },
    );
  });
});
