import {
  Action,
  ActionPanel,
  Icon,
  LaunchProps,
  List,
  PopToRootType,
  closeMainWindow,
  showToast,
  Toast,
} from "@raycast/api";
import { useCallback, useEffect, useRef, useState } from "react";
import { sendCommand } from "./lib/denon";
import {
  DenonSleepTimerValue,
  formatSleepTimerCommand,
  parseSleepTimerInput,
} from "./lib/format";
import { getControlPreferences } from "./lib/preferences";

const presets: DenonSleepTimerValue[] = ["15", "30", "45", "60", "90", "120"];

function label(value: DenonSleepTimerValue) {
  if (value === "off") return "Turn Off Sleep Timer";
  return `${value} ${value === "1" ? "minute" : "minutes"}`;
}

export default function Command(
  props: LaunchProps<{ arguments: { minutes?: string } }>,
) {
  return <SleepTimerPicker inlineMinutes={props.arguments?.minutes} />;
}

export function SleepTimerPicker({
  inlineMinutes,
}: {
  inlineMinutes?: string;
}) {
  const [search, setSearch] = useState(inlineMinutes ?? "");
  const [sending, setSending] = useState(false);
  const started = useRef(false);

  const send = useCallback(
    async (minutes: DenonSleepTimerValue, close = false) => {
      setSending(true);
      try {
        await sendCommand(
          await getControlPreferences(),
          formatSleepTimerCommand(minutes),
        );
        await showToast(
          Toast.Style.Success,
          minutes === "off"
            ? "Timer cancellation sent"
            : `Sleep timer sent · ${label(minutes)}`,
        );
        if (close)
          await closeMainWindow({
            clearRootSearch: true,
            popToRootType: PopToRootType.Immediate,
          });
      } catch (error) {
        await showToast(
          Toast.Style.Failure,
          "Could not set sleep timer",
          error instanceof Error ? error.message : "Check the receiver",
        );
      } finally {
        setSending(false);
      }
    },
    [],
  );

  const custom = search.trim() !== "";
  let choices = presets;
  if (custom) {
    try {
      choices = [parseSleepTimerInput(search)];
    } catch {
      choices = [];
    }
  }

  useEffect(() => {
    if (started.current || !inlineMinutes?.trim()) return;
    started.current = true;
    try {
      void send(parseSleepTimerInput(inlineMinutes), true);
    } catch {
      /* The empty view explains how to correct the duration. */
    }
  }, [inlineMinutes, send]);

  function row(value: DenonSleepTimerValue) {
    const off = value === "off";
    return (
      <List.Item
        key={value}
        title={label(value)}
        icon={off ? Icon.XMarkCircle : Icon.Clock}
        actions={
          sending ? undefined : (
            <ActionPanel>
              <Action
                title={off ? "Cancel Timer" : "Set Sleep Timer"}
                icon={Icon.Moon}
                onAction={() => send(value)}
              />
            </ActionPanel>
          )
        }
      />
    );
  }

  return (
    <List
      isLoading={sending}
      filtering={false}
      searchText={search}
      onSearchTextChange={setSearch}
      searchBarPlaceholder="Enter 1–120 minutes or type off"
    >
      <List.EmptyView
        icon={Icon.Clock}
        title="Choose 1–120 minutes"
        description="Enter a whole number or type off to cancel the timer."
      />
      <List.Section title={custom ? "Your Choice" : "Standby After"}>
        {choices.map(row)}
      </List.Section>
      {!custom && <List.Section title="Cancel">{row("off")}</List.Section>}
    </List>
  );
}
