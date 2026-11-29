# ADR-013: Centralize game registration and integrate Trivia progression

- **Status:** Accepted
- **Date:** 2026-11-29

## Context

The original six skill IDs feed profile hydration, carousel rendering, combat XP, rank rewards, achievements, and cosmetics. Trivia was initially isolated to avoid incomplete save and achievement integrations. Adding each game by hand to these consumers would create missing-profile fields and divergent progression rules.

## Decision

- Introduce `gameRegistry.js` as the declarative source of game metadata, progression configuration, achievements, collectibles, and UI presentation. The legacy `SKILL_DATA` export is derived from the registry so existing consumers retain their import contract.
- Provide `createGameDefinition` for standard and specialized entries. The carousel derives unlocked difficulty from registered progression rules; combat and Trivia share the rank-milestone utility.
- Register Trivia as a tracked skill. A completed run reports score, question count, best streak, and content difficulty to the application. Pure progression logic validates the result, awards XP proportionally to the score using existing XP curves, and returns level, difficulty, and rank rewards.
- Store Trivia totals, correct answers, best streak, and perfect games in the existing profile statistics object. New stat defaults are merged into partial legacy saves, and profile hydration creates a default Trivia skill without changing storage keys or discarding unknown saved fields.
- Declare Trivia achievements and two equipable collectibles in the same game definition. Achievement state and collectible availability are derived from profile state and persisted level/badge data.
- Keep Trivia's UI lazy-loaded and request difficulty tiers from Open Trivia DB. Offline questions inherit the selected difficulty. Tests inject fetch and randomness and verify the completed result reaches the saved profile; CI performs no real API call.

## Consequences

- Trivia contributes to aggregate levels, difficulty access, rank badges, achievements, and game rewards while preserving the original level, XP, and profile-storage contracts.
- Old profiles are hydrated in memory with Trivia at level 1 and zeroed Trivia stats, then saved through the existing profile key. No one-time migration or localStorage version change is required.
- Future skill games can declare standard metadata and optional rules in one place. Specialized games add a pure result adapter and an optional lazy UI entry instead of forking global XP and milestone behavior.

## Alternatives considered

- **Scatter Trivia-specific checks across `App`, storage, achievements, and cosmetics:** rejected because each future game would repeat registration and migration logic.
- **Persist Trivia in a separate localStorage key:** rejected because it would split profile totals and introduce synchronization and migration risks.
- **Replace the current progression system with a new state-management library:** rejected because the existing profile hooks and immutable updates already provide the required behavior without a broad rewrite.
- **Award flat XP unrelated to the existing difficulty curves:** rejected because it would make Trivia progression inconsistent with the other games.
