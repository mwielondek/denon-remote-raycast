import { beforeEach, expect, it, vi } from "vitest";
import Remote from "../src/status";
import SetInput from "../src/set-input";
import SetSleepTimer from "../src/set-sleep-timer";
import Menu from "../src/menu-bar";
import PowerOn from "../src/power-on";
import VolumeUp from "../src/volume-up";
import SetVolume from "../src/set-volume";
import { ReceiverSetup } from "../src/lib/setup";

const { open, launch, toast } = vi.hoisted(() => ({
  open: vi.fn(),
  launch: vi.fn(),
  toast: vi.fn(),
}));
beforeEach(() => vi.clearAllMocks());
vi.mock("@raycast/utils", () => ({ showFailureToast: toast }));
vi.mock("@raycast/api", () => ({
  Action: "action",
  ActionPanel: "panel",
  List: Object.assign(() => null, { EmptyView: "empty" }),
  LaunchType: { UserInitiated: "user" },
  launchCommand: launch,
  showToast: toast,
  Toast: { Style: { Failure: "failure" } },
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

function setupActions() {
  return ReceiverSetup().props.children.props.actions.props.children;
}

it("offers discovery first and manual preferences second without launching on render", async () => {
  const [primary, secondary] = setupActions();
  expect(launch).not.toHaveBeenCalled();
  expect(open).not.toHaveBeenCalled();
  expect(primary.props.title).toBe("Discover Receivers");
  await primary.props.onAction();
  expect(launch).toHaveBeenCalledWith({ name: "discover", type: "user" });
  expect(open).not.toHaveBeenCalled();
  expect(secondary.props.title).toBe("Enter Host Manually");
  await secondary.props.onAction();
  expect(open).toHaveBeenCalledOnce();
  expect(launch).toHaveBeenCalledOnce();
});

it("points to manual entry when Discover cannot launch", async () => {
  launch.mockRejectedValueOnce(new Error("Disabled"));
  await setupActions()[0].props.onAction();
  expect(toast).toHaveBeenCalledWith(
    expect.any(Error),
    expect.objectContaining({
      title: "Could not open Discover",
      message: expect.stringContaining("Enter Host Manually"),
    }),
  );
  expect(open).not.toHaveBeenCalled();
});
