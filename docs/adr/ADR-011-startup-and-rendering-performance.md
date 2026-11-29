# ADR-011: Improve startup and rendering performance

- **Status:** Accepted
- **Date:** 2026-11-29

## Context

The initial game bundle eagerly loaded the drawers, modals, and battle game. The entry page showed no feedback while JavaScript initialized, and the skill carousel rerendered when unrelated panels changed. Several transitions also animated every CSS property, including properties that can trigger layout work.

The performance work must preserve the game's interactions and existing animation effects, retain Electron's security configuration, and keep the repository's coverage gates unchanged.

## Decision

- Add a small, static startup screen to `index.html` so the user sees launch feedback before React mounts. `StartupGate` coordinates profile initialization, critical image/audio preloading, and a remaining-time indicator; the sequence accepts an injected clock, timer scheduler, and cancellation signal for deterministic tests.
- Keep the initial duration estimate short and release the game only after the startup work completes. Individual image/audio preload failures are logged and allow the game to continue; sequence-level failures are shown by the gate with an explicit continue action.
- Use `React.lazy` and `Suspense` for the secondary drawers, modals, and battle game. Keep already-opened panels mounted during their close transition, so the existing animation behavior is preserved.
- Memoize the skill carousel and stabilize its hot-path props to avoid rerendering it when opening or closing a panel. Keep `App` as the composition root and retain the existing shared game-state context.
- Shorten panel and card transitions, use a responsive easing curve, and target transformed/opacity properties where possible. Retain the card blur effect without transitioning unrelated layout properties.
- Keep Electron's existing `nodeIntegration: false` and `contextIsolation: true` settings, and wait for `ready-to-show` before displaying the window to avoid a visible blank frame.

## Consequences

- The static loading feedback appears before React; the game screen is displayed once the startup sequence completes. The startup estimate is not a guaranteed wall-clock load time, so first-contentful paint and game-ready time are documented separately.
- The initial JavaScript entry bundle falls from 404,644 B to 348,589 B. Secondary views are downloaded only when first opened.
- The carousel does not rerender when the menu or settings panel opens or closes. The first open of a lazy panel may produce an additional root commit while its chunk resolves.
- The added startup modules and changed behavior are covered by unit and integration tests. Existing coverage thresholds are unchanged.

## Alternatives considered

- **Keep all secondary views in the initial bundle:** rejected because users pay the download and parse cost before using those screens.
- **Show a blank page until React mounts:** rejected because it provides no immediate startup feedback.
- **Use an arbitrary fixed delay without measuring startup work:** rejected because it can either hide a ready game or expose the game before essential initialization completes.
- **Add a new state-management library:** rejected because the existing context and memoized component boundary are sufficient for this optimization.
- **Remove existing animations:** rejected because the interaction and visual behavior are part of the game's current UX; properties and durations are optimized instead.
