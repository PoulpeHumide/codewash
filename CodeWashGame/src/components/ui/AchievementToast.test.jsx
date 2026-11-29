// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../../i18n/I18nProvider.jsx';
import AchievementToast from './AchievementToast.jsx';

afterEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.lang = 'en';
});

describe('AchievementToast translations', () => {
    it('translates standard and tiered achievement notifications', () => {
        localStorage.setItem('languagePreference_v1', 'es');
        const { rerender } = render(
            <I18nProvider>
                <AchievementToast achievementId="trivia_first_game" />
            </I18nProvider>,
        );

        expect(screen.getByText('¡LOGRO DESBLOQUEADO!')).toBeTruthy();
        expect(screen.getByText('Mente curiosa')).toBeTruthy();

        rerender(
            <I18nProvider>
                <AchievementToast achievementId="trivia_mastery" tierIndex={0} />
            </I18nProvider>,
        );
        expect(screen.getByText('Erudito de Trivia de bronce')).toBeTruthy();
        expect(screen.getByText('Nivel Bronce')).toBeTruthy();
    });

    it('renders nothing for unknown achievement identifiers', () => {
        render(
            <I18nProvider>
                <AchievementToast achievementId="unknown" />
            </I18nProvider>,
        );
        expect(screen.queryByText('¡LOGRO DESBLOQUEADO!')).toBeNull();
    });
});
