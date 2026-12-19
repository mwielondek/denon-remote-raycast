# Denon CEOL Remote

Control supported Denon CEOL receivers from Raycast over your local network.

## Supported Models

Officially supported:

- Denon DRA-N5
- Denon RCD-N8

These models share the documented Denon DRA-N5/RCD-N8 Ethernet control protocol. Other Denon or Marantz network receivers may respond to some of the same commands, but they are untested and are best-effort only.

## Requirements

- Raycast installed on macOS.
- A supported Denon CEOL receiver on the same LAN.
- Network Standby enabled on the receiver if you want Power on to work while the unit is in standby.
- A stable receiver IP address. A DHCP reservation in your router is recommended.

## First-Time Setup

Raycast blocks the control, status, and menu bar commands until the Host preference is set. This is intentional: those commands need the receiver IP address or hostname before they can talk to your Denon CEOL.

If you do not know the receiver IP address, run the Discover command first. It can run before Host is set, and it helps find Denon-like devices on your local network. Copy the host from the matching receiver, then paste it into the Host field in Raycast preferences.

## Preferences

- Host: required IP address or hostname of the Denon CEOL receiver. Commands are blocked until this is set; use Discover first if you do not know it.
- Port: defaults to `23`, the Denon TCP control port.
- Timeout: defaults to `1500` ms.
- Maximum Volume: defaults to `25` as a safety cap for Set Volume and Volume Up. Volume Down works even above the limit.

## Commands

- Power on
- Standby
- Volume up
- Volume down
- Set Volume
- Mute on
- Mute off
- Set Input
- Set Sleep Timer
- Remote (search for Status)
- Discover
- Menu Bar

## Remote

Open Remote to see the current input, volume, mute and power. Press Return on a row to use it. Use ⌘= and ⌘− for volume steps, ⌘R to refresh and ⌘K for actions. Favorite inputs appear below the controls. Sleep Timer offers presets and custom durations. The timer pill estimates minutes left from the last timer sent by this extension. It survives reopening Remote. Changes made on other remotes can make the estimate inaccurate.

Volume Up reads the receiver before sending a capped level. Remote groups shortcut presses after a 180 ms pause and applies their net change in one step. Presses during a receiver request carry over to the next batch. Global Volume Up and Volume Down hotkeys also batch together across command launches. The extension retries a refused connection once before sending an action. If a command times out after sending, refresh before trying again.

## Input Switching

Set Input supports common DRA-N5/RCD-N8 inputs: Internet Radio, Music Server, Spotify, iPod, USB, Analog In, Digital In, and Portable In.

It also includes RCD-N8-only inputs: CD, FM, AM, and DAB. Regional services such as Last.fm, Pandora, and SiriusXM are intentionally excluded from this first store release because they are not tested.

Use Set Input to choose which inputs appear in the menu bar. Press ⌘F to add or remove a favorite. A star marks favorites and a Current label identifies the active input. The menu bar only shows favorited inputs, and it hides the Inputs section when no inputs are favorited.

## Sleep Timer

Leave the argument empty to see the estimated time left and presets or type a custom duration. Set Sleep Timer accepts `off` or any whole-minute duration from `1` to `120`. The menu bar has one Sleep Timer item in the Controls section; selecting it opens Set Sleep Timer so you can enter the duration there.

## Discovery

The Discover command tries SSDP/UPnP and Bonjour/mDNS, then shows Denon-like devices. Select a device to copy its host and open extension preferences so you can paste it into the Host field. You can still copy the host manually from the secondary action.

If discovery does not find your receiver, enter the IP address manually in Raycast preferences and use the regular control commands.

## Menu Bar

The Menu Bar command shows receiver status and quick actions for power, volume, mute, favorited input switching, sleep timer, and refresh. Input descriptions are intentionally hidden in the menu bar to keep the menu compact. It updates after controls run and whenever you open the menu. Enable Background Refresh for Menu Bar in Raycast to check for changes from other remotes every minute.

## Privacy

This extension only talks to the receiver host you configure, plus local-network discovery requests when you run Discover. It does not use cloud services, analytics, account credentials, or external APIs.

## Troubleshooting

- If commands fail, confirm the receiver and Mac are on the same LAN.
- If Power on fails from standby, enable Network Standby on the receiver.
- If the receiver IP changes, set a DHCP reservation in your router and update the Host preference.
- If direct Set Volume is blocked, raise the Maximum Volume preference intentionally. The protocol supports `0` to `60`, but the extension defaults to a safer maximum of `25`.
