import {
  Action,
  ActionPanel,
  Form,
  Icon,
  showToast,
  Toast,
} from "@raycast/api";
import { useState } from "react";
import { sendCommand } from "./lib/denon";
import {
  DenonSleepTimerValue,
  formatSleepTimerCommand,
  parseSleepTimerInput,
} from "./lib/format";
import { getControlPreferences } from "./lib/preferences";

interface Values {
  minutes: string;
}

function getErrorMessage(caught: unknown): string {
  return caught instanceof Error ? caught.message : "Unknown error";
}

function findSleepTimerLabel(value: DenonSleepTimerValue): string {
  if (value === "off") {
    return "Off";
  }

  return `${value} ${value === "1" ? "minute" : "minutes"}`;
}

export default function Command() {
  const [minutesError, setMinutesError] = useState<string | undefined>();

  async function setSleepTimer(values: Values) {
    let minutes: DenonSleepTimerValue;

    try {
      minutes = parseSleepTimerInput(values.minutes);
    } catch (caught) {
      const message = getErrorMessage(caught);
      setMinutesError(message);
      await showToast({
        style: Toast.Style.Failure,
        title: "Could not set sleep timer",
        message,
      });
      return;
    }

    try {
      await sendCommand(
        await getControlPreferences(),
        formatSleepTimerCommand(minutes),
      );
      await showToast({
        style: Toast.Style.Success,
        title: `Sleep timer set to ${findSleepTimerLabel(minutes)}`,
      });
    } catch (caught) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could not set sleep timer",
        message: getErrorMessage(caught),
      });
    }
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            icon={Icon.Clock}
            title="Set Sleep Timer"
            onSubmit={(values: Values) => void setSleepTimer(values)}
          />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="minutes"
        title="Duration"
        placeholder="off or 1-120 minutes"
        error={minutesError}
        onChange={() => setMinutesError(undefined)}
      />
    </Form>
  );
}
