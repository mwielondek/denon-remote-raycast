# Denon Menu Bar Controller Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a conservative Raycast menu bar command for Denon DRA-N5 status and daily controls.

**Architecture:** Keep the Raycast menu-bar entry point thin. Put status presentation decisions in a small pure helper so they are testable without rendering Raycast UI, and reuse the existing short-lived TCP client for commands and status refreshes.

**Tech Stack:** Raycast Extensions API `MenuBarExtra`, TypeScript, React, Vitest.

---

## File Structure

- Modify `package.json`: add the `menu-bar` Raycast command.
- Create `src/lib/menu-bar-status.ts`: derive menu-bar title, icon tint, tooltip, and readable status labels from `DenonStatus`.
- Create `tests/menu-bar-status.test.ts`: verify standby fades the icon and powered-on status shows the volume number.
- Create `src/menu-bar.tsx`: render the menu bar item, dropdown sections, command actions, refresh, and failure state.
- Modify `tests/manifest.test.ts`: verify the manifest exposes the menu-bar command.

### Task 1: Add Testable Menu-Bar Status Presentation

**Files:**
- Create: `src/lib/menu-bar-status.ts`
- Create: `tests/menu-bar-status.test.ts`

- [ ] **Step 1: Write failing tests**

Add tests that require standby to have no title and a muted tint, powered-on volume to display as a title, and unknown/error state to stay readable.

- [ ] **Step 2: Run the new test**

Run `npm test -- tests/menu-bar-status.test.ts`.

Expected: fail because `src/lib/menu-bar-status.ts` does not exist yet.

- [ ] **Step 3: Implement the helper**

Create a pure helper that returns:

- `title: undefined` for standby, unknown, missing, or error state.
- `title: String(volume)` when power is on and volume is known.
- a low-contrast tint for standby.
- a normal tint for powered-on status.
- clear tooltip and dropdown status labels.

- [ ] **Step 4: Run the helper test**

Run `npm test -- tests/menu-bar-status.test.ts`.

Expected: pass.

- [ ] **Step 5: Commit**

Commit the helper and tests.

### Task 2: Add Raycast Menu-Bar Command

**Files:**
- Modify: `package.json`
- Create: `src/menu-bar.tsx`
- Modify: `tests/manifest.test.ts`

- [ ] **Step 1: Write failing manifest test**

Add a test that requires a `menu-bar` command named `menu-bar`.

- [ ] **Step 2: Run the manifest test**

Run `npm test -- tests/manifest.test.ts`.

Expected: fail until `package.json` includes the command.

- [ ] **Step 3: Add the manifest entry and command file**

Add a Raycast command with `mode: "menu-bar"`. Implement `src/menu-bar.tsx` with `MenuBarExtra`, status loading on mount, manual refresh, and actions for power on, standby, volume up, volume down, mute on, and mute off. Each action sends one short-lived TCP command and refreshes status afterwards.

- [ ] **Step 4: Run verification**

Run:

```bash
npm test
npm run lint
npm run build
```

Expected: all commands exit 0.

- [ ] **Step 5: Commit**

Commit the menu-bar command.
