import net from "node:net";
import {
  DENON_COMMANDS,
  DenonCommand,
  DenonStatus,
  parseMuteStatus,
  parsePowerStatus,
  parseVolumeStatus,
  withCarriageReturn,
} from "./format";

export interface DenonEndpoint {
  host: string;
  port: number;
  timeoutMs: number;
}

const STATUS_QUERY_RETRY_DELAY_MS = 150;

export async function sendCommand(
  endpoint: DenonEndpoint,
  command: DenonCommand,
): Promise<void> {
  return new Promise((resolve, reject) => {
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
        resolve();
      }
    }

    socket.on("connect", () => {
      socket.end(withCarriageReturn(command), () => finish());
    });

    socket.on("timeout", () => {
      finish(new Error("Timed out connecting to Denon CEOL receiver"));
    });

    socket.on("error", (error) => {
      finish(
        new Error(`Could not connect to Denon CEOL receiver: ${error.message}`),
      );
    });
  });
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

  const powerResponse = findLastResponseWithPrefix(responses, "PW");
  const volumeResponse = findLastResponseWithPrefix(responses, "MV");
  const muteResponse = findLastResponseWithPrefix(responses, "MU");

  return {
    power: parsePowerStatus(powerResponse ?? ""),
    volume: parseVolumeStatus(volumeResponse ?? ""),
    muted: parseMuteStatus(muteResponse ?? ""),
  };
}

async function queryStatusResponses(
  endpoint: DenonEndpoint,
): Promise<string[]> {
  try {
    return await sendStatusQueryCommands(endpoint);
  } catch {
    await delay(STATUS_QUERY_RETRY_DELAY_MS);
    return sendStatusQueryCommands(endpoint);
  }
}

function sendStatusQueryCommands(endpoint: DenonEndpoint): Promise<string[]> {
  return sendCommands(endpoint, [
    DENON_COMMANDS.queryPower,
    DENON_COMMANDS.queryVolume,
    DENON_COMMANDS.queryMute,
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
      finish(new Error("Timed out connecting to Denon CEOL receiver"));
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
