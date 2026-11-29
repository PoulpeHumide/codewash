# ADR-007: Share drawer and modal components

- **Status:** Accepted
- **Date:** 2026-11-29
- **Debt item:** DEBT-08

## Context

`MenuDrawer_old.jsx` had no code, test, or configuration consumers. Active drawers and confirmation modals also repeated visual structures, increasing code duplication and component complexity. The cleanup must preserve the existing public props, text, callbacks, Tailwind classes, focus behavior, and portal behavior.

## Decision

- Delete `MenuDrawer_old.jsx` in an isolated `chore` commit after searching tracked files and the full repository for references. Keep historical debt measurements as historical documentation.
- Extract `BaseModal` to share the existing overlay, panel, close button, z-index, border style, and optional portal. Keep `ResetModal` inline and render the parental modal through `document.body`, matching their previous placement.
- Extract `MaskedInputSlots` for the hidden text input and its focusable slot wrapper. Each modal retains its own input validation and slot rendering.
- Extract `CosmeticEffectCard` to share effect button, preview, selected/locked states, color picker, and tooltip frame. Keep the two effect datasets and their selection rules in `CosmeticsDrawer`.
- Extract achievement state presentation to `AchievementCard`, reducing `MenuDrawer` rendering complexity without changing its props or calculations.
- Add characterization assertions before extraction for picker event propagation, selection, input focus, and successful parental verification. The existing UI integration suite exercises the shared components.

## Consequences

- Target component line coverage is 100%; each new component has 100% line coverage.
- `MenuDrawer.jsx` and `CosmeticsDrawer.jsx` no longer contain functions above the complexity threshold of 10.
- The current jscpd command reports five remaining clone groups, none in the targeted drawers or modals. The old drawer removal, tests, and refactor are kept as separate commits.
- No coverage, lint, jscpd, or CI configuration was changed.

## Alternatives considered

- **Keep the old drawer for possible future reuse:** rejected because repository-wide searches found no consumer and the active drawer is independent.
- **Merge the two modal flows into one configurable form component:** rejected because their validation rules and content differ; only their presentational shell and input wrapper are shared.
- **Make all cosmetic effects one data-driven configuration with a single tooltip schema:** rejected because badge and achievement unlock information have distinct content and selection behavior.
- **Suppress jscpd or complexity warnings through configuration:** rejected because the duplication is removed structurally and project quality gates must remain unchanged.
