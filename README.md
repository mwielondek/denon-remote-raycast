# Denon DRA-N5 Remote

Raycast extension for controlling a Denon DRA-N5 over the local network.

## Requirements

- Raycast installed on macOS.
- Denon DRA-N5 on the same LAN.
- Network Standby enabled on the DRA-N5 if you want Power On to work while the unit is in standby.
- A stable IP address for the DRA-N5. A DHCP reservation in your router is recommended.

## Preferences

- Host: IP address or hostname of the DRA-N5. Leave it blank while using Discover; set it before using the control and Status commands.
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

The Discover command tries SSDP/UPnP first. If that does not find a device, it falls back to Bonjour/mDNS and looks for Denon-like AirPlay or RAOP services. It shows the discovered host or IP address so you can paste it into the Host preference if needed.

If discovery does not find the DRA-N5, enter the IP address manually in Raycast preferences and use the regular control commands.

## Notes

- Set Volume accepts values from `0` to `60`, but the extension also applies the safety cap from the Maximum Set Volume preference.
- The Denon command protocol uses TCP port `23` and carriage-return terminated ASCII commands.
