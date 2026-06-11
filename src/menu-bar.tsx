import { Color, Icon, MenuBarExtra, showToast, Toast } from "@raycast/api";
import { useCallback, useEffect, useState } from "react";
import { queryStatus, sendCommand } from "./lib/denon";
import { DENON_COMMANDS, DenonCommand, DenonStatus } from "./lib/format";
import { getMenuBarStatusPresentation } from "./lib/menu-bar-status";
import { getControlPreferences } from "./lib/preferences";

interface CommandAction {
  title: string;
  icon: Icon;
  command: DenonCommand;
  successTitle: string;
}

const COMMAND_ACTIONS: CommandAction[] = [
  {
    title: "Power On",
    icon: Icon.Power,
    command: DENON_COMMANDS.powerOn,
    successTitle: "Power on sent",
  },
  {
    title: "Standby",
    icon: Icon.Moon,
    command: DENON_COMMANDS.standby,
    successTitle: "Standby sent",
  },
  {
    title: "Volume Up",
    icon: Icon.Plus,
    command: DENON_COMMANDS.volumeUp,
    successTitle: "Volume up sent",
  },
  {
    title: "Volume Down",
    icon: Icon.Minus,
    command: DENON_COMMANDS.volumeDown,
    successTitle: "Volume down sent",
  },
  {
    title: "Mute On",
    icon: Icon.SpeakerOff,
    command: DENON_COMMANDS.muteOn,
    successTitle: "Mute on sent",
  },
  {
    title: "Mute Off",
    icon: Icon.Speaker,
    command: DENON_COMMANDS.muteOff,
    successTitle: "Mute off sent",
  },
];

function getErrorMessage(caught: unknown): string {
  return caught instanceof Error ? caught.message : "Unknown error";
}

export default function Command() {
  const [status, setStatus] = useState<DenonStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setStatus(await queryStatus(await getControlPreferences()));
    } catch (caught) {
      const message = getErrorMessage(caught);
      setError(message);
      await showToast({
        style: Toast.Style.Failure,
        title: "Could not read Denon status",
        message,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const runCommand = useCallback(
    async (action: CommandAction) => {
      try {
        setLoading(true);
        setError(null);
        await sendCommand(await getControlPreferences(), action.command);
        await showToast({
          style: Toast.Style.Success,
          title: action.successTitle,
        });
        await loadStatus();
      } catch (caught) {
        const message = getErrorMessage(caught);
        setError(message);
        await showToast({
          style: Toast.Style.Failure,
          title: `Could not run ${action.title}`,
          message,
        });
        setLoading(false);
      }
    },
    [loadStatus],
  );

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const presentation = getMenuBarStatusPresentation(status, error);

  return (
    <MenuBarExtra
      icon={{
        source: Icon.Speaker,
        tintColor: presentation.iconTintColor,
      }}
      isLoading={loading}
      title={presentation.title}
      tooltip={presentation.tooltip}
    >
      <MenuBarExtra.Section title="Status">
        <MenuBarExtra.Item
          icon={Icon.Power}
          title="Power"
          subtitle={presentation.powerLabel}
        />
        <MenuBarExtra.Item
          icon={Icon.Speaker}
          title="Volume"
          subtitle={presentation.volumeLabel}
        />
        <MenuBarExtra.Item
          icon={Icon.SpeakerOff}
          title="Mute"
          subtitle={presentation.muteLabel}
        />
        {error ? (
          <MenuBarExtra.Item
            icon={{ source: Icon.ExclamationMark, tintColor: Color.Red }}
            title="Last Error"
            subtitle={error}
          />
        ) : null}
      </MenuBarExtra.Section>

      <MenuBarExtra.Section title="Controls">
        {COMMAND_ACTIONS.map((action) => (
          <MenuBarExtra.Item
            key={action.command}
            icon={action.icon}
            title={action.title}
            onAction={() => void runCommand(action)}
          />
        ))}
      </MenuBarExtra.Section>

      <MenuBarExtra.Section>
        <MenuBarExtra.Item
          icon={Icon.ArrowClockwise}
          title="Refresh"
          onAction={() => void loadStatus()}
        />
      </MenuBarExtra.Section>
    </MenuBarExtra>
  );
}
