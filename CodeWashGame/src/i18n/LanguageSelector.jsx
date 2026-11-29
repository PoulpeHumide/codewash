import { useState } from 'react';
import { Languages } from 'lucide-react';
import { LANGUAGES } from './languages.js';
import { useTranslation } from './useTranslation.js';

export default function LanguageSelector() {
    const [isOpen, setIsOpen] = useState(false);
    const { language, setLanguage, t } = useTranslation();
    const currentLanguage = LANGUAGES.find((item) => item.code === language) || LANGUAGES[0];

    return (
        <div className="relative">
            <button
                type="button"
                aria-label={t('language.selector')}
                aria-expanded={isOpen}
                onClick={() => setIsOpen((open) => !open)}
                className="flex items-center gap-2 rounded-lg border border-stone-600 bg-stone-900 px-3 py-2 text-white hover:bg-stone-800"
            >
                <Languages size={18} />
                <span>{t('language.current', { language: currentLanguage.label })}</span>
            </button>
            {isOpen && (
                <div
                    role="group"
                    aria-label={t('language.select')}
                    className="absolute left-0 top-full z-20 mt-2 grid min-w-full gap-1 rounded-lg border border-stone-600 bg-stone-950 p-2 shadow-xl"
                >
                    {LANGUAGES.map((item) => (
                        <button
                            key={item.code}
                            type="button"
                            aria-pressed={language === item.code}
                            onClick={() => {
                                setLanguage(item.code);
                                setIsOpen(false);
                            }}
                            className="flex items-center gap-2 whitespace-nowrap rounded px-3 py-2 text-left text-white hover:bg-stone-800"
                        >
                            <span aria-hidden="true">{item.flag}</span>
                            <span>{item.label}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
