import { beforeEach, expect, it, vi } from "vitest";
import { VolumeForm } from "../src/status";
import { useReceiver } from "../src/lib/use-receiver";

const { pop, send, read, toast, hud } = vi.hoisted(() => ({
  pop: vi.fn(),
  send: vi.fn(),
  read: vi.fn(),
  toast: vi.fn(),
  hud: vi.fn(),
}));

vi.mock("@raycast/utils", () => ({ showFailureToast: toast }));
vi.mock("@raycast/api", () => ({
  Action: { SubmitForm: "submit" },
  ActionPanel: "panel",
  Form: Object.assign(() => null, { TextField: "field" }),
  Icon: {},
  useNavigation: () => ({ pop }),
  showHUD: hud,
  Toast: { Style: { Failure: "failure" } },
}));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useCallback: (fn: unknown) => fn,
  useEffect: vi.fn(),
  useRef: (current: unknown) => ({ current }),
  useState: (value: unknown) => [
    typeof value === "function" ? value() : value,
    vi.fn(),
  ],
}));
vi.mock("../src/lib/preferences", () => ({
  getControlPreferences: async () => ({ maxSetVolume: 25 }),
}));
vi.mock("../src/lib/control", () => ({
  sendControl: send,
  readControlStatus: read,
}));
vi.mock("../src/lib/menu-refresh", () => ({
  refreshMenu: vi.fn(),
  loadMenuStatus: () => null,
}));

beforeEach(() => {
  vi.clearAllMocks();
  read.mockResolvedValue({ status: { volume: 14 }, muteConfirmed: true });
});

it("keeps the form open after a failed write and closes on successful retry", async () => {
  const form = VolumeForm({ receiver: useReceiver() });
  const submit = form.props.actions.props.children.props.onSubmit;
  send.mockRejectedValueOnce(new Error("Disconnected"));
  await submit({ level: "14" });
  expect(pop).not.toHaveBeenCalled();
  expect(read).not.toHaveBeenCalled();
  expect(toast).toHaveBeenCalledOnce();
  await submit({ level: "14" });
  expect(send).toHaveBeenLastCalledWith(expect.anything(), "MV14");
  expect(pop).toHaveBeenCalledOnce();
});

it("does not encourage resending a write if only the status refresh fails", async () => {
  const form = VolumeForm({ receiver: useReceiver() });
  read.mockRejectedValueOnce(new Error("Offline"));
  await form.props.actions.props.children.props.onSubmit({ level: "14" });
  expect(send).toHaveBeenCalledOnce();
  expect(pop).toHaveBeenCalledOnce();
  expect(toast).toHaveBeenCalledOnce();
});

it("shows the configured volume cap in the empty field", () => {
  const form = VolumeForm({ receiver: { ...useReceiver(), limit: 18 } });
  expect(form.props.children.props.placeholder).toBe("0–18");
});

it("reports a menu bar write failure through the HUD only", async () => {
  send.mockRejectedValueOnce(new Error("Disconnected"));
  await useReceiver({ menu: true }).run("MV14");
  expect(hud).toHaveBeenCalledWith("Could not run command: Disconnected");
  expect(toast).not.toHaveBeenCalled();
});
