import {
  Color,
  Icon,
  LaunchType,
  MenuBarExtra,
  launchCommand,
  showToast,
  Toast,
} from "@raycast/api";
import { useCallback, useEffect, useState } from "react";
import { queryStatus } from "./lib/denon";
import { sendControl } from "./lib/control";
import { DENON_COMMANDS, DenonInput, DenonStatus } from "./lib/format";
import { getFavoriteInputs } from "./lib/input-favorites";
import {
  MENU_BAR_FAVORITE_INPUTS_SECTION_TITLE,
  MENU_BAR_CONTROL_ACTIONS,
  MenuBarCommandAction,
  getMenuBarInputActions,
} from "./lib/menu-bar-actions";
import { getMenuBarStatusPresentation } from "./lib/menu-bar-status";
import { getControlPreferences } from "./lib/preferences";

function getErrorMessage(caught: unknown): string {
  return caught instanceof Error ? caught.message : "Unknown error";
}

function getActionIcon(action: MenuBarCommandAction): Icon {
  switch (action.command) {
    case DENON_COMMANDS.powerOn:
      return Icon.Power;
    case DENON_COMMANDS.standby:
      return Icon.Moon;
    case DENON_COMMANDS.volumeUp:
      return Icon.Plus;
    case DENON_COMMANDS.volumeDown:
      return Icon.Minus;
    case DENON_COMMANDS.muteOn:
      return Icon.SpeakerOff;
    case DENON_COMMANDS.muteOff:
      return Icon.Speaker;
    default:
      return action.command.startsWith("SI") ? Icon.Switch : Icon.Clock;
  }
}

export default function Command() {
  const [status, setStatus] = useState<DenonStatus | null>(null);
  const [favoriteInputs, setFavoriteInputs] = useState<DenonInput[]>([]);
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

  const loadFavoriteInputs = useCallback(async () => {
    try {
      setFavoriteInputs(await getFavoriteInputs());
    } catch (caught) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could not load input favorites",
        message: getErrorMessage(caught),
      });
    }
  }, []);

  const runCommand = useCallback(
    async (action: MenuBarCommandAction) => {
      try {
        setLoading(true);
        setError(null);
        await sendControl(await getControlPreferences(), action.command);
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

  const openSleepTimerCommand = useCallback(async () => {
    try {
      await launchCommand({
        name: "set-sleep-timer",
        type: LaunchType.UserInitiated,
      });
    } catch (caught) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could not open sleep timer",
        message: getErrorMessage(caught),
      });
    }
  }, []);

  useEffect(() => {
    void loadStatus();
    void loadFavoriteInputs();
  }, [loadFavoriteInputs, loadStatus]);

  const refreshMenuBar = useCallback(async () => {
    await Promise.all([loadStatus(), loadFavoriteInputs()]);
  }, [loadFavoriteInputs, loadStatus]);

  const presentation = getMenuBarStatusPresentation(status, error);
  const menuBarInputActions = getMenuBarInputActions(favoriteInputs);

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
        {MENU_BAR_CONTROL_ACTIONS.map((action) => (
          <MenuBarExtra.Item
            key={action.command}
            icon={getActionIcon(action)}
            title={action.title}
            onAction={() => void runCommand(action)}
          />
        ))}
        <MenuBarExtra.Item
          icon={Icon.Clock}
          title="Sleep Timer"
          onAction={() => void openSleepTimerCommand()}
        />
      </MenuBarExtra.Section>

      {menuBarInputActions.length > 0 ? (
        <MenuBarExtra.Section title={MENU_BAR_FAVORITE_INPUTS_SECTION_TITLE}>
          {menuBarInputActions.map((action) => (
            <MenuBarExtra.Item
              key={action.command}
              icon={getActionIcon(action)}
              title={action.title}
              onAction={() => void runCommand(action)}
            />
          ))}
        </MenuBarExtra.Section>
      ) : null}

      <MenuBarExtra.Section>
        <MenuBarExtra.Item
          icon={Icon.ArrowClockwise}
          title="Refresh"
          onAction={() => void refreshMenuBar()}
        />
      </MenuBarExtra.Section>
    </MenuBarExtra>
  );
}
