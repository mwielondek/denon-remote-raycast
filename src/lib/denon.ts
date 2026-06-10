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

export async function sendCommand(endpoint: DenonEndpoint, command: DenonCommand): Promise<string[]> {
  return sendCommands(endpoint, [command]);
}

export async function queryStatus(endpoint: DenonEndpoint): Promise<DenonStatus> {
  const responses = await sendCommands(endpoint, [
    DENON_COMMANDS.queryPower,
    DENON_COMMANDS.queryVolume,
    DENON_COMMANDS.queryMute,
  ]);

  return {
    power: parsePowerStatus(responses[0] ?? ""),
    volume: parseVolumeStatus(responses[1] ?? ""),
    muted: parseMuteStatus(responses[2] ?? ""),
  };
}

export function sendCommands(endpoint: DenonEndpoint, commands: DenonCommand[]): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const responses: string[] = [];
    let commandIndex = 0;
    let settled = false;

    const socket = net.createConnection({ host: endpoint.host, port: endpoint.port });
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

    socket.on("connect", writeNextCommand);

    socket.on("data", (data: string) => {
      const parts = data
        .split(/\r\n?|\n/)
        .map((part) => part.trim())
        .filter(Boolean);

      responses.push(...parts);
      commandIndex += parts.length;

      if (commandIndex >= commands.length) {
        finish();
        return;
      }

      writeNextCommand();
    });

    socket.on("timeout", () => {
      finish(new Error("Timed out connecting to Denon DRA-N5"));
    });

    socket.on("error", (error) => {
      finish(new Error(`Could not connect to Denon DRA-N5: ${error.message}`));
    });

    socket.on("close", () => {
      if (!settled && commandIndex >= commands.length) {
        finish();
      }
    });
  });
}
