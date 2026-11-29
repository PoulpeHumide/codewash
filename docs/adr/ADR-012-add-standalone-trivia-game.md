# ADR-012: Add a standalone Trivia game

- **Status:** Accepted
- **Date:** 2026-03-05

The standalone-progression decision in this ADR is superseded by [ADR-013](./ADR-013-centralize-game-registration-and-trivia-progression.md).

## Context

The game has six tracked skills whose identifiers are used by profile storage, combat progression, levels, and achievements. The Trivia assignment introduces a new game before the follow-up _New game+_ work, which will decide how it participates in those shared systems. Registering Trivia as a skill now could leave consumers without skill configuration, level data, or achievement rules.

The new game must remain playable offline and its API behavior and answer order must be deterministic in tests without real network access.

## Decision

- Add Trivia as a standalone game launched from `GameChrome`; do not add `trivia` to `SKILL_DATA`, profile saves, level calculations, or achievement definitions. Its score and streak exist only in the game instance.
- Load multiple-choice questions from Open Trivia DB through a small client that accepts injected `fetch` and random-number functions. Validate response codes and question fields before use, decode HTML entities as text, and shuffle answers with an injected random source.
- Use a built-in set of original fallback questions when the endpoint is unavailable, rate-limited, or returns invalid data. Show the fallback status in the interface instead of failing to start.
- Keep game rules in a pure state module and render questions as text; do not inject API strings as HTML. Tests provide fake fetch responses and fixed random values, so the suite never contacts the public API.

## Consequences

- The game can be played with or without a network connection and remains testable without browser or API credentials.
- Starting or completing Trivia does not modify existing profile saves, skill levels, or achievement progress. Integrating those systems is deferred to _New game+_.
- Online play sends only the fixed question-count and multiple-choice query parameters to Open Trivia DB; no player profile or gameplay state is included.
- API outages, rate limits, and invalid responses produce a visible offline-mode message; malformed caller configuration remains an explicit error.

## Alternatives considered

- **Register Trivia as a seventh tracked skill immediately:** rejected because level, theme, combat, and achievement consumers assume the existing skill set; wiring those contracts belongs to _New game+_.
- **Call `fetch` and shuffle answers directly in the React component:** rejected because it couples network, UI, and randomness, making deterministic tests and fallback handling harder.
- **Require an online API for every game:** rejected because rate limits and connectivity loss would make the feature unavailable.
- **Render API strings as HTML to decode entities:** rejected because rendering decoded text avoids turning remote content into markup.
