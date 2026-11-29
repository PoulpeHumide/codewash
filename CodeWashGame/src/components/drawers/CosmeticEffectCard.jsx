import React from 'react';
import { Info } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation.js';

const getButtonStateClass = (unlocked, isSelected) => {
    if (!unlocked) return 'bg-slate-800/50 border-slate-600 opacity-70 cursor-not-allowed';
    if (isSelected) return 'bg-yellow-900/30 border-yellow-400 ring-2 ring-yellow-400/20';
    return 'bg-slate-800/70 border-slate-600 hover:border-yellow-400/50 hover:scale-105';
};

const getIconClass = (unlocked) => (unlocked ? 'text-slate-300' : 'text-slate-600');
const getNameClass = (unlocked) => (unlocked ? 'text-yellow-400' : 'text-slate-500');
const getDescriptionClass = (unlocked) => (unlocked ? 'text-slate-400' : 'text-slate-600');

const CosmeticEffectCard = ({
    effect,
    unlocked,
    isSelected,
    tooltipPosition,
    onSelect,
    previewClassName,
    previewStyle,
    showPicker = false,
    borderColor,
    onBorderColorChange,
    tooltip,
    tooltipWidth = 'w-64',
}) => {
    const IconComponent = effect.icon;
    const { t } = useTranslation();

    return (
        <div className="relative group">
            <button
                onClick={onSelect}
                disabled={!unlocked}
                className={`relative p-3 rounded-lg border-2 transition-all duration-300 w-full ${getButtonStateClass(unlocked, isSelected)}`}
            >
                <div className="flex flex-col gap-2 items-center">
                    <div className="flex items-center justify-center gap-2">
                        <div className={previewClassName} style={previewStyle}>
                            <IconComponent size={32} className={getIconClass(unlocked)} />
                        </div>
                        {!unlocked && <Info size={16} className="text-slate-500" />}
                    </div>
                    <div className="text-center">
                        <div className={`text-sm font-bold ${getNameClass(unlocked)}`}>
                            {t(`cosmetic.${effect.id}.name`)}
                        </div>
                        <div className={`text-xs ${getDescriptionClass(unlocked)}`}>
                            {t(`cosmetic.${effect.id}.description`)}
                        </div>
                    </div>
                    {isSelected && (
                        <div className="absolute top-1 right-1 bg-yellow-400 text-black text-[9px] font-bold px-1.5 py-0.5 rounded">
                            {t('cosmetic.active')}
                        </div>
                    )}
                    {showPicker && (
                        <div className="mt-2 p-2 bg-slate-900/80 rounded border border-slate-600 w-full">
                            <div className="flex items-center gap-2">
                                <input
                                    type="color"
                                    value={borderColor}
                                    onChange={(event) => onBorderColorChange(event.target.value)}
                                    className="w-10 h-10 rounded cursor-pointer border-2 border-slate-600"
                                    onClick={(event) => event.stopPropagation()}
                                />
                                <div className="flex-1">
                                    <div className="text-[9px] text-slate-400 mb-0.5">{t('cosmetic.color')}</div>
                                    <div className="text-[11px] font-mono text-white">{borderColor.toUpperCase()}</div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </button>
            {tooltip && (
                <div
                    className={`absolute z-50 ${tooltipPosition} top-0 ${tooltipWidth} bg-slate-900 border-2 border-yellow-400 rounded-lg shadow-2xl p-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 pointer-events-none`}
                >
                    {tooltip}
                </div>
            )}
        </div>
    );
};

export default CosmeticEffectCard;
