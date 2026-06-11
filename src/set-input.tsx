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
import { useEffect, useState } from "react";
import { sendCommand } from "./lib/denon";
import {
  DENON_INPUT_OPTIONS,
  DenonInput,
  formatInputCommand,
} from "./lib/format";
import {
  getFavoriteInputs,
  setFavoriteInputs,
  toggleFavoriteInput,
} from "./lib/input-favorites";
import { refreshMenuBarCommand } from "./lib/menu-bar-refresh";
import {
  getControlPreferences,
  isMissingReceiverHostError,
} from "./lib/preferences";
import {
  SetupRequiredView,
  showSetupRequiredToast,
} from "./lib/setup-guidance";

function getErrorMessage(caught: unknown): string {
  return caught instanceof Error ? caught.message : "Unknown error";
}

interface LaunchContext {
  input?: string;
}

function findInputOption(input: string | undefined) {
  return DENON_INPUT_OPTIONS.find((option) => option.value === input);
}

export default function Command(
  props: LaunchProps<{ launchContext?: LaunchContext }>,
) {
  const [favoriteInputs, setFavoriteInputState] = useState<DenonInput[]>([]);
  const [isLoadingFavorites, setIsLoadingFavorites] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const directInput = findInputOption(props.launchContext?.input);

  useEffect(() => {
    async function loadFavoriteInputs() {
      try {
        await getControlPreferences();
        setSetupRequired(false);
      } catch (caught) {
        if (isMissingReceiverHostError(caught)) {
          setSetupRequired(true);
          return;
        }

        await showToast({
          style: Toast.Style.Failure,
          title: "Could not load receiver settings",
          message: getErrorMessage(caught),
        });
        return;
      }

      try {
        setFavoriteInputState(await getFavoriteInputs());
      } catch (caught) {
        await showToast({
          style: Toast.Style.Failure,
          title: "Could not load input favorites",
          message: getErrorMessage(caught),
        });
      } finally {
        setIsLoadingFavorites(false);
      }
    }

    void loadFavoriteInputs();
  }, []);

  useEffect(() => {
    if (props.launchContext?.input === undefined) {
      return;
    }

    if (directInput === undefined) {
      void showToast({
        style: Toast.Style.Failure,
        title: "Could not set input",
        message: `Unknown input: ${props.launchContext.input}`,
      });
      return;
    }

    void setInput(directInput, { closeAfterSuccess: true });
  }, [directInput, props.launchContext?.input]);

  async function setInput(
    input: (typeof DENON_INPUT_OPTIONS)[number],
    options?: { closeAfterSuccess?: boolean },
  ) {
    try {
      await sendCommand(
        await getControlPreferences(),
        formatInputCommand(input.value),
      );
      await showToast({
        style: Toast.Style.Success,
        title: `Input set to ${input.label}`,
      });
      await refreshMenuBarCommand();
      if (options?.closeAfterSuccess) {
        await closeMainWindow({
          clearRootSearch: true,
          popToRootType: PopToRootType.Immediate,
        });
      }
    } catch (caught) {
      if (isMissingReceiverHostError(caught)) {
        await showSetupRequiredToast();
        return;
      }

      await showToast({
        style: Toast.Style.Failure,
        title: `Could not set input to ${input.label}`,
        message: getErrorMessage(caught),
      });
    }
  }

  async function toggleInputFavorite(input: DenonInput, label: string) {
    const nextFavorites = toggleFavoriteInput(favoriteInputs, input);

    try {
      await setFavoriteInputs(nextFavorites);
      setFavoriteInputState(nextFavorites);
      await showToast({
        style: Toast.Style.Success,
        title: nextFavorites.includes(input)
          ? `Added ${label} to menu bar`
          : `Removed ${label} from menu bar`,
      });
    } catch (caught) {
      await showToast({
        style: Toast.Style.Failure,
        title: `Could not update ${label}`,
        message: getErrorMessage(caught),
      });
    }
  }

  if (props.launchContext?.input !== undefined) {
    return null;
  }

  if (setupRequired) {
    return <SetupRequiredView />;
  }

  return (
    <List
      isLoading={isLoadingFavorites}
      searchBarPlaceholder="Search Denon CEOL inputs"
    >
      {DENON_INPUT_OPTIONS.map((input) => {
        const isFavorite = favoriteInputs.includes(input.value);

        return (
          <List.Item
            key={input.value}
            icon={Icon.Switch}
            title={input.label}
            subtitle={input.description}
            accessories={
              isFavorite
                ? [{ icon: Icon.Star, tooltip: "Shown in menu bar" }]
                : []
            }
            actions={
              <ActionPanel>
                <Action
                  title="Set Input"
                  icon={Icon.Switch}
                  onAction={() => void setInput(input)}
                />
                <Action
                  title={
                    isFavorite
                      ? "Remove from Menu Bar Favorites"
                      : "Add to Menu Bar Favorites"
                  }
                  icon={isFavorite ? Icon.StarDisabled : Icon.Star}
                  onAction={() =>
                    void toggleInputFavorite(input.value, input.label)
                  }
                />
              </ActionPanel>
            }
          />
        );
      })}
    </List>
  );
}
