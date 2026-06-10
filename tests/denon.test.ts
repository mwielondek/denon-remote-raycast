import net from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { sendCommand, sendCommands } from "../src/lib/denon";

const servers: net.Server[] = [];

async function startServer(onData: (socket: net.Socket, data: string) => void): Promise<{ host: string; port: number }> {
  const server = net.createServer((socket) => {
    socket.on("data", (buffer) => onData(socket, buffer.toString("ascii")));
  });

  servers.push(server);

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Test server did not expose a TCP port");
  }

  return { host: "127.0.0.1", port: address.port };
}

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
        }),
    ),
  );
});

describe("sendCommand", () => {
  it("sends a CR-terminated command and returns the response", async () => {
    const endpoint = await startServer((socket, data) => {
      expect(data).toBe("MVUP\r");
      socket.write("MVUP\r");
      socket.end();
    });

    await expect(sendCommand({ ...endpoint, timeoutMs: 1000 }, "MVUP")).resolves.toEqual(["MVUP"]);
  });

  it("times out when the receiver does not respond", async () => {
    const endpoint = await startServer(() => undefined);

    await expect(sendCommand({ ...endpoint, timeoutMs: 50 }, "MVUP")).rejects.toThrow(
      "Timed out connecting to Denon DRA-N5",
    );
  });
});

describe("sendCommands", () => {
  it("sends commands sequentially on one connection", async () => {
    const received: string[] = [];
    const endpoint = await startServer((socket, data) => {
      received.push(data);
      socket.write(data);

      if (received.length === 3) {
        socket.end();
      }
    });

    await expect(sendCommands({ ...endpoint, timeoutMs: 1000 }, ["PW?", "MV?", "MU?"])).resolves.toEqual([
      "PW?",
      "MV?",
      "MU?",
    ]);
    expect(received).toEqual(["PW?\r", "MV?\r", "MU?\r"]);
  });
});
