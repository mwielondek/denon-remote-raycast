export interface RawControlPreferences {
  host?: string;
  port?: string;
  timeoutMs?: string;
  maxSetVolume?: string;
}

export type ReceiverHostSource = "manual" | "discovered";

export interface ControlPreferences {
  host: string;
  hostSource: ReceiverHostSource;
  port: number;
  timeoutMs: number;
  maxSetVolume: number;
}

export interface ReceiverHostConfiguration {
  manualHost?: string;
  discoveredHost?: string;
  effectiveHost?: string;
  source?: ReceiverHostSource;
}

export class MissingReceiverHostError extends Error {
  constructor() {
    super(
      "Run Discover to select a Denon CEOL receiver, or set Manual Host Override in extension preferences",
    );
    this.name = "MissingReceiverHostError";
  }
}

export const DISCOVERED_HOST_STORAGE_KEY = "discovered-host";

function parseIntegerPreference(
  name: string,
  value: string | undefined,
  defaultValue: number,
): number {
  const effectiveValue = value?.trim() ? value.trim() : String(defaultValue);

  if (!/^\d+$/.test(effectiveValue)) {
    throw new Error(`${name} must be a decimal whole number`);
  }

  const parsed = Number(effectiveValue);

  if (!Number.isInteger(parsed)) {
    throw new Error(`${name} must be a number`);
  }

  return parsed;
}

export function parseControlPreferences(
  raw: RawControlPreferences,
  discoveredHost?: string,
): ControlPreferences {
  const manualHost = raw.host?.trim();
  const storedHost = discoveredHost?.trim();
  const host = manualHost || storedHost;

  if (!host) {
    throw new MissingReceiverHostError();
  }

  const port = parseIntegerPreference("Port", raw.port, 23);
  const timeoutMs = parseIntegerPreference("Timeout", raw.timeoutMs, 1500);
  const maxSetVolume = parseIntegerPreference(
    "Maximum Set Volume",
    raw.maxSetVolume,
    25,
  );

  if (port < 1 || port > 65535) {
    throw new Error("Port must be between 1 and 65535");
  }

  if (timeoutMs < 250 || timeoutMs > 10000) {
    throw new Error("Timeout must be between 250 and 10000 milliseconds");
  }

  if (maxSetVolume < 0 || maxSetVolume > 60) {
    throw new Error("Maximum Set Volume must be between 0 and 60");
  }

  return {
    host,
    hostSource: manualHost ? "manual" : "discovered",
    port,
    timeoutMs,
    maxSetVolume,
  };
}

export function getReceiverHostConfigurationFromValues(
  raw: RawControlPreferences,
  discoveredHost?: string,
): ReceiverHostConfiguration {
  const manualHost = raw.host?.trim() || undefined;
  const storedHost = discoveredHost?.trim() || undefined;

  if (manualHost) {
    return {
      manualHost,
      discoveredHost: storedHost,
      effectiveHost: manualHost,
      source: "manual",
    };
  }

  if (storedHost) {
    return {
      discoveredHost: storedHost,
      effectiveHost: storedHost,
      source: "discovered",
    };
  }

  return {};
}

export async function getDiscoveredHost(): Promise<string | undefined> {
  const { LocalStorage } = await import("@raycast/api");
  return LocalStorage.getItem<string>(DISCOVERED_HOST_STORAGE_KEY);
}

export async function setDiscoveredHost(host: string): Promise<void> {
  const { LocalStorage } = await import("@raycast/api");
  await LocalStorage.setItem(DISCOVERED_HOST_STORAGE_KEY, host);
}

export async function clearDiscoveredHost(): Promise<void> {
  const { LocalStorage } = await import("@raycast/api");
  await LocalStorage.removeItem(DISCOVERED_HOST_STORAGE_KEY);
}

export async function getReceiverHostConfiguration(): Promise<ReceiverHostConfiguration> {
  const { getPreferenceValues } = await import("@raycast/api");
  return getReceiverHostConfigurationFromValues(
    getPreferenceValues<RawControlPreferences>(),
    await getDiscoveredHost(),
  );
}

export async function getControlPreferences(): Promise<ControlPreferences> {
  const { getPreferenceValues } = await import("@raycast/api");
  return parseControlPreferences(
    getPreferenceValues<RawControlPreferences>(),
    await getDiscoveredHost(),
  );
}

export function isMissingReceiverHostError(
  error: unknown,
): error is MissingReceiverHostError {
  return error instanceof MissingReceiverHostError;
}
