import {
  DENON_COMMANDS,
  DENON_INPUT_OPTIONS,
  DENON_SLEEP_TIMER_OPTIONS,
  DenonCommand,
  formatInputCommand,
  formatSleepTimerCommand,
} from "./format";

export interface MenuBarCommandAction {
  title: string;
  subtitle?: string;
  command: DenonCommand;
  successTitle: string;
}

export const MENU_BAR_CONTROL_ACTIONS: MenuBarCommandAction[] = [
  {
    title: "Power on",
    command: DENON_COMMANDS.powerOn,
    successTitle: "Power on sent",
  },
  {
    title: "Standby",
    command: DENON_COMMANDS.standby,
    successTitle: "Standby sent",
  },
  {
    title: "Volume up",
    command: DENON_COMMANDS.volumeUp,
    successTitle: "Volume up sent",
  },
  {
    title: "Volume down",
    command: DENON_COMMANDS.volumeDown,
    successTitle: "Volume down sent",
  },
  {
    title: "Mute on",
    command: DENON_COMMANDS.muteOn,
    successTitle: "Mute on sent",
  },
  {
    title: "Mute off",
    command: DENON_COMMANDS.muteOff,
    successTitle: "Mute off sent",
  },
];

export const MENU_BAR_INPUT_ACTIONS: MenuBarCommandAction[] =
  DENON_INPUT_OPTIONS.map((input) => ({
    title: input.label,
    subtitle: input.description,
    command: formatInputCommand(input.value),
    successTitle: `Input set to ${input.label}`,
  }));

export const MENU_BAR_SLEEP_TIMER_ACTIONS: MenuBarCommandAction[] =
  DENON_SLEEP_TIMER_OPTIONS.map((timer) => ({
    title: timer.label,
    command: formatSleepTimerCommand(timer.value),
    successTitle: `Sleep timer set to ${timer.label}`,
  }));
