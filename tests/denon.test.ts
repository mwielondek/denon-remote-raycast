import http from "node:http";
import net from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { queryStatus, sendCommand, sendCommands } from "../src/lib/denon";

const servers: net.Server[] = [];
const httpServers: http.Server[] = [];

async function startServer(
  onData: (socket: net.Socket, data: string) => void,
): Promise<{ host: string; port: number }> {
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

async function startConnectionServer(
  onConnection: (socket: net.Socket) => void,
): Promise<{ host: string; port: number }> {
  const server = net.createServer(onConnection);

  servers.push(server);

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Test server did not expose a TCP port");
  }

  return { host: "127.0.0.1", port: address.port };
}

async function startRenderingControlServer(
  onRequest: (body: string) => string,
): Promise<{ upnpPort: number }> {
  const server = http.createServer((request, response) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => {
      response.writeHead(200, { "Content-Type": "text/xml" });
      response.end(onRequest(body));
    });
  });

  httpServers.push(server);

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Test HTTP server did not expose a TCP port");
  }

  return { upnpPort: address.port };
}

function buildRenderingControlResponse(
  action: string,
  body = "",
): string {
  return [
    '<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/">',
    "<s:Body>",
    `<u:${action}Response xmlns:u="urn:schemas-upnp-org:service:RenderingControl:1">`,
    body,
    `</u:${action}Response>`,
    "</s:Body>",
    "</s:Envelope>",
  ].join("");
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
  await Promise.all(
    httpServers.splice(0).map(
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

    await expect(
      sendCommand({ ...endpoint, timeoutMs: 1000 }, "MVUP"),
    ).resolves.toEqual(["MVUP"]);
  });

  it("times out when the receiver does not respond", async () => {
    const endpoint = await startServer(() => undefined);

    await expect(
      sendCommand({ ...endpoint, timeoutMs: 50 }, "MVUP"),
    ).rejects.toThrow("Timed out waiting for Denon CEOL receiver");
  });

  it("sends mute commands through UPnP RenderingControl", async () => {
    const requests: string[] = [];
    const upnpEndpoint = await startRenderingControlServer((body) => {
      requests.push(body);
      return buildRenderingControlResponse("SetMute");
    });
    const endpoint = await startServer(() => undefined);

    await expect(
      sendCommand({ ...endpoint, ...upnpEndpoint, timeoutMs: 1000 }, "MUOFF"),
    ).resolves.toEqual([]);
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain("<u:SetMute");
    expect(requests[0]).toContain("<DesiredMute>0</DesiredMute>");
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

    await expect(
      sendCommands({ ...endpoint, timeoutMs: 1000 }, ["PW?", "MV?", "MU?"]),
    ).resolves.toEqual(["PW?", "MV?", "MU?"]);
    expect(received).toEqual(["PW?\r", "MV?\r", "MU?\r"]);
  });

  it("waits for a full CR-terminated response before sending the next command", async () => {
    const received: string[] = [];
    const endpoint = await startServer((socket, data) => {
      received.push(data);

      if (data === "PW?\r") {
        socket.write("PW");
        setTimeout(() => socket.write("ON\r"), 10);
        return;
      }

      if (data === "MV?\r") {
        socket.write("MV05\r");
        socket.end();
      }
    });

    await expect(
      sendCommands({ ...endpoint, timeoutMs: 1000 }, ["PW?", "MV?"]),
    ).resolves.toEqual(["PWON", "MV05"]);
    expect(received).toEqual(["PW?\r", "MV?\r"]);
  });

  it("rejects when the receiver closes before all responses arrive", async () => {
    const endpoint = await startServer((socket) => {
      socket.end();
    });

    await expect(
      sendCommands({ ...endpoint, timeoutMs: 1000 }, ["PW?"]),
    ).rejects.toThrow(
      "Connection closed before Denon CEOL receiver responded",
    );
  });
});

describe("queryStatus", () => {
  it("parses status by response prefix and ignores unrelated lines", async () => {
    const upnpEndpoint = await startRenderingControlServer(() =>
      buildRenderingControlResponse(
        "GetMute",
        "<CurrentMute>0</CurrentMute>",
      ),
    );
    const endpoint = await startServer((socket, data) => {
      if (data === "PW?\r") {
        socket.write("SIUSB/IPOD\rPWON\r");
        return;
      }

      if (data === "MV?\r") {
        socket.write("MV09\r");
        return;
      }

      socket.end();
    });

    await expect(
      queryStatus({ ...endpoint, ...upnpEndpoint, timeoutMs: 1000 }),
    ).resolves.toEqual({
      power: "on",
      volume: 9,
      muted: false,
    });
  });

  it("retries once when the first status connection closes before responding", async () => {
    const upnpEndpoint = await startRenderingControlServer(() =>
      buildRenderingControlResponse(
        "GetMute",
        "<CurrentMute>0</CurrentMute>",
      ),
    );
    let connectionCount = 0;
    const endpoint = await startConnectionServer((socket) => {
      connectionCount += 1;

      if (connectionCount === 1) {
        socket.destroy();
        return;
      }

      socket.on("data", (buffer) => {
        const data = buffer.toString("ascii");

        if (data === "PW?\r") {
          socket.write("PWON\r");
          return;
        }

        if (data === "MV?\r") {
          socket.write("MV09\r");
          return;
        }

        socket.end();
      });
    });

    await expect(
      queryStatus({ ...endpoint, ...upnpEndpoint, timeoutMs: 1000 }),
    ).resolves.toEqual({
      power: "on",
      volume: 9,
      muted: false,
    });
    expect(connectionCount).toBe(2);
  });

  it("returns status without mute when the receiver does not answer mute queries", async () => {
    const endpoint = await startServer((socket, data) => {
      if (data === "PW?\r") {
        socket.write("PWON\r");
        return;
      }

      if (data === "MV?\r") {
        socket.write("MV09\r");
      }
    });

    await expect(queryStatus({ ...endpoint, timeoutMs: 50 })).resolves.toEqual({
      power: "on",
      volume: 9,
      muted: null,
    });
  });
});
