import { LaunchProps, showToast, Toast } from "@raycast/api";
import { sendCommand } from "./lib/denon";
import {
  DENON_SLEEP_TIMER_OPTIONS,
  DenonSleepTimerValue,
  formatSleepTimerCommand,
} from "./lib/format";
import { getControlPreferences } from "./lib/preferences";

interface Arguments {
  minutes: string;
}

function findSleepTimerLabel(value: DenonSleepTimerValue): string {
  return (
    DENON_SLEEP_TIMER_OPTIONS.find((option) => option.value === value)?.label ??
    value
  );
}

export default async function Command(
  props: LaunchProps<{ arguments: Arguments }>,
) {
  const minutes = props.arguments.minutes as DenonSleepTimerValue;

  try {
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
