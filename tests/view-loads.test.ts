import { beforeEach, expect, it, vi } from "vitest";
import Discover from "../src/discover";
import { InputPicker } from "../src/set-input";
import { useSleepTimer } from "../src/lib/use-sleep-timer";

const { promise, failure, read, remove } = vi.hoisted(() => ({
  promise: vi.fn(),
  failure: vi.fn(),
  read: vi.fn(),
  remove: vi.fn(),
}));
vi.mock("@raycast/utils", () => ({
  usePromise: promise,
  showFailureToast: failure,
}));
vi.mock("@raycast/api", () => ({
  List: Object.assign(() => null, {
    Section: "section",
    Item: "item",
    EmptyView: "empty",
  }),
  Action: "action",
  ActionPanel: "panel",
  Icon: {},
  Color: {},
  Keyboard: { Shortcut: { Common: {} } },
  useNavigation: () => ({ pop: vi.fn() }),
  LocalStorage: { getItem: read, removeItem: remove },
}));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useCallback: (fn: unknown) => fn,
  useEffect: vi.fn(),
  useState: (value: unknown) => [value, vi.fn()],
}));
vi.mock("../src/lib/preferences", () => ({
  getControlPreferences: async () => ({ host: "denon.local", port: 23 }),
}));
vi.mock("../src/lib/menu-refresh", () => ({ refreshMenu: vi.fn() }));

beforeEach(() => vi.clearAllMocks());

it("prevents overlapping discovery refreshes and shows a retryable failure", async () => {
  const revalidate = vi.fn();
  promise.mockReturnValueOnce({ isLoading: true, revalidate });
  const busy = Discover();
  busy.props.actions.props.children[0].props.onAction();
  expect(revalidate).not.toHaveBeenCalled();
  expect(busy.props.children[0].props.title).toBe("Looking for receivers…");
  const error = new Error("Offline");
  await promise.mock.calls[0][2].onError(error);
  expect(failure).toHaveBeenCalledWith(error, {
    title: "Could not discover Denon devices",
  });
  promise.mockReturnValueOnce({ error, isLoading: false, revalidate });
  const failed = Discover();
  expect(failed.props.children[1].props.description).toBe("Offline");
  failed.props.actions.props.children[0].props.onAction();
  expect(revalidate).toHaveBeenCalledOnce();
});

it("uses the current input from Remote and never overwrites unread favorites", () => {
  const retry = vi.fn();
  promise
    .mockReturnValueOnce({
      error: new Error("Storage unavailable"),
      isLoading: false,
      revalidate: retry,
    })
    .mockReturnValueOnce({ isLoading: false });
  const picker = InputPicker({ current: "IRADIO" });
  expect(promise.mock.calls[1][2].execute).toBe(false);
  const item = picker.props.children[0].props.children[0];
  expect(item.props.accessories[0].tag.value).toBe("Current");
  const action = item.props.actions.props.children[1];
  expect(action.props.title).toBe("Retry Loading Favorites");
  action.props.onAction();
  expect(retry).toHaveBeenCalledOnce();
});

it("skips missing receiver status, loads the saved deadline and clears it in standby", async () => {
  promise.mockReturnValue({ mutate: vi.fn() });
  useSleepTimer(null);
  expect(promise.mock.calls[0][2].execute).toBe(false);
  useSleepTimer();
  const [load, args, options] = promise.mock.calls[1];
  expect(options.execute).toBe(true);
  read.mockResolvedValueOnce(123);
  expect(await load(...args)).toBe(123);
  expect(read).toHaveBeenCalledWith("sleep-timer:denon.local:23");
  expect(await load({ power: "standby" })).toBe(0);
  expect(remove).toHaveBeenCalledWith("sleep-timer:denon.local:23");
  expect(read).toHaveBeenCalledOnce();
});
