// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../../constants/achievements';
import { I18nProvider } from '../../i18n/I18nProvider.jsx';
import AchievementCard from './AchievementCard.jsx';

afterEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.lang = 'en';
});

describe('AchievementCard translations', () => {
    it('translates one-time achievement names, descriptions, and status', () => {
        localStorage.setItem('languagePreference_v1', 'es');
        render(
            <I18nProvider>
                <AchievementCard
                    achievement={ACHIEVEMENTS.first_steps}
                    stats={{ totalMobsDefeated: 1 }}
                    skills={{}}
                    index={0}
                />
            </I18nProvider>,
        );

        expect(screen.getByText('Primeros pasos')).toBeTruthy();
        expect(screen.getByText('Derrota a tu primer enemigo')).toBeTruthy();
        expect(screen.getByText('✓ Desbloqueado')).toBeTruthy();
    });

    it('translates the current tier and progress for tiered achievements', () => {
        localStorage.setItem('languagePreference_v1', 'es');
        render(
            <I18nProvider>
                <AchievementCard
                    achievement={ACHIEVEMENTS.phantom_hunter}
                    stats={{ phantomsCaught: 5 }}
                    skills={{}}
                    index={0}
                />
            </I18nProvider>,
        );

        expect(screen.getByText('Cazafantasmas de bronce')).toBeTruthy();
        expect(screen.getByText('Progreso: 5')).toBeTruthy();
        expect(screen.getByText('Siguiente: 10')).toBeTruthy();
    });
});
