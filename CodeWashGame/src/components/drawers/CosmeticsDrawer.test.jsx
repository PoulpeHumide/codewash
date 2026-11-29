// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../i18n/I18nProvider.jsx';
import CosmeticsDrawer from './CosmeticsDrawer.jsx';

afterEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.lang = 'en';
});

describe('CosmeticsDrawer translations', () => {
    it('translates theme, effect, badge, and Trivia reward content', () => {
        localStorage.setItem('languagePreference_v1', 'es');
        render(
            <I18nProvider>
                <CosmeticsDrawer
                    isOpen
                    activeTheme="minecraft"
                    setActiveTheme={vi.fn()}
                    selectedBorder="solid"
                    setSelectedBorder={vi.fn()}
                    borderColor="#FFD700"
                    setBorderColor={vi.fn()}
                    unlockedBorders={[]}
                    unlockedAchievements={[]}
                    unlockedCollectibles={[]}
                />
            </I18nProvider>,
        );

        expect(screen.getByText('Temas y cosméticos')).toBeTruthy();
        expect(screen.getByText('Elegir tema')).toBeTruthy();
        expect(screen.getByText('Efectos de borde')).toBeTruthy();
        expect(screen.getByText('Recompensas del juego')).toBeTruthy();
        expect(screen.getByText('Corona del saber')).toBeTruthy();
        expect(screen.getByText('Memoria perfecta')).toBeTruthy();
        expect(screen.getByText(/Consigue la insignia Madera/)).toBeTruthy();
    });
});
