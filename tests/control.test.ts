import { beforeEach, expect, it, vi } from "vitest";
import { sendControl } from "../src/lib/control";
import { sendCommand, sendCommands } from "../src/lib/denon";

vi.mock("../src/lib/denon", () => ({
  sendCommand: vi.fn(),
  sendCommands: vi.fn(),
}));
const prefs = {
  host: "receiver.local",
  port: 23,
  timeoutMs: 1500,
  maxSetVolume: 25,
};
beforeEach(() => {
  vi.clearAllMocks();
});

it.each(["MV25", "MV40", "invalid"])(
  "blocks volume up at %s",
  async (reply) => {
    vi.mocked(sendCommands).mockResolvedValueOnce([reply]);
    await expect(sendControl(prefs, "MVUP")).rejects.toThrow();
    expect(sendCommand).not.toHaveBeenCalled();
  },
);
it("sends an absolute level for a safe increase", async () => {
  vi.mocked(sendCommands).mockResolvedValueOnce(["MV24"]);
  await sendControl(prefs, "MVUP");
  expect(sendCommand).toHaveBeenCalledWith(prefs, "MV25");
});
it("always allows a relative decrease without a status read", async () => {
  await sendControl(prefs, "MVDOWN");
  expect(sendCommands).not.toHaveBeenCalled();
  expect(sendCommand).toHaveBeenCalledWith(prefs, "MVDOWN");
});
