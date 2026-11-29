// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GAME_REGISTRY } from '../../constants/gameRegistry';
import { I18nProvider } from '../../i18n/I18nProvider.jsx';
import MenuDrawer from './MenuDrawer.jsx';

const skills = Object.fromEntries(
    GAME_REGISTRY.map(({ id }) => [id, { level: 1, xp: 0, difficulty: 1, earnedBadges: [] }]),
);

afterEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.lang = 'en';
    document.title = '';
});

describe('MenuDrawer language selection', () => {
    it('switches menu content to Spanish and persists the selection', () => {
        render(
            <I18nProvider>
                <MenuDrawer isOpen skills={skills} stats={{}} />
            </I18nProvider>,
        );

        fireEvent.click(screen.getByText('Current language: English').closest('button'));
        fireEvent.click(screen.getByText('Español').closest('button'));

        expect(screen.getByText('Logros')).toBeTruthy();
        expect(screen.getByText('Idioma actual: Español')).toBeTruthy();
        expect(localStorage.getItem('languagePreference_v1')).toBe('es');
        expect(document.documentElement.lang).toBe('es');
    });
});
