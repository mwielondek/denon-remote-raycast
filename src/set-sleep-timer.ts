import { LaunchProps, showToast, Toast } from "@raycast/api";
import { sendCommand } from "./lib/denon";
import {
  DenonSleepTimerValue,
  formatSleepTimerCommand,
  parseSleepTimerInput,
} from "./lib/format";
import { getControlPreferences } from "./lib/preferences";

interface Arguments {
  minutes: string;
}

function findSleepTimerLabel(value: DenonSleepTimerValue): string {
  if (value === "off") {
    return "Off";
  }

  return `${value} ${value === "1" ? "minute" : "minutes"}`;
}

export default async function Command(
  props: LaunchProps<{ arguments: Arguments }>,
) {
  try {
    const minutes = parseSleepTimerInput(props.arguments.minutes);

    await sendCommand(
      await getControlPreferences(),
      formatSleepTimerCommand(minutes),
    );
    await showToast({
      style: Toast.Style.Success,
      title: `Sleep timer set to ${findSleepTimerLabel(minutes)}`,
    });
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Could not set sleep timer",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
