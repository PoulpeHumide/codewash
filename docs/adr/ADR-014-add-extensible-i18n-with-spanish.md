# ADR-014: Add extensible localization with Spanish

- **Status:** Accepted
- **Date:** 2026-11-29

## Context

The interface used English literals across menus, dialogs, startup, achievements, cosmetics, and mini-games. The project needs Spanish support while keeping English as the initial language so existing users and characterization tests retain their established labels. Future locales should not require edits to individual React components.

## Decision

- Add a central language registry with native labels and locale message dictionaries. English (`en`) remains the default; Spanish (`es`) is registered as the second locale.
- Route UI copy through a pure `t(key, params)` translator that interpolates `{{name}}` placeholders and falls back to the default locale when a key is absent.
- Provide the translator through `I18nProvider` and `useTranslation`. The provider validates persisted language codes through the existing storage adapter and synchronizes the document language and title.
- Generate the menu language selector from the registry. A future locale adds one dictionary and one registry entry; UI components do not change.
- Check locale key parity in tests. Keep English learning content where translating it would invalidate the game's expected answers.

## Consequences

- The interface can switch between English and Spanish immediately, and the preference survives reloads without changing profile schemas or storage keys.
- Missing translations remain usable through English fallback instead of rendering blank content.
- Developers must maintain key parity and provide meaningful Spanish values when adding or changing UI copy.
- Trivia questions and offline fallback questions remain in English because answer validation and learning content are English-based; locally rendered labels, instructions, and fallback notices are localized.

## Alternatives considered

- **Translate strings inline in components:** rejected because each future language would require UI edits and make key completeness difficult to verify.
- **Adopt a third-party i18n package:** rejected because the current scope needs only dictionary lookup, interpolation, fallback, and React context; a dependency would add configuration and runtime weight without needed features.
- **Change the default language to Spanish:** rejected because it would break the existing English-first behavior and characterization expectations.
