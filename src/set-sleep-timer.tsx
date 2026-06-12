import {
  Action,
  ActionPanel,
  Form,
  Icon,
  LaunchProps,
  PopToRootType,
  closeMainWindow,
  showToast,
  Toast,
} from "@raycast/api";
import { useCallback, useEffect, useState } from "react";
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

interface Arguments {
  minutes?: string;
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

export default function Command(props: LaunchProps<{ arguments: Arguments }>) {
  return <SleepTimerForm {...props} />;
}

export function SleepTimerForm(props: LaunchProps<{ arguments: Arguments }>) {
  const [minutesError, setMinutesError] = useState<string | undefined>();

  const setSleepTimer = useCallback(
    async (rawMinutes: string, options?: { closeAfterSuccess?: boolean }) => {
      let minutes: DenonSleepTimerValue;

      try {
        minutes = parseSleepTimerInput(rawMinutes);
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
        if (options?.closeAfterSuccess) {
          await closeMainWindow({
            clearRootSearch: true,
            popToRootType: PopToRootType.Immediate,
          });
        }
      } catch (caught) {
        await showToast({
          style: Toast.Style.Failure,
          title: "Could not set sleep timer",
          message: getErrorMessage(caught),
        });
      }
    },
    [],
  );

  useEffect(() => {
    const inlineMinutes = props.arguments?.minutes;
    if (inlineMinutes === undefined) {
      return;
    }

    void setSleepTimer(inlineMinutes, { closeAfterSuccess: true });
  }, [props.arguments?.minutes, setSleepTimer]);

  if (props.arguments?.minutes !== undefined) {
    return null;
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            icon={Icon.Clock}
            shortcut={{ modifiers: [], key: "enter" }}
            title="Set Sleep Timer"
            onSubmit={(values: Values) => void setSleepTimer(values.minutes)}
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
