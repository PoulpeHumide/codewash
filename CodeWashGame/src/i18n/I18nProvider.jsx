import { useCallback, useEffect, useMemo, useState } from 'react';
import { browserStorage } from '../utils/storage/storageAdapter';
import { I18nContext } from './i18nContext.js';
import { DEFAULT_LANGUAGE, resolveLanguage } from './languages.js';
import { loadLanguagePreference, saveLanguagePreference } from './languageStorage.js';
import { translate } from './translate.js';

export const I18nProvider = ({ children, storage = browserStorage }) => {
    const [language, setLanguageState] = useState(() => loadLanguagePreference(storage));
    const setLanguage = useCallback(
        (candidate) => {
            const nextLanguage = resolveLanguage(candidate);
            const result = saveLanguagePreference(nextLanguage, storage);
            setLanguageState(nextLanguage);
            return result;
        },
        [storage],
    );
    const t = useCallback((key, params) => translate(key, params, language), [language]);

    useEffect(() => {
        document.documentElement.lang = language;
        document.title = t('app.title');
    }, [language, t]);

    const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);
    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};
