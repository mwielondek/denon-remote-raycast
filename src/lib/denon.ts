import net from "node:net";
import {
  DENON_COMMANDS,
  DenonCommand,
  DenonStatus,
  parsePowerStatus,
  parseVolumeStatus,
  withCarriageReturn,
} from "./format";

export interface DenonEndpoint {
  host: string;
  port: number;
  timeoutMs: number;
  upnpPort?: number;
}

const STATUS_QUERY_RETRY_DELAY_MS = 150;
const DEFAULT_UPNP_PORT = 8080;
const UPNP_MUTE_QUERY_TIMEOUT_MS = 3000;
const RENDERING_CONTROL_SERVICE =
  "urn:schemas-upnp-org:service:RenderingControl:1";

class DenonTimeoutError extends Error {
  constructor() {
    super("Timed out waiting for Denon CEOL receiver");
    this.name = "DenonTimeoutError";
  }
}

export async function sendCommand(
  endpoint: DenonEndpoint,
  command: DenonCommand,
): Promise<string[]> {
  if (isMuteStateCommand(command)) {
    await setUpnpMute(endpoint, command === DENON_COMMANDS.muteOn);
    return [];
  }

  return sendCommands(endpoint, [command]);
}

function findLastResponseWithPrefix(
  responses: string[],
  prefix: string,
): string | undefined {
  for (let index = responses.length - 1; index >= 0; index -= 1) {
    const response = responses[index];

    if (response?.toUpperCase().startsWith(prefix)) {
      return response;
    }
  }

  return undefined;
}

export async function queryStatus(
  endpoint: DenonEndpoint,
): Promise<DenonStatus> {
  const responses = await queryStatusResponses(endpoint);
  const muted = await queryOptionalUpnpMute(endpoint);

  const powerResponse = findLastResponseWithPrefix(responses, "PW");
  const volumeResponse = findLastResponseWithPrefix(responses, "MV");

  return {
    power: parsePowerStatus(powerResponse ?? ""),
    volume: parseVolumeStatus(volumeResponse ?? ""),
    muted,
  };
}

async function queryStatusResponses(
  endpoint: DenonEndpoint,
): Promise<string[]> {
  return queryRequiredStatusResponses(endpoint);
}

async function queryRequiredStatusResponses(
  endpoint: DenonEndpoint,
): Promise<string[]> {
  try {
    return await sendRequiredStatusQueryCommands(endpoint);
  } catch {
    await delay(STATUS_QUERY_RETRY_DELAY_MS);
    return sendRequiredStatusQueryCommands(endpoint);
  }
}

function isMuteStateCommand(
  command: DenonCommand,
): command is typeof DENON_COMMANDS.muteOn | typeof DENON_COMMANDS.muteOff {
  return (
    command === DENON_COMMANDS.muteOn || command === DENON_COMMANDS.muteOff
  );
}

function sendRequiredStatusQueryCommands(
  endpoint: DenonEndpoint,
): Promise<string[]> {
  return sendCommands(endpoint, [
    DENON_COMMANDS.queryPower,
    DENON_COMMANDS.queryVolume,
  ]);
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

export function sendCommands(
  endpoint: DenonEndpoint,
  commands: DenonCommand[],
): Promise<string[]> {
  if (commands.length === 0) {
    return Promise.resolve([]);
  }

  return new Promise((resolve, reject) => {
    const responses: string[] = [];
    let commandIndex = 0;
    let responseBuffer = "";
    let settled = false;

    const socket = net.createConnection({
      host: endpoint.host,
      port: endpoint.port,
    });
    socket.setEncoding("ascii");
    socket.setTimeout(endpoint.timeoutMs);

    function finish(error?: Error) {
      if (settled) {
        return;
      }

      settled = true;
      socket.removeAllListeners();
      socket.destroy();

      if (error) {
        reject(error);
      } else {
        resolve(responses);
      }
    }

    function writeNextCommand() {
      const command = commands[commandIndex];

      if (!command) {
        finish();
        return;
      }

      socket.write(withCarriageReturn(command));
    }

    function responseMatchesCommand(
      response: string,
      command: DenonCommand,
    ): boolean {
      if (command.startsWith("PW")) {
        return response.startsWith("PW");
      }

      if (command.startsWith("MV")) {
        return response.startsWith("MV");
      }

      if (command.startsWith("MU")) {
        return response.startsWith("MU");
      }

      return false;
    }

    function processResponseLine(response: string) {
      const cleanedResponse = response.trim();

      if (!cleanedResponse) {
        return;
      }

      responses.push(cleanedResponse);

      const command = commands[commandIndex];
      if (
        command &&
        responseMatchesCommand(cleanedResponse.toUpperCase(), command)
      ) {
        commandIndex += 1;
      }
    }

    socket.on("connect", writeNextCommand);

    socket.on("data", (data: string) => {
      const previousCommandIndex = commandIndex;
      responseBuffer += data;

      const parts = responseBuffer.split(/\r\n?|\n/);
      responseBuffer = parts.pop() ?? "";

      for (const part of parts) {
        processResponseLine(part);
      }

      if (commandIndex >= commands.length) {
        finish();
        return;
      }

      if (commandIndex > previousCommandIndex) {
        writeNextCommand();
      }
    });

    socket.on("timeout", () => {
      finish(new DenonTimeoutError());
    });

    socket.on("error", (error) => {
      finish(
        new Error(`Could not connect to Denon CEOL receiver: ${error.message}`),
      );
    });

    socket.on("close", () => {
      if (!settled && commandIndex >= commands.length) {
        finish();
        return;
      }

      if (!settled) {
        finish(
          new Error("Connection closed before Denon CEOL receiver responded"),
        );
      }
    });
  });
}

function getUpnpControlUrl(endpoint: DenonEndpoint): string {
  return `http://${endpoint.host}:${endpoint.upnpPort ?? DEFAULT_UPNP_PORT}/RenderingControl/ctrl`;
}

function buildRenderingControlEnvelope(action: string, body: string): string {
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">',
    "<s:Body>",
    `<u:${action} xmlns:u="${RENDERING_CONTROL_SERVICE}">`,
    body,
    `</u:${action}>`,
    "</s:Body>",
    "</s:Envelope>",
  ].join("");
}

async function callRenderingControl(
  endpoint: DenonEndpoint,
  action: string,
  body: string,
  timeoutMs = endpoint.timeoutMs,
): Promise<string> {
  const response = await fetch(getUpnpControlUrl(endpoint), {
    method: "POST",
    headers: {
      "Content-Type": 'text/xml; charset="utf-8"',
      SOAPAction: `"${RENDERING_CONTROL_SERVICE}#${action}"`,
    },
    body: buildRenderingControlEnvelope(action, body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await response.text();

  if (!response.ok) {
    throw new Error(
      `Denon CEOL UPnP ${action} failed: ${response.status} ${response.statusText}`,
    );
  }

  return text;
}

function buildMuteBody(value?: boolean): string {
  const base = "<InstanceID>0</InstanceID><Channel>Master</Channel>";

  if (value === undefined) {
    return base;
  }

  return `${base}<DesiredMute>${value ? "1" : "0"}</DesiredMute>`;
}

async function setUpnpMute(
  endpoint: DenonEndpoint,
  muted: boolean,
): Promise<void> {
  // DRA-N5/RCD-N8 document MUON/MUOFF in the telnet protocol, but the tested
  // DRA-N5 ignores those commands while its UPnP RenderingControl service
  // applies mute reliably. Keep other controls on telnet and route mute here.
  await callRenderingControl(
    endpoint,
    "SetMute",
    buildMuteBody(muted),
    Math.max(endpoint.timeoutMs, 6000),
  );
}

async function queryOptionalUpnpMute(
  endpoint: DenonEndpoint,
): Promise<boolean | null> {
  try {
    const response = await callRenderingControl(
      endpoint,
      "GetMute",
      buildMuteBody(),
      Math.max(endpoint.timeoutMs, UPNP_MUTE_QUERY_TIMEOUT_MS),
    );
    const value = response.match(/<CurrentMute>([^<]+)<\/CurrentMute>/i)?.[1];

    if (value === "1" || value?.toLowerCase() === "true") {
      return true;
    }

    if (value === "0" || value?.toLowerCase() === "false") {
      return false;
    }
  } catch {
    return null;
  }

  return null;
}
