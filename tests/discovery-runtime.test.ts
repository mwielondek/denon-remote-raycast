import { EventEmitter } from "node:events";
import { afterEach, describe, expect, it, vi } from "vitest";

const ssdpResponse = [
  "HTTP/1.1 200 OK",
  "LOCATION: http://192.168.1.32:8080/description.xml",
  "",
  "",
].join("\r\n");

const descriptionXml =
  "<root><device><friendlyName>Denon CEOL piccolo</friendlyName><manufacturer>DENON</manufacturer><modelName>DRA-N5</modelName></device></root>";

function createSocketMock(onSend: (socket: EventEmitter) => void) {
  const socket = Object.assign(new EventEmitter(), {
    bind: vi.fn((_port: number, callback: () => void) => callback()),
    close: vi.fn(() => socket.emit("close")),
    send: vi.fn(() => onSend(socket)),
    setBroadcast: vi.fn(),
    setMulticastTTL: vi.fn(),
  });

  return socket;
}

function mockDgram(onSend: (socket: EventEmitter) => void) {
  vi.doMock("node:dgram", () => {
    const dgram = {
      createSocket: vi.fn(() => createSocketMock(onSend)),
    };

    return {
      default: dgram,
      ...dgram,
    };
  });
}

function mockBonjour(serviceName: string) {
  const destroy = vi.fn();
  const Bonjour = vi.fn(function () {
    return {
      destroy,
      find: vi.fn(
        (_options: { type: string }, callback: (service: unknown) => void) => {
          callback({
            name: serviceName,
            host: `${serviceName.toLowerCase().replaceAll(" ", "-")}.local`,
            addresses: ["192.168.1.33"],
            type: "raop",
          });
        },
      ),
    };
  });

  vi.doMock("bonjour-service", () => ({
    Bonjour,
  }));

  return destroy;
}

afterEach(() => {
  vi.resetModules();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("discoverViaSsdp", () => {
  it("ignores malformed and third-party locations and refuses redirects", async () => {
    mockDgram((socket) => {
      for (const host of ["other.local", "[", "192.168.1.32"]) {
        socket.emit(
          "message",
          Buffer.from(ssdpResponse.replace("192.168.1.32", host)),
          { address: "192.168.1.32" },
        );
      }
    });
    const fetchDescription = vi.fn(async () => ({
      ok: false,
      text: async () => descriptionXml,
    }));
    vi.stubGlobal("fetch", fetchDescription);
    const { discoverViaSsdp } = await import("../src/lib/discovery");
    await expect(discoverViaSsdp(5)).resolves.toEqual([]);
    expect(fetchDescription).toHaveBeenCalledExactlyOnceWith(
      "http://192.168.1.32:8080/description.xml",
      expect.objectContaining({ redirect: "error" }),
    );
  });

  it("bounds both the queue and simultaneous requests during a burst", async () => {
    mockDgram((socket) => {
      for (let i = 0; i < 100; i++)
        socket.emit(
          "message",
          Buffer.from(ssdpResponse.replace(".xml", i + ".xml")),
          { address: "192.168.1.32" },
        );
    });
    let active = 0;
    let peak = 0;
    const fetchDescription = vi.fn(async () => {
      peak = Math.max(peak, ++active);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active--;
      return new Response(descriptionXml);
    });
    vi.stubGlobal("fetch", fetchDescription);
    const { discoverViaSsdp } = await import("../src/lib/discovery");
    expect(await discoverViaSsdp(5)).toHaveLength(1);
    expect(peak).toBe(4);
    expect(fetchDescription).toHaveBeenCalledTimes(24);
    expect(active).toBe(0);
  });

  it.each([false, true])(
    "cancels oversized descriptions with declared length %s",
    async (declared) => {
      mockDgram((socket) =>
        socket.emit("message", Buffer.from(ssdpResponse), {
          address: "192.168.1.32",
        }),
      );
      const cancel = vi.fn();
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(Buffer.from(descriptionXml));
          controller.enqueue(Buffer.alloc(128 * 1024));
        },
        cancel,
      });
      const headers = declared ? { "content-length": "9999999" } : undefined;
      vi.stubGlobal("fetch", async () => new Response(body, { headers }));
      const { discoverViaSsdp } = await import("../src/lib/discovery");
      expect(await discoverViaSsdp(5)).toEqual([]);
      expect(cancel).toHaveBeenCalledOnce();
    },
  );

  it("waits for pending device-description fetches before returning", async () => {
    mockDgram((socket) => {
      setTimeout(
        () =>
          socket.emit("message", Buffer.from(ssdpResponse), {
            address: "192.168.1.32",
          }),
        0,
      );
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        return new Response(descriptionXml);
      }),
    );

    const { discoverViaSsdp } = await import("../src/lib/discovery");

    await expect(discoverViaSsdp(5)).resolves.toEqual([
      {
        name: "Denon CEOL piccolo",
        manufacturer: "DENON",
        modelName: "DRA-N5",
        host: "192.168.1.32",
        source: "ssdp",
      },
    ]);
  });
});

describe("discoverDenonDevices", () => {
  it("merges SSDP and Bonjour candidates instead of stopping after SSDP", async () => {
    mockDgram((socket) => {
      setTimeout(
        () =>
          socket.emit("message", Buffer.from(ssdpResponse), {
            address: "192.168.1.32",
          }),
        0,
      );
    });
    mockBonjour("Denon AirPlay");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(descriptionXml)),
    );

    const discovery = await import("../src/lib/discovery");
    const candidates = await (
      discovery.discoverDenonDevices as (timeoutMs?: number) => Promise<unknown>
    )(5);

    expect(candidates).toEqual([
      {
        name: "Denon CEOL piccolo",
        manufacturer: "DENON",
        modelName: "DRA-N5",
        host: "192.168.1.32",
        source: "ssdp",
      },
      {
        name: "Denon AirPlay",
        manufacturer: "unknown",
        modelName: "unknown",
        host: "192.168.1.33",
        source: "bonjour",
      },
    ]);
  });
});
