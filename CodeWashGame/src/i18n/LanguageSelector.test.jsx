// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import LanguageSelector from './LanguageSelector.jsx';
import { I18nProvider } from './I18nProvider.jsx';
import { LANGUAGES } from './languages.js';
import { LANGUAGE_STORAGE_KEY } from './languageStorage.js';

afterEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.lang = 'en';
});

describe('LanguageSelector', () => {
    it('opens the registered language list and changes the saved locale', () => {
        render(
            <I18nProvider>
                <LanguageSelector />
            </I18nProvider>,
        );

        fireEvent.click(screen.getByRole('button', { name: /Language/ }));
        const options = screen.getByRole('group', { name: 'Choose a language' });
        LANGUAGES.forEach(({ label }) => expect(screen.getByRole('button', { name: new RegExp(label) })).toBeTruthy());

        fireEvent.click(screen.getByRole('button', { name: /Español/ }));
        expect(screen.queryByRole('group')).toBeNull();
        expect(screen.getByText('Idioma actual: Español')).toBeTruthy();
        expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('es');
        expect(document.documentElement.lang).toBe('es');
        expect(options).toBeTruthy();
    });

    it('renders an icon-only main-menu button whose list opens upward', () => {
        render(
            <I18nProvider>
                <LanguageSelector variant="header" className="absolute" style={{ bottom: '24px' }} />
            </I18nProvider>,
        );

        const trigger = screen.getByRole('button', { name: 'Language' });
        expect(trigger.textContent).toBe('');
        expect(trigger.title).toBe('Current language: English');
        expect(trigger.parentElement.style.bottom).toBe('24px');

        fireEvent.click(trigger);
        expect(screen.getByRole('group', { name: 'Choose a language' }).className).toContain('bottom-full');
        fireEvent.click(screen.getByRole('button', { name: /Español/ }));
        expect(screen.getByRole('button', { name: 'Idioma' }).title).toBe('Idioma actual: Español');
    });
});
