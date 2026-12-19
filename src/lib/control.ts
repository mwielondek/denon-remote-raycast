import { sendCommand, sendCommands } from "./denon";
import {
  DENON_COMMANDS,
  DenonCommand,
  formatSetVolumeCommand,
  parseVolumeStatus,
} from "./format";
import { ControlPreferences } from "./preferences";

export async function sendControl(
  preferences: ControlPreferences,
  command: DenonCommand,
) {
  if (command !== DENON_COMMANDS.volumeUp) {
    return sendCommand(preferences, command);
  }

  // An absolute target keeps concurrent increases within the configured limit.
  const [reply] = await sendCommands(preferences, [DENON_COMMANDS.queryVolume]);
  const level = parseVolumeStatus(reply);
  if (level === null) throw new Error("Could not read the current volume");
  if (level >= preferences.maxSetVolume) {
    throw new Error(`Volume limit reached (${preferences.maxSetVolume})`);
  }
  await sendCommand(
    preferences,
    formatSetVolumeCommand(level + 1, preferences.maxSetVolume),
  );
}
