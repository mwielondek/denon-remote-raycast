import { showToast, Toast } from "@raycast/api";
import { sendCommand } from "./denon";
import { DenonCommand } from "./format";
import { refreshMenuBarCommand } from "./menu-bar-refresh";
import {
  getControlPreferences,
  isMissingReceiverHostError,
} from "./preferences";
import { showSetupRequiredToast } from "./setup-guidance";

export async function runNoViewCommand(
  command: DenonCommand,
  successTitle: string,
): Promise<void> {
  try {
    const preferences = await getControlPreferences();
    await sendCommand(preferences, command);
    await showToast({ style: Toast.Style.Success, title: successTitle });
    await refreshMenuBarCommand();
  } catch (error) {
    if (isMissingReceiverHostError(error)) {
      await showSetupRequiredToast();
      return;
    }

    await showToast({
      style: Toast.Style.Failure,
      title: "Denon command failed",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
