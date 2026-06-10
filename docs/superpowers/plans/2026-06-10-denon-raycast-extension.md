# Denon Raycast Extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Phase 1 of a Raycast extension that controls a Denon DRA-N5 over TCP port 23, supports LAN discovery, and protects direct volume setting with a default maximum of 25.

**Architecture:** Keep Raycast command files thin. Shared `src/lib/*` modules own protocol formatting, preference parsing, TCP communication, status parsing, and discovery. Daily control commands use short-lived TCP connections; discovery uses SSDP first and Bonjour/mDNS as a fallback.

**Tech Stack:** Raycast Extensions API, TypeScript, Node.js `net`/`dgram`, React for Raycast views, Vitest for unit tests, `bonjour-service` for mDNS fallback.

---

## File Structure

- Create `package.json`: Raycast extension manifest, command definitions, global preferences, scripts, dependencies.
- Create `tsconfig.json`: TypeScript settings for Raycast and tests.
- Create `.gitignore`: Node/Raycast build artifacts.
- Create `src/lib/format.ts`: DRA-N5 command builders and response parsers.
- Create `src/lib/preferences.ts`: Raycast preference parsing and validation.
- Create `src/lib/denon.ts`: TCP client for one or more CR-terminated commands.
- Create `src/lib/command-feedback.ts`: shared Raycast toast helpers for no-view commands.
- Create `src/lib/discovery.ts`: SSDP primary discovery and Bonjour/mDNS fallback.
- Create `src/power-on.ts`: no-view command for `PWON`.
- Create `src/standby.ts`: no-view command for `PWSTANDBY`.
- Create `src/volume-up.ts`: no-view command for `MVUP`.
- Create `src/volume-down.ts`: no-view command for `MVDOWN`.
- Create `src/set-volume.ts`: no-view command that validates Raycast argument and sends `MVxx`.
- Create `src/mute-on.ts`: no-view command for `MUON`.
- Create `src/mute-off.ts`: no-view command for `MUOFF`.
- Create `src/status.tsx`: view command for power, volume, and mute state.
- Create `src/discover.tsx`: view command for SSDP/Bonjour discovery results.
- Create `tests/format.test.ts`: command formatting and response parsing tests.
- Create `tests/preferences.test.ts`: numeric preference validation tests.
- Create `tests/denon.test.ts`: TCP client tests using a local Node server.
- Create `tests/discovery.test.ts`: SSDP and Bonjour result parsing tests.
- Create `README.md`: local setup, DRA-N5 network standby note, command list.

---

### Task 1: Scaffold Raycast Project

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`

- [ ] **Step 1: Add Raycast manifest and scripts**

Create `package.json`:

```json
{
  "$schema": "https://www.raycast.com/schemas/extension.json",
  "name": "denon-dra-n5-remote",
  "title": "Denon DRA-N5 Remote",
  "description": "Control a Denon DRA-N5 over the local network.",
  "icon": "extension-icon.png",
  "author": "milosz",
  "license": "MIT",
  "categories": ["Media", "Productivity"],
  "commands": [
    {
      "name": "power-on",
      "title": "Power On",
      "subtitle": "Denon DRA-N5",
      "description": "Turn on the Denon DRA-N5.",
      "mode": "no-view"
    },
    {
      "name": "standby",
      "title": "Standby",
      "subtitle": "Denon DRA-N5",
      "description": "Put the Denon DRA-N5 into standby.",
      "mode": "no-view"
    },
    {
      "name": "volume-up",
      "title": "Volume Up",
      "subtitle": "Denon DRA-N5",
      "description": "Increase the Denon DRA-N5 volume.",
      "mode": "no-view"
    },
    {
      "name": "volume-down",
      "title": "Volume Down",
      "subtitle": "Denon DRA-N5",
      "description": "Decrease the Denon DRA-N5 volume.",
      "mode": "no-view"
    },
    {
      "name": "set-volume",
      "title": "Set Volume",
      "subtitle": "Denon DRA-N5",
      "description": "Set the Denon DRA-N5 volume to a specific level.",
      "mode": "no-view",
      "arguments": [
        {
          "name": "level",
          "type": "text",
          "placeholder": "0-25 by default",
          "required": true
        }
      ]
    },
    {
      "name": "mute-on",
      "title": "Mute On",
      "subtitle": "Denon DRA-N5",
      "description": "Mute the Denon DRA-N5.",
      "mode": "no-view"
    },
    {
      "name": "mute-off",
      "title": "Mute Off",
      "subtitle": "Denon DRA-N5",
      "description": "Unmute the Denon DRA-N5.",
      "mode": "no-view"
    },
    {
      "name": "status",
      "title": "Status",
      "subtitle": "Denon DRA-N5",
      "description": "Show Denon DRA-N5 power, volume, and mute status.",
      "mode": "view"
    },
    {
      "name": "discover",
      "title": "Discover",
      "subtitle": "Denon DRA-N5",
      "description": "Find Denon devices on the local network.",
      "mode": "view"
    }
  ],
  "preferences": [
    {
      "name": "host",
      "title": "Host",
      "description": "IP address or hostname of the Denon DRA-N5.",
      "type": "textfield",
      "required": true,
      "placeholder": "192.168.1.32"
    },
    {
      "name": "port",
      "title": "Port",
      "description": "TCP control port. Denon DRA-N5 uses 23.",
      "type": "textfield",
      "required": false,
      "default": "23"
    },
    {
      "name": "timeoutMs",
      "title": "Timeout",
      "description": "Network timeout in milliseconds.",
      "type": "textfield",
      "required": false,
      "default": "1500"
    },
    {
      "name": "maxSetVolume",
      "title": "Maximum Set Volume",
      "description": "Safety cap for the Set Volume command. The DRA-N5 supports 0-60.",
      "type": "textfield",
      "required": false,
      "default": "25"
    }
  ],
  "scripts": {
    "build": "ray build -e dist",
    "dev": "ray develop",
    "fix-lint": "ray lint --fix",
    "lint": "ray lint",
    "test": "vitest run"
  },
  "dependencies": {
    "@raycast/api": "^1.80.0",
    "@raycast/utils": "^1.16.0",
    "bonjour-service": "^1.4.1",
    "react": "^18.3.1"
  },
  "devDependencies": {
    "@raycast/eslint-config": "^1.0.11",
    "@types/node": "^20.11.30",
    "@types/react": "^18.3.3",
    "eslint": "^8.57.0",
    "prettier": "^3.2.5",
    "typescript": "^5.4.5",
    "vitest": "^1.6.0"
  }
}
```

- [ ] **Step 2: Add TypeScript configuration**

Create `tsconfig.json`:

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM"],
    "module": "CommonJS",
    "moduleResolution": "Node",
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "types": ["node", "vitest/globals"]
  },
  "include": ["src", "tests"]
}
```

- [ ] **Step 3: Add ignore rules**

Create `.gitignore`:

```gitignore
node_modules/
dist/
.raycast/
.DS_Store
coverage/
```

- [ ] **Step 4: Install dependencies**

Run:

```bash
npm install
```

Expected: `package-lock.json` is created and dependencies install without an npm error.

- [ ] **Step 5: Verify scaffold scripts are discoverable**

Run:

```bash
npm run test -- --runInBand
```

Expected: Vitest starts and reports that no test files were found or exits before tests exist. If Vitest rejects `--runInBand`, run `npm test` instead and expect no test files.

- [ ] **Step 6: Commit scaffold**

Run:

```bash
git add package.json package-lock.json tsconfig.json .gitignore
git commit -m "chore: scaffold Raycast extension"
```

---

### Task 2: Protocol Formatting and Preference Parsing

**Files:**
- Create: `src/lib/format.ts`
- Create: `src/lib/preferences.ts`
- Create: `tests/format.test.ts`
- Create: `tests/preferences.test.ts`

- [ ] **Step 1: Write failing format tests**

Create `tests/format.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { formatSetVolumeCommand, parseMuteStatus, parsePowerStatus, parseVolumeStatus } from "../src/lib/format";

describe("formatSetVolumeCommand", () => {
  it("formats one-digit volume with a leading zero", () => {
    expect(formatSetVolumeCommand(5, 25)).toBe("MV05");
  });

  it("formats two-digit volume without changing it", () => {
    expect(formatSetVolumeCommand(25, 25)).toBe("MV25");
  });

  it("rejects values below the Denon range", () => {
    expect(() => formatSetVolumeCommand(-1, 25)).toThrow("Volume must be between 0 and 60");
  });

  it("rejects values above the Denon range", () => {
    expect(() => formatSetVolumeCommand(61, 61)).toThrow("Volume must be between 0 and 60");
  });

  it("rejects values above the configured safety maximum", () => {
    expect(() => formatSetVolumeCommand(26, 25)).toThrow("Volume 26 is above your safety maximum of 25");
  });
});

describe("status parsers", () => {
  it("parses power responses", () => {
    expect(parsePowerStatus("PWON\r")).toBe("on");
    expect(parsePowerStatus("PWSTANDBY\r")).toBe("standby");
  });

  it("parses volume responses", () => {
    expect(parseVolumeStatus("MV05\r")).toBe(5);
    expect(parseVolumeStatus("MV45\r")).toBe(45);
  });

  it("parses mute responses", () => {
    expect(parseMuteStatus("MUON\r")).toBe(true);
    expect(parseMuteStatus("MUOFF\r")).toBe(false);
  });
});
```

- [ ] **Step 2: Write failing preference tests**

Create `tests/preferences.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { parseControlPreferences } from "../src/lib/preferences";

describe("parseControlPreferences", () => {
  it("uses safe defaults", () => {
    expect(parseControlPreferences({ host: "192.168.1.32" })).toEqual({
      host: "192.168.1.32",
      port: 23,
      timeoutMs: 1500,
      maxSetVolume: 25,
    });
  });

  it("parses numeric text preferences", () => {
    expect(
      parseControlPreferences({
        host: "denon.local",
        port: "2323",
        timeoutMs: "2000",
        maxSetVolume: "30",
      }),
    ).toEqual({
      host: "denon.local",
      port: 2323,
      timeoutMs: 2000,
      maxSetVolume: 30,
    });
  });

  it("rejects a blank host", () => {
    expect(() => parseControlPreferences({ host: " " })).toThrow("Set the Denon DRA-N5 host in Raycast preferences");
  });

  it("rejects invalid port values", () => {
    expect(() => parseControlPreferences({ host: "192.168.1.32", port: "abc" })).toThrow("Port must be a number");
  });

  it("rejects invalid maximum volume values", () => {
    expect(() => parseControlPreferences({ host: "192.168.1.32", maxSetVolume: "61" })).toThrow(
      "Maximum Set Volume must be between 0 and 60",
    );
  });
});
```

- [ ] **Step 3: Run tests and verify failure**

Run:

```bash
npm test -- tests/format.test.ts tests/preferences.test.ts
```

Expected: FAIL because `src/lib/format.ts` and `src/lib/preferences.ts` do not exist.

- [ ] **Step 4: Implement protocol formatting**

Create `src/lib/format.ts`:

```ts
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

export type DenonCommand = (typeof DENON_COMMANDS)[keyof typeof DENON_COMMANDS] | `MV${string}`;

export function withCarriageReturn(command: DenonCommand): string {
  return `${command}\r`;
}

export function formatSetVolumeCommand(level: number, maxSetVolume: number): DenonCommand {
  if (!Number.isInteger(level)) {
    throw new Error("Volume must be a whole number");
  }

  if (level < 0 || level > 60) {
    throw new Error("Volume must be between 0 and 60");
  }

  if (level > maxSetVolume) {
    throw new Error(`Volume ${level} is above your safety maximum of ${maxSetVolume}`);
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
```

- [ ] **Step 5: Implement preference parsing**

Create `src/lib/preferences.ts`:

```ts
import { getPreferenceValues } from "@raycast/api";

export interface RawControlPreferences {
  host?: string;
  port?: string;
  timeoutMs?: string;
  maxSetVolume?: string;
}

export interface ControlPreferences {
  host: string;
  port: number;
  timeoutMs: number;
  maxSetVolume: number;
}

function parseIntegerPreference(name: string, value: string | undefined, defaultValue: number): number {
  const effectiveValue = value?.trim() ? value.trim() : String(defaultValue);
  const parsed = Number(effectiveValue);

  if (!Number.isInteger(parsed)) {
    throw new Error(`${name} must be a number`);
  }

  return parsed;
}

export function parseControlPreferences(raw: RawControlPreferences): ControlPreferences {
  const host = raw.host?.trim();

  if (!host) {
    throw new Error("Set the Denon DRA-N5 host in Raycast preferences");
  }

  const port = parseIntegerPreference("Port", raw.port, 23);
  const timeoutMs = parseIntegerPreference("Timeout", raw.timeoutMs, 1500);
  const maxSetVolume = parseIntegerPreference("Maximum Set Volume", raw.maxSetVolume, 25);

  if (port < 1 || port > 65535) {
    throw new Error("Port must be between 1 and 65535");
  }

  if (timeoutMs < 250 || timeoutMs > 10000) {
    throw new Error("Timeout must be between 250 and 10000 milliseconds");
  }

  if (maxSetVolume < 0 || maxSetVolume > 60) {
    throw new Error("Maximum Set Volume must be between 0 and 60");
  }

  return { host, port, timeoutMs, maxSetVolume };
}

export function getControlPreferences(): ControlPreferences {
  return parseControlPreferences(getPreferenceValues<RawControlPreferences>());
}
```

- [ ] **Step 6: Run tests and verify pass**

Run:

```bash
npm test -- tests/format.test.ts tests/preferences.test.ts
```

Expected: PASS for all tests in both files.

- [ ] **Step 7: Commit formatting and preferences**

Run:

```bash
git add src/lib/format.ts src/lib/preferences.ts tests/format.test.ts tests/preferences.test.ts
git commit -m "feat: add Denon protocol formatting"
```

---

### Task 3: TCP Client

**Files:**
- Create: `src/lib/denon.ts`
- Create: `tests/denon.test.ts`

- [ ] **Step 1: Write failing TCP client tests**

Create `tests/denon.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test and verify failure**

Run:

```bash
npm test -- tests/denon.test.ts
```

Expected: FAIL because `src/lib/denon.ts` does not exist.

- [ ] **Step 3: Implement TCP client**

Create `src/lib/denon.ts`:

```ts
import net from "node:net";
import { DenonCommand, withCarriageReturn } from "./format";

export interface DenonEndpoint {
  host: string;
  port: number;
  timeoutMs: number;
}

export async function sendCommand(endpoint: DenonEndpoint, command: DenonCommand): Promise<string[]> {
  return sendCommands(endpoint, [command]);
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
        .split("\r")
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
  });
}
```

- [ ] **Step 4: Run TCP tests and verify pass**

Run:

```bash
npm test -- tests/denon.test.ts
```

Expected: PASS for all TCP client tests.

- [ ] **Step 5: Commit TCP client**

Run:

```bash
git add src/lib/denon.ts tests/denon.test.ts
git commit -m "feat: add Denon TCP client"
```

---

### Task 4: No-View Control Commands

**Files:**
- Create: `src/lib/command-feedback.ts`
- Create: `src/power-on.ts`
- Create: `src/standby.ts`
- Create: `src/volume-up.ts`
- Create: `src/volume-down.ts`
- Create: `src/set-volume.ts`
- Create: `src/mute-on.ts`
- Create: `src/mute-off.ts`

- [ ] **Step 1: Implement shared command feedback helper**

Create `src/lib/command-feedback.ts`:

```ts
import { showToast, Toast } from "@raycast/api";
import { sendCommand } from "./denon";
import { DenonCommand } from "./format";
import { getControlPreferences } from "./preferences";

export async function runNoViewCommand(command: DenonCommand, successTitle: string): Promise<void> {
  try {
    const preferences = getControlPreferences();
    await sendCommand(preferences, command);
    await showToast({ style: Toast.Style.Success, title: successTitle });
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Denon command failed",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
```

- [ ] **Step 2: Implement fixed no-view command files**

Create `src/power-on.ts`:

```ts
import { runNoViewCommand } from "./lib/command-feedback";
import { DENON_COMMANDS } from "./lib/format";

export default async function Command() {
  await runNoViewCommand(DENON_COMMANDS.powerOn, "Denon powered on");
}
```

Create `src/standby.ts`:

```ts
import { runNoViewCommand } from "./lib/command-feedback";
import { DENON_COMMANDS } from "./lib/format";

export default async function Command() {
  await runNoViewCommand(DENON_COMMANDS.standby, "Denon standby requested");
}
```

Create `src/volume-up.ts`:

```ts
import { runNoViewCommand } from "./lib/command-feedback";
import { DENON_COMMANDS } from "./lib/format";

export default async function Command() {
  await runNoViewCommand(DENON_COMMANDS.volumeUp, "Denon volume increased");
}
```

Create `src/volume-down.ts`:

```ts
import { runNoViewCommand } from "./lib/command-feedback";
import { DENON_COMMANDS } from "./lib/format";

export default async function Command() {
  await runNoViewCommand(DENON_COMMANDS.volumeDown, "Denon volume decreased");
}
```

Create `src/mute-on.ts`:

```ts
import { runNoViewCommand } from "./lib/command-feedback";
import { DENON_COMMANDS } from "./lib/format";

export default async function Command() {
  await runNoViewCommand(DENON_COMMANDS.muteOn, "Denon muted");
}
```

Create `src/mute-off.ts`:

```ts
import { runNoViewCommand } from "./lib/command-feedback";
import { DENON_COMMANDS } from "./lib/format";

export default async function Command() {
  await runNoViewCommand(DENON_COMMANDS.muteOff, "Denon unmuted");
}
```

- [ ] **Step 3: Implement Set Volume command**

Create `src/set-volume.ts`:

```ts
import { LaunchProps, showToast, Toast } from "@raycast/api";
import { sendCommand } from "./lib/denon";
import { formatSetVolumeCommand } from "./lib/format";
import { getControlPreferences } from "./lib/preferences";

interface Arguments {
  level: string;
}

export default async function Command(props: LaunchProps<{ arguments: Arguments }>) {
  try {
    const preferences = getControlPreferences();
    const level = Number(props.arguments.level.trim());

    if (!Number.isInteger(level)) {
      throw new Error("Volume must be a whole number from 0 to 60");
    }

    const command = formatSetVolumeCommand(level, preferences.maxSetVolume);
    await sendCommand(preferences, command);
    await showToast({ style: Toast.Style.Success, title: `Denon volume set to ${level}` });
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Could not set Denon volume",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
```

- [ ] **Step 4: Run tests**

Run:

```bash
npm test
```

Expected: PASS for existing tests.

- [ ] **Step 5: Run Raycast build**

Run:

```bash
npm run build
```

Expected: Raycast builds the extension without TypeScript or manifest errors.

- [ ] **Step 6: Commit no-view commands**

Run:

```bash
git add src/lib/command-feedback.ts src/power-on.ts src/standby.ts src/volume-up.ts src/volume-down.ts src/set-volume.ts src/mute-on.ts src/mute-off.ts
git commit -m "feat: add Denon control commands"
```

---

### Task 5: Status View

**Files:**
- Modify: `src/lib/denon.ts`
- Create: `src/status.tsx`

- [ ] **Step 1: Add status query helper**

Modify `src/lib/denon.ts` to add this import and function:

```ts
import {
  DENON_COMMANDS,
  DenonCommand,
  DenonStatus,
  parseMuteStatus,
  parsePowerStatus,
  parseVolumeStatus,
  withCarriageReturn,
} from "./format";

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
```

Keep the existing `net` import and the existing `sendCommand` and `sendCommands` functions.

- [ ] **Step 2: Create status view**

Create `src/status.tsx`:

```tsx
import { Detail, showToast, Toast } from "@raycast/api";
import { useEffect, useState } from "react";
import { queryStatus } from "./lib/denon";
import { DenonStatus } from "./lib/format";
import { getControlPreferences } from "./lib/preferences";

function renderStatus(status: DenonStatus | null, error: string | null): string {
  if (error) {
    return `# Denon DRA-N5 Status\n\nCould not read status.\n\n${error}`;
  }

  if (!status) {
    return "# Denon DRA-N5 Status\n\nLoading...";
  }

  return [
    "# Denon DRA-N5 Status",
    "",
    `Power: ${status.power}`,
    `Volume: ${status.volume ?? "unknown"}`,
    `Mute: ${status.muted === null ? "unknown" : status.muted ? "on" : "off"}`,
  ].join("\n");
}

export default function Command() {
  const [status, setStatus] = useState<DenonStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStatus() {
      try {
        setError(null);
        setStatus(await queryStatus(getControlPreferences()));
      } catch (caught) {
        const message = caught instanceof Error ? caught.message : "Unknown error";
        setError(message);
        await showToast({ style: Toast.Style.Failure, title: "Could not read Denon status", message });
      }
    }

    void loadStatus();
  }, []);

  return <Detail markdown={renderStatus(status, error)} />;
}
```

- [ ] **Step 3: Run tests and build**

Run:

```bash
npm test
npm run build
```

Expected: tests pass and Raycast build succeeds.

- [ ] **Step 4: Commit status view**

Run:

```bash
git add src/lib/denon.ts src/status.tsx
git commit -m "feat: add Denon status view"
```

---

### Task 6: Discovery View

**Files:**
- Create: `src/lib/discovery.ts`
- Create: `tests/discovery.test.ts`
- Create: `src/discover.tsx`

- [ ] **Step 1: Write failing discovery parser tests**

Create `tests/discovery.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  extractSsdpLocation,
  isLikelyDenonDevice,
  mapBonjourServiceToCandidate,
  parseDeviceDescription,
} from "../src/lib/discovery";

describe("extractSsdpLocation", () => {
  it("extracts LOCATION from an SSDP response", () => {
    expect(
      extractSsdpLocation(
        [
          "HTTP/1.1 200 OK",
          "CACHE-CONTROL: max-age=1800",
          "LOCATION: http://192.168.1.32:8080/description.xml",
          "",
          "",
        ].join("\r\n"),
      ),
    ).toBe("http://192.168.1.32:8080/description.xml");
  });
});

describe("parseDeviceDescription", () => {
  it("parses friendly name, manufacturer, model, and host", () => {
    expect(
      parseDeviceDescription(
        "http://192.168.1.32:8080/description.xml",
        "<root><device><friendlyName>Denon CEOL piccolo</friendlyName><manufacturer>DENON</manufacturer><modelName>DRA-N5</modelName></device></root>",
      ),
    ).toEqual({
      name: "Denon CEOL piccolo",
      manufacturer: "DENON",
      modelName: "DRA-N5",
      host: "192.168.1.32",
      source: "ssdp",
    });
  });
});

describe("isLikelyDenonDevice", () => {
  it("accepts Denon DRA-N5 metadata", () => {
    expect(
      isLikelyDenonDevice({
        name: "Denon CEOL piccolo",
        manufacturer: "DENON",
        modelName: "DRA-N5",
        host: "192.168.1.32",
        source: "ssdp",
      }),
    ).toBe(true);
  });
});

describe("mapBonjourServiceToCandidate", () => {
  it("maps Denon-like Bonjour service data to a candidate", () => {
    expect(
      mapBonjourServiceToCandidate({
        name: "Denon DRA-N5",
        host: "denon.local",
        addresses: ["192.168.1.32"],
        type: "raop",
      }),
    ).toEqual({
      name: "Denon DRA-N5",
      manufacturer: "unknown",
      modelName: "unknown",
      host: "192.168.1.32",
      source: "bonjour",
    });
  });
});
```

- [ ] **Step 2: Run parser tests and verify failure**

Run:

```bash
npm test -- tests/discovery.test.ts
```

Expected: FAIL because `src/lib/discovery.ts` does not exist.

- [ ] **Step 3: Implement discovery helpers**

Create `src/lib/discovery.ts`:

```ts
import dgram from "node:dgram";
import { URL } from "node:url";
import { Bonjour } from "bonjour-service";

export interface DiscoveryCandidate {
  name: string;
  manufacturer: string;
  modelName: string;
  host: string;
  source: "ssdp" | "bonjour";
}

interface BonjourLikeService {
  name?: string;
  host?: string;
  addresses?: string[];
  type?: string;
}

const SSDP_ADDRESS = "239.255.255.250";
const SSDP_PORT = 1900;
const SSDP_SEARCH = [
  "M-SEARCH * HTTP/1.1",
  `HOST: ${SSDP_ADDRESS}:${SSDP_PORT}`,
  'MAN: "ssdp:discover"',
  "MX: 2",
  "ST: ssdp:all",
  "",
  "",
].join("\r\n");

export function extractSsdpLocation(response: string): string | null {
  const locationLine = response
    .split(/\r?\n/)
    .find((line) => line.toLowerCase().startsWith("location:"));

  return locationLine ? locationLine.slice(locationLine.indexOf(":") + 1).trim() : null;
}

function extractXmlValue(xml: string, tagName: string): string {
  const match = xml.match(new RegExp(`<${tagName}[^>]*>([^<]+)</${tagName}>`, "i"));
  return match ? match[1].trim() : "unknown";
}

export function parseDeviceDescription(location: string, xml: string): DiscoveryCandidate {
  const url = new URL(location);

  return {
    name: extractXmlValue(xml, "friendlyName"),
    manufacturer: extractXmlValue(xml, "manufacturer"),
    modelName: extractXmlValue(xml, "modelName"),
    host: url.hostname,
    source: "ssdp",
  };
}

export function isLikelyDenonDevice(candidate: DiscoveryCandidate): boolean {
  const haystack = `${candidate.name} ${candidate.manufacturer} ${candidate.modelName}`.toLowerCase();
  return haystack.includes("denon") || haystack.includes("dra-n5");
}

export function mapBonjourServiceToCandidate(service: BonjourLikeService): DiscoveryCandidate | null {
  const name = service.name ?? service.host ?? "Unknown Denon";
  const host = service.addresses?.find((address) => /^\d+\.\d+\.\d+\.\d+$/.test(address));

  if (!host) {
    return null;
  }

  const haystack = `${name} ${service.host ?? ""} ${service.type ?? ""}`.toLowerCase();
  if (!haystack.includes("denon") && !haystack.includes("dra-n5")) {
    return null;
  }

  return {
    name,
    manufacturer: "unknown",
    modelName: "unknown",
    host,
    source: "bonjour",
  };
}

async function fetchDeviceDescription(location: string): Promise<DiscoveryCandidate | null> {
  const response = await fetch(location, { signal: AbortSignal.timeout(1500) });
  const xml = await response.text();
  const candidate = parseDeviceDescription(location, xml);
  return isLikelyDenonDevice(candidate) ? candidate : null;
}

export async function discoverViaSsdp(timeoutMs = 2500): Promise<DiscoveryCandidate[]> {
  return new Promise((resolve) => {
    const socket = dgram.createSocket("udp4");
    const locations = new Set<string>();
    const timer = setTimeout(async () => {
      socket.close();
      const candidates = await Promise.all([...locations].map((location) => fetchDeviceDescription(location).catch(() => null)));
      resolve(candidates.filter((candidate): candidate is DiscoveryCandidate => candidate !== null));
    }, timeoutMs);

    socket.on("message", (message) => {
      const location = extractSsdpLocation(message.toString("utf8"));
      if (location) {
        locations.add(location);
      }
    });

    socket.on("error", () => {
      clearTimeout(timer);
      socket.close();
      resolve([]);
    });

    socket.bind(() => {
      socket.setBroadcast(true);
      socket.send(Buffer.from(SSDP_SEARCH), SSDP_PORT, SSDP_ADDRESS);
    });
  });
}

export async function discoverViaBonjour(timeoutMs = 2500): Promise<DiscoveryCandidate[]> {
  return new Promise((resolve) => {
    const bonjour = new Bonjour();
    const candidates = new Map<string, DiscoveryCandidate>();
    const browsers = ["raop", "airplay"].map((type) =>
      bonjour.find({ type }, (service) => {
        const candidate = mapBonjourServiceToCandidate(service);
        if (candidate) {
          candidates.set(candidate.host, candidate);
        }
      }),
    );

    setTimeout(() => {
      for (const browser of browsers) {
        browser.stop();
      }
      bonjour.destroy();
      resolve([...candidates.values()]);
    }, timeoutMs);
  });
}

export async function discoverDenonDevices(): Promise<DiscoveryCandidate[]> {
  const ssdpCandidates = await discoverViaSsdp();

  if (ssdpCandidates.length > 0) {
    return ssdpCandidates;
  }

  return discoverViaBonjour();
}
```

- [ ] **Step 4: Run discovery tests and verify pass**

Run:

```bash
npm test -- tests/discovery.test.ts
```

Expected: PASS for discovery parser tests.

- [ ] **Step 5: Create discovery view**

Create `src/discover.tsx`:

```tsx
import { Action, ActionPanel, Clipboard, Icon, List, showToast, Toast } from "@raycast/api";
import { useEffect, useState } from "react";
import { discoverDenonDevices, DiscoveryCandidate } from "./lib/discovery";

export default function Command() {
  const [isLoading, setIsLoading] = useState(true);
  const [items, setItems] = useState<DiscoveryCandidate[]>([]);

  useEffect(() => {
    async function runDiscovery() {
      try {
        setItems(await discoverDenonDevices());
      } catch (error) {
        await showToast({
          style: Toast.Style.Failure,
          title: "Discovery failed",
          message: error instanceof Error ? error.message : "Unknown error",
        });
      } finally {
        setIsLoading(false);
      }
    }

    void runDiscovery();
  }, []);

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search discovered Denon devices">
      {!isLoading && items.length === 0 ? (
        <List.EmptyView
          title="No Denon devices found"
          description="Discovery can fail on some routers or Wi-Fi networks. You can still enter the DRA-N5 IP address manually in Raycast preferences."
        />
      ) : null}
      {items.map((item) => (
        <List.Item
          key={`${item.source}-${item.host}`}
          title={item.name}
          subtitle={item.host}
          icon={Icon.Speaker}
          accessories={[
            { text: item.modelName },
            { text: item.source.toUpperCase() },
          ]}
          actions={
            <ActionPanel>
              <Action
                title="Copy IP Address"
                icon={Icon.Clipboard}
                onAction={async () => {
                  await Clipboard.copy(item.host);
                  await showToast({
                    style: Toast.Style.Success,
                    title: "Copied Denon IP",
                    message: "Paste it into the extension Host preference.",
                  });
                }}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
```

- [ ] **Step 6: Run tests and build**

Run:

```bash
npm test
npm run build
```

Expected: all tests pass and Raycast build succeeds.

- [ ] **Step 7: Commit discovery**

Run:

```bash
git add src/lib/discovery.ts tests/discovery.test.ts src/discover.tsx
git commit -m "feat: add Denon discovery"
```

---

### Task 7: Documentation and Final Verification

**Files:**
- Create: `README.md`

- [ ] **Step 1: Add user setup documentation**

Create `README.md`:

```md
# Denon DRA-N5 Remote

Raycast extension for controlling a Denon DRA-N5 over the local network.

## Requirements

- Raycast installed on macOS.
- Denon DRA-N5 connected to the same LAN.
- Network Standby enabled on the DRA-N5 if you want Power On to work while the unit is in standby.
- A stable IP address for the DRA-N5. A DHCP reservation in the router is recommended.

## Preferences

- Host: DRA-N5 IP address or hostname.
- Port: defaults to 23.
- Timeout: defaults to 1500 ms.
- Maximum Set Volume: defaults to 25 as a safety cap.

## Commands

- Power On
- Standby
- Volume Up
- Volume Down
- Set Volume
- Mute On
- Mute Off
- Status
- Discover

## Discovery

The Discover command tries SSDP/UPnP first, then Bonjour/mDNS as a fallback. If discovery does not find the DRA-N5, enter the IP address manually in Raycast preferences.
```

- [ ] **Step 2: Run complete verification**

Run:

```bash
npm test
npm run lint
npm run build
git status --short
```

Expected:

- `npm test` passes.
- `npm run lint` passes or reports only fixable style issues. If style issues appear, run `npm run fix-lint`, then repeat `npm run lint`.
- `npm run build` passes.
- `git status --short` shows only intended uncommitted files before the final commit.

- [ ] **Step 3: Commit documentation**

Run:

```bash
git add README.md
git commit -m "docs: add Denon setup guide"
```

- [ ] **Step 4: Report manual hardware test instructions**

After implementation, report these manual checks to the user:

```text
1. Open Raycast extension preferences and set Host to the DRA-N5 IP.
2. Run Denon DRA-N5: Status.
3. Run Denon DRA-N5: Volume Up and Volume Down.
4. Run Denon DRA-N5: Set Volume with 10.
5. Run Denon DRA-N5: Set Volume with 26 and verify it is blocked by the default safety cap.
6. Enable Network Standby on the DRA-N5, put it in standby, and run Power On.
7. Run Discover and confirm whether SSDP or Bonjour finds the unit.
```

---

## Self-Review

Spec coverage:

- Power on, standby, volume up, volume down, mute on, mute off: Task 4.
- Set volume with `0-60` Denon validation and default `maxSetVolume` of `25`: Tasks 1, 2, and 4.
- Status view for `PW?`, `MV?`, and `MU?`: Task 5.
- Discovery via SSDP with Bonjour/mDNS fallback: Task 6.
- Manual IP preference as source of truth: Tasks 1 and 2.
- Short-lived TCP commands: Task 3.
- Clear errors and Raycast toasts: Tasks 4, 5, and 6.
- README setup guidance and Network Standby note: Task 7.
- Phase 2 menu bar is excluded from this implementation plan because the approved spec defers it until Phase 1 works against the real DRA-N5.

Placeholder scan:

- No placeholder markers are intentionally present.
- Each task lists exact files and exact commands.

Type consistency:

- `ControlPreferences` extends `DenonEndpoint` structurally with `host`, `port`, and `timeoutMs`, so it can be passed to `sendCommand`, `sendCommands`, and `queryStatus`.
- `formatSetVolumeCommand(level, maxSetVolume)` is used consistently in tests and command code.
- `DiscoveryCandidate` is shared by discovery logic and the Raycast discovery view.
