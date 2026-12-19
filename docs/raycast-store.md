# Raycast Store preparation

## Check the local build

Run `npm ci`, `npm test`, `npm run lint` and `npm run build` before starting `npm run dev`. Keep the development process running during capture.

- Confirm Discover finds the receiver and Remote refreshes the current readings.
- Check Set Input favorites in the menu bar after Refresh.
- Verify that Set Sleep Timer rejects 121 and lets you correct it. Test a valid timer and cancel it with `off`.
- Check volume at a comfortable listening level. The safety cap applies to Set Volume and Volume Up. Verify power and standby when playback can be interrupted.

## Capture Store screenshots

1. Search Raycast for **Capture Window** and assign an unused hotkey.
2. Choose a single high-contrast wallpaper in Capture Window settings.
3. Open a development command, press the hotkey and enable **Save to Metadata**. Raycast hides development indicators.
4. Review the PNGs in the top-level `metadata/` folder. Each should be 2000 × 1250 pixels. Keep three to six images.

Start with **Set Input** showing starred favorites, **Remote** with live readings and **Set Sleep Timer** opened from the menu bar. Capture the timer presets before submitting. Skip Discover if it exposes a private address or device name.

See [Raycast’s Store guide](https://developers.raycast.com/basics/prepare-an-extension-for-store#adding-screenshots).
