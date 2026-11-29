import { useState } from 'react';
import { Languages } from 'lucide-react';
import { LANGUAGES } from './languages.js';
import { useTranslation } from './useTranslation.js';

// Two looks for the same selector:
// - "inline" (default): labelled button, list below it (achievements drawer).
// - "header": icon button styled like the main-menu buttons, list above it
//   (bottom-right corner of the main menu).
const VARIANTS = {
    inline: {
        trigger:
            'flex items-center gap-2 rounded-lg border border-stone-600 bg-stone-900 px-3 py-2 text-white hover:bg-stone-800',
        iconSize: 18,
        iconClass: undefined,
        list: 'left-0 top-full mt-2 min-w-full',
    },
    header: {
        trigger:
            'bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-colors duration-150 shadow-lg',
        iconSize: 48,
        iconClass: 'text-sky-300',
        list: 'right-0 bottom-full mb-2',
    },
};

export default function LanguageSelector({ variant = 'inline', className = 'relative', style }) {
    const [isOpen, setIsOpen] = useState(false);
    const { language, setLanguage, t } = useTranslation();
    const currentLanguage = LANGUAGES.find((item) => item.code === language) || LANGUAGES[0];
    const look = VARIANTS[variant];
    const currentLabel = t('language.current', { language: currentLanguage.label });

    return (
        <div className={className} style={style}>
            <button
                type="button"
                aria-label={t('language.selector')}
                title={currentLabel}
                aria-expanded={isOpen}
                onClick={() => setIsOpen((open) => !open)}
                className={look.trigger}
            >
                <Languages size={look.iconSize} className={look.iconClass} />
                {variant === 'inline' && <span>{currentLabel}</span>}
            </button>
            {isOpen && (
                <div
                    role="group"
                    aria-label={t('language.select')}
                    className={`absolute z-20 grid gap-1 rounded-lg border border-stone-600 bg-stone-950 p-2 shadow-xl ${look.list}`}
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
