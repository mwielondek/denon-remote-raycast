# Denon DRA-N5 Raycast Extension Design

Date: 2026-06-10
Status: Draft for user review

## Goal

Build a minimal Raycast extension for controlling a Denon CEOL Piccolo DRA-N5 over the local network.

The extension should prioritize fast everyday controls:

- Power on
- Standby
- Volume up
- Volume down
- Set volume to a specific level
- Mute on
- Mute off
- Basic status
- Discover the DRA-N5 on the LAN

The first implementation phase includes manual IP configuration plus discovery. A menu bar controller is explicitly deferred until the core telnet commands are confirmed against the real DRA-N5.

## Research Summary

The DRA-N5 is covered by Denon's DRA-N5/RCD-N8 Ethernet control protocol.

Confirmed protocol details:

- Transport: TCP port 23, commonly described as telnet.
- Message format: ASCII command plus parameter plus carriage return (`0x0D`).
- Command examples:
  - `PWON\r` turns power on.
  - `PWSTANDBY\r` enters standby.
  - `MVUP\r` increases master volume.
  - `MVDOWN\r` decreases master volume.
  - `MV45\r` sets master volume to 45.
  - `MUON\r` enables mute.
  - `MUOFF\r` disables mute.
  - `PW?\r`, `MV?\r`, and `MU?\r` request status.
- Volume range for the DRA-N5 protocol is `00` through `60`.
- After `PWON`, Denon's protocol says to wait about 1 second before sending the next command.
- Network Standby must be enabled on the DRA-N5 for network control while the unit is in standby.

Primary sources:

- Denon DRA-N5/RCD-N8 system control protocol PDF: https://community.symcon.de/uploads/short-url/p4hVmhswD4onoJ6gPrSdZOSeRFH.pdf
- Denon DRA-N5 owner manual: https://assets.denon.com/DocumentMaster/us/DRA-N5E3_ENG_CD-ROM_v00.pdf
- Home Assistant Denon AVR documentation: https://www.home-assistant.io/integrations/denonavr/
- Raycast extension documentation from Context7 library `/raycast/extensions`

## Product Shape

Use Raycast as a fast command launcher, not as a full remote-control app.

Most commands should be `no-view` commands because they perform one action and then show a toast or HUD result. Discovery and status should be `view` commands because they present information.

This keeps the default workflow simple:

1. Press Raycast shortcut.
2. Type "Denon volume up" or use a bound hotkey.
3. Command sends one TCP message and exits.

## Phase 1 Commands

### Power On

Raycast command: `Denon: Power On`

Mode: `no-view`

Sends:

```text
PWON\r
```

Behavior:

- Opens a short-lived TCP connection.
- Sends the command.
- Closes the connection.
- Shows a success toast if the command was sent.
- Does not immediately chain any other command, because the Denon protocol asks callers to wait about 1 second after `PWON`.

### Standby

Raycast command: `Denon: Standby`

Mode: `no-view`

Sends:

```text
PWSTANDBY\r
```

### Volume Up

Raycast command: `Denon: Volume Up`

Mode: `no-view`

Sends:

```text
MVUP\r
```

### Volume Down

Raycast command: `Denon: Volume Down`

Mode: `no-view`

Sends:

```text
MVDOWN\r
```

### Set Volume

Raycast command: `Denon: Set Volume`

Mode: `no-view`

Argument:

- `level`: required text argument, interpreted as an integer from `0` to `60`.

Sends:

```text
MVxx\r
```

Examples:

```text
Input 5  -> MV05\r
Input 45 -> MV45\r
```

Validation:

- Reject non-numeric input.
- Reject values below `0` or above `60`.
- Zero-pad one-digit values before sending.
- Do not expose a raw command argument. Raw command passthrough is convenient, but it is too easy to send unexpected commands to the hi-fi.

Design concern:

Setting volume directly can create a sudden loud output. The initial design will validate against Denon's supported range. During implementation planning, consider whether to add an optional `maxSetVolume` preference as a safety guard. If added, it should be clearly named and easy to change.

### Mute On

Raycast command: `Denon: Mute On`

Mode: `no-view`

Sends:

```text
MUON\r
```

### Mute Off

Raycast command: `Denon: Mute Off`

Mode: `no-view`

Sends:

```text
MUOFF\r
```

### Status

Raycast command: `Denon: Status`

Mode: `view`

Sends:

```text
PW?\r
MV?\r
MU?\r
```

Behavior:

- Shows power, volume, and mute status.
- Uses short-lived TCP connections or a carefully scoped single connection if testing shows the DRA-N5 responds reliably.
- Keeps parsing small and explicit.

### Discover

Raycast command: `Denon: Discover`

Mode: `view`

Behavior:

- Sends an SSDP/UPnP discovery request on the local network.
- Reads responses that advertise device description URLs.
- Fetches device descriptions when possible.
- Filters likely matches by manufacturer/model text such as `Denon`, `DRA-N5`, or compatible Denon AVR metadata.
- Shows candidate device IP addresses.
- Lets the user copy an IP address.

Saving the discovered IP directly into Raycast preferences may not be possible through the public Raycast API. If Raycast does not expose preference mutation, the command should copy the IP and explain that it needs to be pasted into the extension preference.

Discovery is a helper, not a dependency for daily control. If discovery fails, the extension should still work with a manually configured IP.

## Phase 2 Command

### Menu Bar Controller

Raycast command: `Denon: Menu Bar`

Mode: `menu-bar`

Deferred until Phase 1 is tested against the real DRA-N5.

Expected behavior:

- Shows a small menu bar item for Denon status.
- Provides actions for power, standby, volume up, volume down, mute, and refresh.
- Uses short-lived TCP requests rather than holding a persistent telnet connection.
- Avoids aggressive polling. Older Denon devices can be sensitive to simultaneous telnet controllers, and some integrations warn that telnet control may be limited to one active controller.

## Preferences

Global extension preferences:

- `host`: required text field for the DRA-N5 IP address or hostname.
- `port`: optional text field or numeric-compatible string, default `23`.
- `timeoutMs`: optional text field or numeric-compatible string, default `1500`.

Potential later preference:

- `maxSetVolume`: optional numeric-compatible string. If included, the `Set Volume` command refuses values above this user-defined safety limit.

Manual IP should remain the source of truth for core commands. The recommended user setup is a DHCP reservation in the router so the DRA-N5 keeps the same IP address.

## Architecture

Proposed source structure:

```text
src/
  power-on.ts
  standby.ts
  volume-up.ts
  volume-down.ts
  set-volume.ts
  mute-on.ts
  mute-off.ts
  status.tsx
  discover.tsx
  lib/
    denon.ts
    discovery.ts
    preferences.ts
    format.ts
```

Responsibilities:

- `lib/denon.ts`: TCP client for sending DRA-N5 commands.
- `lib/preferences.ts`: reads and validates Raycast preferences.
- `lib/format.ts`: formats command strings, including volume zero-padding.
- `lib/discovery.ts`: SSDP/UPnP discovery implementation.
- Command files: thin Raycast entry points that call shared helpers and display feedback.

The shared Denon client should expose narrow functions such as:

```ts
sendCommand(command: DenonCommand): Promise<DenonResponse>
queryStatus(): Promise<DenonStatus>
```

This is intentionally small. The extension does not need a general Denon SDK.

## Error Handling

Common failures should produce clear Raycast toasts:

- Missing host: tell the user to set the DRA-N5 IP in Raycast preferences.
- Connection refused or timed out: suggest checking IP address, network connection, and Network Standby.
- Invalid volume input: explain that DRA-N5 volume must be an integer from `0` to `60`.
- Discovery found no devices: explain that manual IP setup is still supported and discovery can fail on some routers or VLANs.

Errors should be logged with enough detail for debugging, but user-facing messages should stay short.

## Testing Strategy

Automated tests:

- Command formatting:
  - `5` becomes `MV05`.
  - `45` becomes `MV45`.
  - invalid values are rejected.
- Preference parsing:
  - default port is `23`.
  - default timeout is `1500`.
  - invalid numeric preferences fail clearly.
- Discovery parsing:
  - SSDP response parsing extracts `LOCATION`.
  - device description parsing can identify Denon-like metadata.

Manual tests:

- Run `ray build`.
- Run `ray lint`.
- Test each command against the real DRA-N5.
- Verify `Power On` works from standby with Network Standby enabled.
- Verify `Set Volume` does not send invalid values.
- Verify discovery either finds the DRA-N5 or fails with a useful message.

## Non-Goals

The first version will not include:

- HEOS support.
- AirPlay control.
- Input/source switching beyond status research.
- Raw arbitrary Denon commands.
- Multi-zone support.
- Persistent telnet session management.
- A full remote-control UI.

These are intentionally excluded to keep the extension maintainable and focused.

## Open Decisions For Implementation Planning

1. Whether to include `maxSetVolume` in Phase 1 or defer it.
2. Whether `Status` should use one connection for three queries or separate short-lived connections.
3. Whether discovery should try only SSDP first, or also inspect Bonjour/mDNS AirPlay records as a fallback.

Recommended defaults:

1. Defer `maxSetVolume` unless the user wants extra safety before the first implementation.
2. Start with one carefully timed connection for `Status`, then fall back to separate connections if the device behaves poorly.
3. Start with SSDP only. Bonjour/mDNS can find AirPlay devices, but it is less directly tied to Denon telnet control.
