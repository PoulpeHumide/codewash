import { browserStorage } from '../utils/storage/storageAdapter';
import { DEFAULT_LANGUAGE, resolveLanguage } from './languages.js';

export const LANGUAGE_STORAGE_KEY = 'languagePreference_v1';

export const loadLanguagePreference = (storage = browserStorage) =>
    resolveLanguage(storage.getItem(LANGUAGE_STORAGE_KEY) || DEFAULT_LANGUAGE);

export const saveLanguagePreference = (language, storage = browserStorage) =>
    storage.setItem(LANGUAGE_STORAGE_KEY, resolveLanguage(language));
