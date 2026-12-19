import {
  Action,
  ActionPanel,
  Icon,
  List,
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
import { getControlPreferences } from "./lib/preferences";

function getErrorMessage(caught: unknown): string {
  return caught instanceof Error ? caught.message : "Unknown error";
}

export default function Command() {
  return <InputPicker />;
}

export function InputPicker({ onChange }: { onChange?: () => Promise<void> }) {
  const [favoriteInputs, setFavoriteInputState] = useState<DenonInput[]>([]);
  const [isLoadingFavorites, setIsLoadingFavorites] = useState(true);

  useEffect(() => {
    async function loadFavoriteInputs() {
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

  async function setInput(input: (typeof DENON_INPUT_OPTIONS)[number]) {
    try {
      await sendCommand(
        await getControlPreferences(),
        formatInputCommand(input.value),
      );
      await onChange?.();
      await showToast({
        style: Toast.Style.Success,
        title: `Input switch to ${input.label} sent`,
      });
    } catch (caught) {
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
      await onChange?.();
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
