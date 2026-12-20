import { expect, it, vi } from "vitest";
import Remote from "../src/status";
import SetInput from "../src/set-input";
import SetSleepTimer from "../src/set-sleep-timer";
import Menu from "../src/menu-bar";
import PowerOn from "../src/power-on";
import VolumeUp from "../src/volume-up";
import SetVolume from "../src/set-volume";
import { ReceiverSetup } from "../src/lib/setup";

const open = vi.hoisted(() => vi.fn());
vi.mock("@raycast/api", () => ({
  Cache: class {},
  Icon: {},
  Keyboard: {},
  MenuBarExtra: Object.assign(() => null, { Item: "item" }),
  getPreferenceValues: () => ({ host: "  " }),
  openExtensionPreferences: open,
}));

it("shows setup before mounting receiver views, including timer arguments", () => {
  expect(Remote().type).toBe(ReceiverSetup);
  expect(SetInput().type).toBe(ReceiverSetup);
  expect(
    SetSleepTimer({ arguments: { minutes: "20" } } as Parameters<
      typeof SetSleepTimer
    >[0]).type,
  ).toBe(ReceiverSetup);
});

it("offers preferences without opening them during menu refresh", () => {
  const menu = Menu({} as Parameters<typeof Menu>[0]);
  expect(open).not.toHaveBeenCalled();
  expect(menu.props.children.props.onAction).toBe(open);
});

it("opens preferences for shortcuts without a host", async () => {
  await PowerOn();
  await VolumeUp();
  await SetVolume({ arguments: { level: "10" } } as Parameters<
    typeof SetVolume
  >[0]);
  expect(open).toHaveBeenCalledTimes(3);
});
