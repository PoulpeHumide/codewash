import { useContext } from 'react';
import { I18nContext } from './i18nContext.js';

export const useTranslation = () => useContext(I18nContext);
