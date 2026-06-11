import {
  Cache,
  Color,
  Icon,
  LaunchType,
  MenuBarExtra,
  launchCommand,
  openExtensionPreferences,
  showToast,
  Toast,
} from "@raycast/api";
import { useCallback, useEffect, useState } from "react";
import { queryStatus } from "./lib/denon";
import { DENON_COMMANDS, DenonInput, DenonStatus } from "./lib/format";
import { getFavoriteInputs } from "./lib/input-favorites";
import {
  MENU_BAR_FAVORITE_INPUTS_SECTION_TITLE,
  MENU_BAR_CONTROL_ACTIONS,
  MenuBarCommandAction,
  getMenuBarInputActions,
} from "./lib/menu-bar-actions";
import { getMenuBarStatusPresentation } from "./lib/menu-bar-status";
import {
  getControlPreferences,
  isMissingReceiverHostError,
} from "./lib/preferences";
import {
  SETUP_REQUIRED_MESSAGE,
  openDiscoverCommand,
} from "./lib/setup-guidance";

function getErrorMessage(caught: unknown): string {
  return caught instanceof Error ? caught.message : "Unknown error";
}

const MENU_BAR_STATUS_CACHE_KEY = "last-status";
const menuBarCache = new Cache({ namespace: "menu-bar" });

function isCachedStatus(value: unknown): value is DenonStatus {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const status = value as Partial<DenonStatus>;
  const validPower =
    status.power === "on" ||
    status.power === "standby" ||
    status.power === "unknown";
  const validVolume =
    status.volume === null ||
    (typeof status.volume === "number" && Number.isInteger(status.volume));
  const validMute = status.muted === null || typeof status.muted === "boolean";

  return validPower && validVolume && validMute;
}

function readCachedStatus(): DenonStatus | null {
  const cachedStatus = menuBarCache.get(MENU_BAR_STATUS_CACHE_KEY);

  if (!cachedStatus) {
    return null;
  }

  try {
    const parsedStatus: unknown = JSON.parse(cachedStatus);
    return isCachedStatus(parsedStatus) ? parsedStatus : null;
  } catch {
    return null;
  }
}

function cacheStatus(status: DenonStatus): void {
  menuBarCache.set(MENU_BAR_STATUS_CACHE_KEY, JSON.stringify(status));
}

function getActionIcon(action: MenuBarCommandAction): Icon {
  switch (action.denonCommand) {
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
      return action.denonCommand.startsWith("SI") ? Icon.Switch : Icon.Clock;
  }
}

export default function Command() {
  const [status, setStatus] = useState<DenonStatus | null>(readCachedStatus);
  const [favoriteInputs, setFavoriteInputs] = useState<DenonInput[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setSetupRequired(false);
      const preferences = await getControlPreferences();
      const nextStatus = await queryStatus(preferences);
      setStatus(nextStatus);
      cacheStatus(nextStatus);
    } catch (caught) {
      if (isMissingReceiverHostError(caught)) {
        setSetupRequired(true);
        return;
      }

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

  const launchMenuBarAction = useCallback(
    async (action: MenuBarCommandAction) => {
      try {
        setError(null);
        await launchCommand({
          name: action.commandName,
          type: LaunchType.UserInitiated,
          context: action.launchContext,
        });
      } catch (caught) {
        const message = getErrorMessage(caught);
        setError(message);
        await showToast({
          style: Toast.Style.Failure,
          title: `Could not open ${action.title}`,
          message,
        });
      }
    },
    [],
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

  if (setupRequired && status === null) {
    return (
      <MenuBarExtra
        icon={{ source: Icon.Speaker, tintColor: Color.SecondaryText }}
        isLoading={loading}
        tooltip={SETUP_REQUIRED_MESSAGE}
      >
        <MenuBarExtra.Section title="Setup">
          <MenuBarExtra.Item
            icon={Icon.MagnifyingGlass}
            title="Open Discover"
            onAction={async () => {
              await openDiscoverCommand();
            }}
          />
          <MenuBarExtra.Item
            icon={Icon.Gear}
            title="Open Extension Preferences"
            onAction={async () => {
              await openExtensionPreferences();
            }}
          />
          <MenuBarExtra.Item
            icon={Icon.ArrowClockwise}
            title="Refresh"
            onAction={async () => {
              await refreshMenuBar();
            }}
          />
        </MenuBarExtra.Section>
      </MenuBarExtra>
    );
  }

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
            key={action.denonCommand}
            icon={getActionIcon(action)}
            title={action.title}
            onAction={async () => {
              await launchMenuBarAction(action);
            }}
          />
        ))}
        <MenuBarExtra.Item
          icon={Icon.Clock}
          title="Sleep Timer"
          onAction={async () => {
            await openSleepTimerCommand();
          }}
        />
      </MenuBarExtra.Section>

      {menuBarInputActions.length > 0 ? (
        <MenuBarExtra.Section title={MENU_BAR_FAVORITE_INPUTS_SECTION_TITLE}>
          {menuBarInputActions.map((action) => (
            <MenuBarExtra.Item
              key={action.denonCommand}
              icon={getActionIcon(action)}
              title={action.title}
              onAction={async () => {
                await launchMenuBarAction(action);
              }}
            />
          ))}
        </MenuBarExtra.Section>
      ) : null}

      <MenuBarExtra.Section>
        <MenuBarExtra.Item
          icon={Icon.ArrowClockwise}
          title="Refresh"
          onAction={async () => {
            await refreshMenuBar();
          }}
        />
      </MenuBarExtra.Section>
    </MenuBarExtra>
  );
}
