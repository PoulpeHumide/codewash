import { DEFAULT_LANGUAGE, LANGUAGE_MESSAGES, resolveLanguage } from './languages.js';

const interpolate = (message, params) =>
    message.replace(/\{\{(\w+)\}\}/g, (placeholder, name) =>
        Object.hasOwn(params, name) ? String(params[name]) : placeholder,
    );

export const translate = (key, params = {}, language = DEFAULT_LANGUAGE) => {
    const resolvedLanguage = resolveLanguage(language);
    const defaultMessages = LANGUAGE_MESSAGES[DEFAULT_LANGUAGE];
    const message = LANGUAGE_MESSAGES[resolvedLanguage][key] ?? defaultMessages[key] ?? key;
    return interpolate(message, params ?? {});
};
