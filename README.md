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

Run the Discover command first. Select the matching receiver and choose Use This Receiver to save it as the active Denon CEOL host.

If no receiver has been selected, control, status, and menu bar commands show setup guidance instead of sending network commands.

You can also set Manual Host Override in extension preferences. This is useful when discovery is unreliable or you want to pin a fixed IP address or hostname. If Manual Host Override is non-empty, it takes precedence over the receiver selected in Discover until you clear it manually.

## Preferences

- Manual Host Override: optional IP address or hostname to use instead of the receiver selected by Discover. Leave it blank for normal Discover-based setup. If set, it overrides the discovered receiver until you clear it.
- Port: defaults to `23`, the Denon TCP control port.
- Timeout: defaults to `1500` ms.
- Maximum Set Volume: defaults to `25` as a safety cap for direct volume changes.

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
- Status
- Discover
- Menu Bar

## Input Switching

Set Input supports common DRA-N5/RCD-N8 inputs: Internet Radio, Music Server, Spotify, iPod, USB, Analog In, Digital In, and Portable In.

It also includes RCD-N8-only inputs: CD, FM, AM, and DAB. Regional services such as Last.fm, Pandora, and SiriusXM are intentionally excluded from this first store release because they are not tested.

Use Set Input to choose which inputs appear in the menu bar. Each input has an Add to Menu Bar Favorites action; favorited inputs show a star on the right side of the Set Input list. The menu bar only shows favorited inputs, and it hides the Inputs section when no inputs are favorited.

## Sleep Timer

Set Sleep Timer accepts `off` or any whole-minute duration from `1` to `120`. The menu bar has one Sleep Timer item in the Controls section; selecting it opens Set Sleep Timer so you can enter the duration there.

## Discovery

The Discover command tries SSDP/UPnP and Bonjour/mDNS, then shows Denon-like devices. Select a device and choose Use This Receiver to save it as the active receiver. You can clear the saved discovered receiver from Discover, and you can still copy the host manually from the secondary action.

If discovery does not find your receiver, enter the IP address manually in the Manual Host Override preference and use the regular control commands.

## Menu Bar

The Menu Bar command shows receiver status and quick actions for power, volume, mute, favorited input switching, sleep timer, and refresh. Input descriptions are intentionally hidden in the menu bar to keep the menu compact. It uses short network requests only when opened or when an action runs.

## Privacy

This extension only talks to the receiver host you configure, plus local-network discovery requests when you run Discover. It does not use cloud services, analytics, account credentials, or external APIs.

## Troubleshooting

- If commands fail, confirm the receiver and Mac are on the same LAN.
- If Power on fails from standby, enable Network Standby on the receiver.
- If the receiver IP changes, set a DHCP reservation in your router and update the Host preference.
- If direct Set Volume is blocked, raise the Maximum Set Volume preference intentionally. The protocol supports `0` to `60`, but the extension defaults to a safer maximum of `25`.
