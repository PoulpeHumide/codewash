# ADR-009: Encapsulate runtime and shared game state

- **Status:** Accepted
- **Date:** 2026-11-29
- **Debt item:** DEBT-12

## Context

The sound manager's default instance and Electron's `mainWindow` were hidden mutable module state. Electron startup also happened while importing `main.cjs`, making lifecycle tests dependent on launching the runtime. In the React UI, `App.jsx` passed shared state and callbacks to the game chrome, carousel, and overlay components through large prop objects.

The refactor must preserve the exported sound-manager API and default playback behavior, Electron security and lifecycle behavior, saved profiles, game progression, themes, combat, achievements, and keyboard/mouse interactions.

## Decision

- Keep `createSoundManager(deps)` as the owner of all per-instance audio state. Place the backward-compatible default instance in `defaultSoundManager.js` and keep the existing named exports in `soundManager.js`.
- Add `createAppController(electronDeps)` to own window state and lifecycle handlers. Keep the existing window options, `dist/index.html` path, packaged developer-tools shortcut guard, and close/activate behavior. `main.cjs` starts the app only when it is the entry module and permits injected dependencies in tests.
- Add a focused `GameStateProvider` and `useGameState` hook around the three primary game views. Keep component props as a fallback so isolated mounts and existing tests remain supported; `App.jsx` remains the composition root.

## Consequences

- Multiple sound-manager instances have isolated BGM and SFX state; existing application imports still use the same default manager.
- Importing the Electron entry module has no application startup side effects. The lifecycle controller and entry module have 100% line, statement, function, and branch coverage.
- Shared state no longer passes through large prop objects from `App.jsx` to its three primary views. The provider is injectable without adding a state-management dependency.
- The full suite passes with 219 tests, existing coverage thresholds unchanged, and 99.21% overall line coverage.

## Alternatives considered

- **Remove all default audio behavior and require every caller to inject a manager:** rejected because it breaks the existing sound-manager import contract and application assembly.
- **Introduce Redux or Zustand:** rejected because the state boundary is limited to three sibling presentation areas, and React context is sufficient without adding a dependency or store lifecycle.
- **Keep passing the full prop objects:** rejected because it leaves the existing state wiring coupled across the composition root and view boundaries.
- **Use a general dependency-injection container for Electron:** rejected because a small explicit factory makes dependencies and lifecycle ownership easier to test.
