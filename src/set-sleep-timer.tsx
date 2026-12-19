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
  return <SleepTimerForm inlineMinutes={props.arguments?.minutes} />;
}

export function SleepTimerForm({ inlineMinutes }: { inlineMinutes?: string }) {
  const [sending, setSending] = useState(inlineMinutes !== undefined);
  const [minutesError, setMinutesError] = useState<string | undefined>();

  const setSleepTimer = useCallback(
    async (rawMinutes: string, options?: { closeAfterSuccess?: boolean }) => {
      setSending(true);
      let minutes: DenonSleepTimerValue;

      try {
        minutes = parseSleepTimerInput(rawMinutes);
      } catch (caught) {
        const message = getErrorMessage(caught);
        setSending(false);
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
          title: `Sleep timer ${findSleepTimerLabel(minutes)} sent`,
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
      } finally {
        setSending(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (inlineMinutes === undefined) {
      return;
    }

    void setSleepTimer(inlineMinutes, { closeAfterSuccess: true });
  }, [inlineMinutes, setSleepTimer]);

  return (
    <Form
      isLoading={sending}
      actions={
        !sending ? (
          <ActionPanel>
            <Action.SubmitForm
              icon={Icon.Clock}
              title="Set Sleep Timer"
              onSubmit={(values: Values) => void setSleepTimer(values.minutes)}
            />
          </ActionPanel>
        ) : undefined
      }
    >
      <Form.TextField
        id="minutes"
        title="Duration"
        defaultValue={inlineMinutes}
        placeholder="off or 1-120 minutes"
        error={minutesError}
        onChange={() => setMinutesError(undefined)}
      />
    </Form>
  );
}
