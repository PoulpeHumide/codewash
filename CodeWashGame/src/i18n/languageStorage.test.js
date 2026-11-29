// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { createStorageAdapter } from '../utils/storage/storageAdapter';
import { DEFAULT_LANGUAGE } from './languages.js';
import { LANGUAGE_STORAGE_KEY, loadLanguagePreference, saveLanguagePreference } from './languageStorage.js';

const createMemoryStorage = (initialValue = null) => {
    let value = initialValue;
    return {
        getItem: () => value,
        setItem: (_key, nextValue) => {
            value = String(nextValue);
            return true;
        },
        read: () => value,
    };
};

describe('language preference storage', () => {
    beforeEach(() => localStorage.clear());

    it('loads the default when no preference exists and accepts a supported value', () => {
        const storage = createStorageAdapter(createMemoryStorage());
        expect(loadLanguagePreference(storage)).toBe(DEFAULT_LANGUAGE);
        storage.setItem(LANGUAGE_STORAGE_KEY, 'es');
        expect(loadLanguagePreference(storage)).toBe('es');
    });

    it('falls back to the default for an invalid stored code', () => {
        const storage = createStorageAdapter(createMemoryStorage('fr'));
        expect(loadLanguagePreference(storage)).toBe(DEFAULT_LANGUAGE);
    });

    it('persists validated choices and normalizes unsupported values', () => {
        const storage = createMemoryStorage();
        expect(saveLanguagePreference('es', createStorageAdapter(storage))).toBe(true);
        expect(storage.read()).toBe('es');
        expect(saveLanguagePreference('fr', createStorageAdapter(storage))).toBe(true);
        expect(storage.read()).toBe(DEFAULT_LANGUAGE);
    });

    it('uses centralized browser storage when no adapter is passed', () => {
        expect(saveLanguagePreference('es')).toBe(true);
        expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('es');
        expect(loadLanguagePreference()).toBe('es');
    });
});
