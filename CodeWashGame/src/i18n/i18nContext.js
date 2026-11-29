import { createContext } from 'react';
import { DEFAULT_LANGUAGE } from './languages.js';
import { translate } from './translate.js';

const defaultContextValue = {
    language: DEFAULT_LANGUAGE,
    setLanguage: () => DEFAULT_LANGUAGE,
    t: (key, params) => translate(key, params, DEFAULT_LANGUAGE),
};

export const I18nContext = createContext(defaultContextValue);
