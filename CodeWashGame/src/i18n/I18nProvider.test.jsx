// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from './I18nProvider.jsx';
import { LANGUAGE_STORAGE_KEY } from './languageStorage.js';
import { useTranslation } from './useTranslation.js';

const Probe = () => {
    const { language, setLanguage, t } = useTranslation();
    return (
        <div>
            <p>{language}</p>
            <p>{t('settings.title')}</p>
            <button onClick={() => setLanguage('es')}>Spanish</button>
            <button onClick={() => setLanguage('unknown')}>Invalid</button>
        </div>
    );
};

const createStorage = (initialValue = null, writeResult = true) => {
    const values = new Map(initialValue ? [[LANGUAGE_STORAGE_KEY, initialValue]] : []);
    return {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => {
            if (writeResult) values.set(key, String(value));
            return writeResult;
        },
        values,
    };
};

afterEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.lang = 'en';
    document.title = '';
});

describe('I18nProvider', () => {
    it('defaults to English, updates the document, and persists a language change', () => {
        const storage = createStorage();
        render(
            <I18nProvider storage={storage}>
                <Probe />
            </I18nProvider>,
        );

        expect(screen.getByText('en')).toBeTruthy();
        expect(screen.getByText('Settings')).toBeTruthy();
        expect(document.documentElement.lang).toBe('en');

        fireEvent.click(screen.getByRole('button', { name: 'Spanish' }));
        expect(screen.getByText('es')).toBeTruthy();
        expect(screen.getByText('Ajustes')).toBeTruthy();
        expect(storage.values.get(LANGUAGE_STORAGE_KEY)).toBe('es');
        expect(document.documentElement.lang).toBe('es');
        expect(document.title).toBe('Level Up RPG');
    });

    it('loads a saved locale and resolves invalid selections to English', () => {
        const storage = createStorage('es');
        render(
            <I18nProvider storage={storage}>
                <Probe />
            </I18nProvider>,
        );
        expect(screen.getByText('Ajustes')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Invalid' }));
        expect(screen.getByText('en')).toBeTruthy();
        expect(storage.values.get(LANGUAGE_STORAGE_KEY)).toBe('en');
    });

    it('updates the active locale even if preference persistence fails', () => {
        render(
            <I18nProvider storage={createStorage(null, false)}>
                <Probe />
            </I18nProvider>,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Spanish' }));
        expect(screen.getByText('es')).toBeTruthy();
        expect(screen.getByText('Ajustes')).toBeTruthy();
    });

    it('provides a default English translator when no provider is mounted', () => {
        render(<Probe />);
        expect(screen.getByText('Settings')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Spanish' }));
        expect(screen.getByText('en')).toBeTruthy();
    });
});
