import { refreshMenu } from "./menu-refresh";
import { showToast, Toast } from "@raycast/api";
import { sendControl } from "./control";
import { DenonCommand } from "./format";
import { getControlPreferences } from "./preferences";

export async function runNoViewCommand(
  command: DenonCommand,
  successTitle: string,
): Promise<void> {
  try {
    const preferences = await getControlPreferences();
    await sendControl(preferences, command);
    await refreshMenu();
    await showToast({ style: Toast.Style.Success, title: successTitle });
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Denon command failed",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
