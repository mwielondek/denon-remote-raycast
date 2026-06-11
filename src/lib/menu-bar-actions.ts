import {
  DENON_COMMANDS,
  DENON_INPUT_OPTIONS,
  DenonCommand,
  DenonInput,
  formatInputCommand,
} from "./format";
import { filterFavoriteInputOptions } from "./input-favorites";

export interface MenuBarCommandAction {
  title: string;
  subtitle?: string;
  denonCommand: DenonCommand;
  commandName: string;
  launchContext?: Record<string, string>;
}

export const MENU_BAR_FAVORITE_INPUTS_SECTION_TITLE = "Favorite Inputs";

export const MENU_BAR_CONTROL_ACTIONS: MenuBarCommandAction[] = [
  {
    title: "Power on",
    denonCommand: DENON_COMMANDS.powerOn,
    commandName: "power-on",
  },
  {
    title: "Standby",
    denonCommand: DENON_COMMANDS.standby,
    commandName: "standby",
  },
  {
    title: "Volume up",
    denonCommand: DENON_COMMANDS.volumeUp,
    commandName: "volume-up",
  },
  {
    title: "Volume down",
    denonCommand: DENON_COMMANDS.volumeDown,
    commandName: "volume-down",
  },
  {
    title: "Mute on",
    denonCommand: DENON_COMMANDS.muteOn,
    commandName: "mute-on",
  },
  {
    title: "Mute off",
    denonCommand: DENON_COMMANDS.muteOff,
    commandName: "mute-off",
  },
];

export function getMenuBarInputActions(
  favoriteInputs: DenonInput[],
): MenuBarCommandAction[] {
  return filterFavoriteInputOptions(DENON_INPUT_OPTIONS, favoriteInputs).map(
    (input) => ({
      title: input.label,
      denonCommand: formatInputCommand(input.value),
      commandName: "set-input",
      launchContext: { input: input.value },
    }),
  );
}
