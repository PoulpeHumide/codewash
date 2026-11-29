import { describe, expect, it } from 'vitest';
import en from './locales/en.js';
import es from './locales/es.js';
import { DEFAULT_LANGUAGE, LANGUAGES, isSupportedLanguage, resolveLanguage } from './languages.js';

describe('language registry', () => {
    it('registers English as the default and Spanish with native labels', () => {
        expect(DEFAULT_LANGUAGE).toBe('en');
        expect(LANGUAGES.map(({ code, label }) => ({ code, label }))).toEqual([
            { code: 'en', label: 'English' },
            { code: 'es', label: 'Español' },
        ]);
        expect(LANGUAGES.every(({ flag }) => flag.length > 0)).toBe(true);
    });

    it('validates language codes and resolves unsupported values to the default', () => {
        expect(isSupportedLanguage('en')).toBe(true);
        expect(isSupportedLanguage('es')).toBe(true);
        expect(isSupportedLanguage('fr')).toBe(false);
        expect(isSupportedLanguage(null)).toBe(false);
        expect(resolveLanguage('es')).toBe('es');
        expect(resolveLanguage('fr')).toBe(DEFAULT_LANGUAGE);
    });

    it('keeps every locale key in parity with the default dictionary', () => {
        expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
    });
});
