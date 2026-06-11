# Input Favorites and Sleep Menu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let users manage menu-bar input favorites from Set Input, and move sleep timer selection into the Set Sleep Timer command.

**Architecture:** Store favorite input values in Raycast LocalStorage through a small helper module so both Set Input and Menu Bar use the same source of truth. Keep Denon command formatting pure and tested. Use Raycast `launchCommand` to open Set Sleep Timer from the menu bar.

**Tech Stack:** Raycast extension API, React, TypeScript, Vitest.

---

### Task 1: Plan Commit

**Files:**
- Create: `docs/superpowers/plans/2026-06-11-input-favorites-sleep-menu.md`

- [ ] **Step 1: Commit this plan**

Run:

```bash
git add docs/superpowers/plans/2026-06-11-input-favorites-sleep-menu.md
git commit -m "docs: plan input favorites and sleep menu changes"
```

### Task 2: Input Favorites

**Files:**
- Create: `src/lib/input-favorites.ts`
- Create: `tests/input-favorites.test.ts`
- Modify: `src/lib/menu-bar-actions.ts`
- Modify: `src/menu-bar.tsx`
- Modify: `src/set-input.tsx`
- Modify: `tests/menu-bar-actions.test.ts`

- [ ] **Step 1: Write failing tests**

Add tests for parsing stored favorites, toggling favorites, and building menu-bar input actions from only favorited input values.

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
npm test -- tests/input-favorites.test.ts tests/menu-bar-actions.test.ts
```

Expected: fail because `src/lib/input-favorites.ts` and filtered action helpers do not exist yet.

- [ ] **Step 3: Implement favorites**

Create a LocalStorage-backed helper, load favorites in Set Input and Menu Bar, show `Icon.Star` as a right-side accessory for favorited rows, and hide the menu-bar Inputs section when the favorite list is empty.

- [ ] **Step 4: Run tests**

Run:

```bash
npm test -- tests/input-favorites.test.ts tests/menu-bar-actions.test.ts
```

Expected: pass.

- [ ] **Step 5: Commit**

Run:

```bash
git add src/lib/input-favorites.ts tests/input-favorites.test.ts src/lib/menu-bar-actions.ts src/menu-bar.tsx src/set-input.tsx tests/menu-bar-actions.test.ts
git commit -m "feat: add menu bar input favorites"
```

### Task 3: Sleep Timer Command Flow

**Files:**
- Modify: `src/lib/format.ts`
- Modify: `src/lib/menu-bar-actions.ts`
- Modify: `src/menu-bar.tsx`
- Modify: `src/set-sleep-timer.ts`
- Modify: `tests/format.test.ts`
- Modify: `tests/menu-bar-actions.test.ts`
- Modify: `package.json`

- [ ] **Step 1: Write failing tests**

Add tests for parsing `off`, rejecting non-whole-number sleep values, enforcing `1` to `120`, and exposing one menu action that launches Set Sleep Timer.

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
npm test -- tests/format.test.ts tests/menu-bar-actions.test.ts tests/manifest.test.ts
```

Expected: fail because sleep parsing and menu launch action are not implemented.

- [ ] **Step 3: Implement sleep flow**

Change the sleep command argument to text, validate `off` or `1` to `120`, remove direct sleep duration menu actions, and add one menu-bar control that launches `set-sleep-timer`.

- [ ] **Step 4: Run tests**

Run:

```bash
npm test -- tests/format.test.ts tests/menu-bar-actions.test.ts tests/manifest.test.ts
```

Expected: pass.

- [ ] **Step 5: Commit**

Run:

```bash
git add src/lib/format.ts src/lib/menu-bar-actions.ts src/menu-bar.tsx src/set-sleep-timer.ts tests/format.test.ts tests/menu-bar-actions.test.ts tests/manifest.test.ts package.json
git commit -m "feat: open sleep timer from menu bar"
```

### Task 4: Documentation and Final Verification

**Files:**
- Modify: `README.md`
- Modify: `package.json`

- [ ] **Step 1: Update docs and command copy**

Explain that Set Input manages favorites and the menu bar only shows favorited inputs. Explain that Set Sleep Timer accepts `off` or `1` to `120` minutes.

- [ ] **Step 2: Run full verification**

Run:

```bash
npm test
npm run build
```

Expected: both commands exit successfully.

- [ ] **Step 3: Commit docs**

Run:

```bash
git add README.md package.json
git commit -m "docs: explain input favorites and sleep timer"
```
