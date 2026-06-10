import { LaunchProps, showToast, Toast } from "@raycast/api";
import { sendCommand } from "./lib/denon";
import { formatSetVolumeCommand } from "./lib/format";
import { getControlPreferences } from "./lib/preferences";

interface Arguments {
  level: string;
}

export default async function Command(props: LaunchProps<{ arguments: Arguments }>) {
  try {
    const preferences = await getControlPreferences();
    const input = props.arguments.level.trim();

    if (!input) {
      throw new Error("Volume must be a whole number from 0 to 60");
    }

    const level = Number(input);

    if (!Number.isInteger(level)) {
      throw new Error("Volume must be a whole number from 0 to 60");
    }

    const command = formatSetVolumeCommand(level, preferences.maxSetVolume);
    await sendCommand(preferences, command);
    await showToast({ style: Toast.Style.Success, title: `Denon volume set to ${level}` });
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Could not set Denon volume",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
