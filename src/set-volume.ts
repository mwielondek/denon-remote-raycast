import { LaunchProps, showToast, Toast } from "@raycast/api";
import { sendCommand } from "./lib/denon";
import { formatSetVolumeCommand, parseSetVolumeInput } from "./lib/format";
import { refreshMenuBarCommand } from "./lib/menu-bar-refresh";
import {
  getControlPreferences,
  isMissingReceiverHostError,
} from "./lib/preferences";
import { showSetupRequiredToast } from "./lib/setup-guidance";

interface Arguments {
  level: string;
}

export default async function Command(
  props: LaunchProps<{ arguments: Arguments }>,
) {
  try {
    const preferences = await getControlPreferences();
    const level = parseSetVolumeInput(props.arguments.level);
    const command = formatSetVolumeCommand(level, preferences.maxSetVolume);
    await sendCommand(preferences, command);
    await showToast({
      style: Toast.Style.Success,
      title: `Denon volume set to ${level}`,
    });
    await refreshMenuBarCommand();
  } catch (error) {
    if (isMissingReceiverHostError(error)) {
      await showSetupRequiredToast();
      return;
    }

    await showToast({
      style: Toast.Style.Failure,
      title: "Could not set Denon volume",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
