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

## Prepare a Store update

Keep writing features and tests in this repository. Update CHANGELOG.md, then commit or stage the intended files. The release commands stop if Git sees unstaged edits or untracked files. Ignored files stay local.

```sh
npm run release:prepare
npm run release:preview
```

Preparation runs a clean install, tests, lint and build on a temporary copy of the Git index (the files selected for the next commit). It copies only Store files, removes test and release tooling from the copied configuration, and regenerates the copied lockfile. A second clean install, lint and build verify the Store version independently.

The validated source folder is `.raycast/release/denon-ceol-remote/`. Preparation replaces that generated folder on success. Edit the original files and rerun preparation whenever anything changes. If you add new asset formats, configuration files or build tools, review the inclusion rules in `scripts/release-files.mjs`.

Preview uses Git and the authenticated GitHub CLI to find the open initial PR on `mwielondek:add-denon-ceol-remote`. Otherwise it compares with Raycast’s main branch. Select a different baseline explicitly when needed.

- `npm run release:preview -- --pr 35569` compares with a specific PR.
- `npm run release:preview -- --main` checks the published source after the initial merge.

Read the diff from Raycast’s version to the prepared version. Review deletions and any outside contributions before proceeding. Bring changes you want to keep into the development repository and prepare again.

Neither command pushes or publishes. For submission, sync only the validated folder into `extensions/denon-ceol-remote/` on a separate branch of the Raycast fork. Review the Git diff there before pushing. Avoid running `npm run publish` from the development checkout because it contains tests and development tooling.
