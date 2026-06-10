export type PowerStatus = "on" | "standby" | "unknown";

export interface DenonStatus {
  power: PowerStatus;
  volume: number | null;
  muted: boolean | null;
}

export const DENON_COMMANDS = {
  powerOn: "PWON",
  standby: "PWSTANDBY",
  volumeUp: "MVUP",
  volumeDown: "MVDOWN",
  muteOn: "MUON",
  muteOff: "MUOFF",
  queryPower: "PW?",
  queryVolume: "MV?",
  queryMute: "MU?",
} as const;

export type DenonCommand =
  | (typeof DENON_COMMANDS)[keyof typeof DENON_COMMANDS]
  | `MV${string}`;

export function withCarriageReturn(command: DenonCommand): string {
  return `${command}\r`;
}

export function parseSetVolumeInput(input: string): number {
  const normalizedInput = input.trim();

  if (!/^\d+$/.test(normalizedInput)) {
    throw new Error("Volume must be a whole number from 0 to 60");
  }

  return Number(normalizedInput);
}

export function formatSetVolumeCommand(
  level: number,
  maxSetVolume: number,
): DenonCommand {
  if (!Number.isInteger(level)) {
    throw new Error("Volume must be a whole number");
  }

  if (level < 0 || level > 60) {
    throw new Error("Volume must be between 0 and 60");
  }

  if (level > maxSetVolume) {
    throw new Error(
      `Volume ${level} is above your safety maximum of ${maxSetVolume}`,
    );
  }

  return `MV${level.toString().padStart(2, "0")}`;
}

function cleanResponse(response: string): string {
  return response.trim().toUpperCase();
}

export function parsePowerStatus(response: string): PowerStatus {
  const cleaned = cleanResponse(response);

  if (cleaned === "PWON") {
    return "on";
  }

  if (cleaned === "PWSTANDBY") {
    return "standby";
  }

  return "unknown";
}

export function parseVolumeStatus(response: string): number | null {
  const match = cleanResponse(response).match(/^MV(\d{2})$/);
  return match ? Number(match[1]) : null;
}

export function parseMuteStatus(response: string): boolean | null {
  const cleaned = cleanResponse(response);

  if (cleaned === "MUON") {
    return true;
  }

  if (cleaned === "MUOFF") {
    return false;
  }

  return null;
}
