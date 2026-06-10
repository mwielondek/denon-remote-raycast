# Denon DRA-N5 Remote

Raycast extension for controlling a Denon DRA-N5 over the local network.

## Requirements

- Raycast installed on macOS.
- Denon DRA-N5 on the same LAN.
- Network Standby enabled on the DRA-N5 if you want Power On to work while the unit is in standby.
- A stable IP address for the DRA-N5. A DHCP reservation in your router is recommended.

## Preferences

- Host: optional fallback IP address or hostname of the DRA-N5. The Discover command can save a discovered host automatically, and that saved host is used before this manual preference.
- Port: defaults to `23`.
- Timeout: defaults to `1500` ms.
- Maximum Set Volume: defaults to `25` as a safety cap for direct volume changes.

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

The Discover command tries SSDP/UPnP and Bonjour/mDNS, then shows Denon-like devices. Select a device to save its host automatically for the control and Status commands. You can still copy the host manually from the secondary action.

If discovery does not find the DRA-N5, enter the IP address manually in Raycast preferences and use the regular control commands.

## Notes

- Set Volume accepts values from `0` to `60`, but the extension also applies the safety cap from the Maximum Set Volume preference.
- The Denon command protocol uses TCP port `23` and carriage-return terminated ASCII commands.
