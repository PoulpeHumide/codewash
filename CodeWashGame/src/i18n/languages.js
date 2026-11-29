import en from './locales/en.js';
import es from './locales/es.js';

export const DEFAULT_LANGUAGE = 'en';

export const LANGUAGES = [
    { code: 'en', label: 'English', flag: '🇺🇸', messages: en },
    { code: 'es', label: 'Español', flag: '🇪🇸', messages: es },
];

export const LANGUAGE_MESSAGES = Object.fromEntries(LANGUAGES.map(({ code, messages }) => [code, messages]));

export const isSupportedLanguage = (code) => Object.hasOwn(LANGUAGE_MESSAGES, code);

export const resolveLanguage = (code) => (isSupportedLanguage(code) ? code : DEFAULT_LANGUAGE);
