import React, { useState } from 'react';
import { Sparkles, Flame, Snowflake, Zap, Skull, Star, Activity, Atom, Droplet, Grid3x3, Gem } from 'lucide-react';
import SafeImage from '../ui/SafeImage';
import CosmeticEffectCard from './CosmeticEffectCard';
import { THEMES_LIST } from '../../constants/gameData';
import { ACHIEVEMENTS } from '../../constants/achievements';
import { TRIVIA_COLLECTIBLES } from '../../constants/gameRegistry';
import { useTranslation } from '../../i18n/useTranslation.js';

const BORDER_EFFECTS = [
    { id: 'solid', name: 'Default', badge: null, description: 'Eternal golden radiance', icon: Star },
    { id: 'solid-picker', name: 'Default', badge: 'Wood', description: 'Customizable eternal glow', icon: Star },
    { id: 'gradient', name: 'Copper', badge: 'Stone', description: 'Mesmerizing arcane rotation', icon: Atom },
    { id: 'sparkle', name: 'Cloudy', badge: 'Gold', description: 'Celestial stardust shimmer', icon: Sparkles },
    { id: 'electric', name: 'Lightning Rod', badge: 'Iron', description: 'Thunderous plasma surge', icon: Zap },
    { id: 'lifestream', name: 'Lifestream', badge: 'Emerald', description: 'Flowing ethereal energy', icon: Activity },
    { id: 'frost', name: 'Frost', badge: 'Diamond', description: 'Glacial crystal majesty', icon: Snowflake },
    { id: 'fire', name: 'Lava', badge: 'Netherite', description: 'Infernal blazing fury', icon: Flame },
    { id: 'shadow', name: 'Nether Portal', badge: 'Obsidian', description: 'Abyssal void whispers', icon: Skull },
    { id: 'rainbow', name: 'Legendary!', badge: 'Star', description: 'Prismatic legendary aura', icon: Gem },
];

// Achievement-unlocked border effects
const ACHIEVEMENT_EFFECTS = [
    { id: 'livewire', name: 'Live Wire', achievement: 'speed_demon', description: 'Volatile electric arcs', icon: Zap },
    {
        id: 'void',
        name: 'Cosmic Void',
        achievement: 'world_ender',
        description: 'Infinite starlit expanse',
        icon: Atom,
    },
    { id: 'toxic', name: 'Toxin', achievement: 'monster_manual', description: 'Caustic acid drip', icon: Droplet },
    {
        id: 'holo',
        name: 'Hologram',
        achievement: 'perfectionist',
        description: 'Digital reality glitch',
        icon: Grid3x3,
    },
    { id: 'crystal', name: 'Crystalline', achievement: 'full_set', description: 'Prismatic shard array', icon: Gem },
];

const getTooltipPosition = (index) => (index % 3 === 2 ? 'right-full mr-2' : 'left-full ml-2');
const isSolidEffect = (effect) => effect.id === 'solid' || effect.id === 'solid-picker';
const getBorderPreviewClassName = (effect) =>
    `w-24 h-24 rounded border-4 flex items-center justify-center ${
        !isSolidEffect(effect) ? `border-effect-${effect.id}` : ''
    }`;
const getBorderPreviewStyle = (effect, borderColor) => {
    if (effect.id === 'solid') return { borderColor: '#FFD700', boxShadow: '0 0 20px #FFD700' };
    if (effect.id === 'solid-picker') return { borderColor, boxShadow: `0 0 20px ${borderColor}` };
    if (effect.id === 'gradient' || effect.id === 'sparkle') return { '--border-color': borderColor };
    return {};
};

const getBadgeTooltip = (effect, unlocked, t) => {
    if (unlocked || !effect.badge) return null;
    const IconComponent = effect.icon;
    const badge = t(`badge.${effect.badge.toLowerCase()}`);
    return (
        <>
            <div className="flex items-start gap-2 mb-2">
                <div className="p-1.5 rounded bg-slate-700">
                    <IconComponent size={20} className="text-slate-400" />
                </div>
                <div className="flex-1">
                    <h4 className="text-sm font-bold text-slate-300">{t('cosmetic.badgeRequired', { badge })}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{t('cosmetic.badgeUnlock', { badge })}</p>
                </div>
            </div>
            <div className="text-xs px-2 py-1 rounded bg-red-900/30 text-red-400">{t('cosmetic.locked')}</div>
        </>
    );
};

const CosmeticsDrawer = ({
    isOpen,
    activeTheme,
    setActiveTheme,
    selectedBorder,
    setSelectedBorder,
    borderColor,
    setBorderColor,
    unlockedBorders,
    unlockedAchievements = [], // New prop for unlocked achievements
    unlockedCollectibles = [],
}) => {
    const [showColorPicker, setShowColorPicker] = useState(false);
    const { t } = useTranslation();

    const isBorderUnlocked = (badge) => {
        // Default (locked on yellow) is always unlocked
        if (badge === null) return true;
        // Check if the badge is unlocked
        return unlockedBorders.includes(badge);
    };

    const isAchievementEffectUnlocked = (achievementId) => {
        return unlockedAchievements.includes(achievementId);
    };

    return (
        <div
            className={`fixed h-full w-[85%] md:w-[60%] bg-[#0f172a]/95 backdrop-blur-xl z-50 border-r-4 border-slate-700 shadow-2xl transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${isOpen ? 'translate-x-0 animate-panel-enter-left' : '-translate-x-full'}`}
            style={{ top: 0, left: 0 }}
        >
            <div className="p-6 h-full flex flex-col justify-start gap-6 overflow-y-auto scrollbar-hide text-slate-200 font-sans">
                <div className="flex justify-between items-center border-b-2 border-slate-700 pb-4 shrink-0">
                    <h2
                        className="text-4xl text-yellow-400 font-bold uppercase tracking-widest drop-shadow-md"
                        style={{ fontFamily: '"VT323", monospace' }}
                    >
                        {t('cosmetic.title')}
                    </h2>
                </div>

                {/* Theme Selection */}
                <div>
                    <h3 className="text-xl text-blue-300 mb-5 font-bold flex items-center gap-3 uppercase tracking-wider">
                        <Sparkles size={20} /> {t('cosmetic.themeSelect')}
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                        {THEMES_LIST.map((theme) => (
                            <button
                                key={theme.id}
                                onClick={() => setActiveTheme(theme.id)}
                                disabled={activeTheme === theme.id}
                                className={`h-24 rounded-lg border-2 overflow-hidden relative transition-[transform,opacity] duration-200 ease-out shadow-lg group ${
                                    activeTheme === theme.id
                                        ? 'border-yellow-400 ring-2 ring-yellow-400/20 opacity-100 cursor-default'
                                        : 'border-slate-600 hover:scale-105 hover:border-white opacity-60 hover:opacity-100'
                                }`}
                            >
                                <SafeImage
                                    src={theme.img}
                                    alt={t(`theme.${theme.id}`)}
                                    className={`w-full h-full object-cover ${activeTheme === theme.id ? 'grayscale-0' : 'grayscale'}`}
                                />
                                <div
                                    className={`absolute inset-0 bg-black/60 flex items-center justify-center transition-opacity ${
                                        activeTheme === theme.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                                    }`}
                                >
                                    <span
                                        className={`text-lg font-bold uppercase tracking-widest ${
                                            activeTheme === theme.id ? 'text-yellow-400' : 'text-white'
                                        }`}
                                    >
                                        {t(`theme.${theme.id}`)}
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Border Effect Selection - Optimized Grid Layout */}
                <div>
                    <h3 className="text-xl text-blue-300 mb-4 font-bold flex items-center gap-3 uppercase tracking-wider">
                        <Sparkles size={20} /> {t('cosmetic.borderEffects')}
                    </h3>
                    <div className="grid grid-cols-3 gap-3">
                        {/* All border effects (badge-unlocked and achievement-unlocked) */}
                        {BORDER_EFFECTS.map((effect, index) => {
                            const unlocked = isBorderUnlocked(effect.badge);
                            const isSelected = selectedBorder === effect.id;
                            const showPicker = effect.id === 'solid-picker' && isSelected && showColorPicker;

                            return (
                                <CosmeticEffectCard
                                    key={effect.id}
                                    effect={effect}
                                    unlocked={unlocked}
                                    isSelected={isSelected}
                                    tooltipPosition={getTooltipPosition(index)}
                                    previewClassName={getBorderPreviewClassName(effect)}
                                    previewStyle={getBorderPreviewStyle(effect, borderColor)}
                                    showPicker={showPicker}
                                    borderColor={borderColor}
                                    onBorderColorChange={setBorderColor}
                                    onSelect={() => {
                                        if (!unlocked) return;
                                        if (effect.id === 'solid-picker' && isSelected) {
                                            setShowColorPicker(!showColorPicker);
                                        } else {
                                            setSelectedBorder(effect.id);
                                            setShowColorPicker(false);
                                        }
                                    }}
                                    tooltip={getBadgeTooltip(effect, unlocked, t)}
                                    tooltipWidth="w-48"
                                />
                            );
                        })}

                        {/* Achievement-unlocked effects */}
                        {ACHIEVEMENT_EFFECTS.map((effect, index) => {
                            const unlocked = isAchievementEffectUnlocked(effect.achievement);
                            const isSelected = selectedBorder === effect.id;
                            const IconComponent = effect.icon;
                            const achievement = ACHIEVEMENTS[effect.achievement];
                            const totalIndex = BORDER_EFFECTS.length + index;

                            return (
                                <CosmeticEffectCard
                                    key={effect.id}
                                    effect={effect}
                                    unlocked={unlocked}
                                    isSelected={isSelected}
                                    tooltipPosition={getTooltipPosition(totalIndex)}
                                    previewClassName={`w-24 h-24 rounded border-4 flex items-center justify-center border-effect-${effect.id}`}
                                    onSelect={() => {
                                        if (!unlocked) return;
                                        setSelectedBorder(effect.id);
                                        setShowColorPicker(false);
                                    }}
                                    tooltip={
                                        <>
                                            <div className="flex items-start gap-2 mb-2">
                                                {achievement && (
                                                    <>
                                                        <div
                                                            className={`p-1.5 rounded ${unlocked ? 'bg-yellow-400/20' : 'bg-slate-700'}`}
                                                        >
                                                            <IconComponent
                                                                size={20}
                                                                className={
                                                                    unlocked ? 'text-yellow-400' : 'text-slate-400'
                                                                }
                                                            />
                                                        </div>
                                                        <div className="flex-1">
                                                            <h4
                                                                className={`text-sm font-bold ${unlocked ? 'text-yellow-400' : 'text-slate-300'}`}
                                                            >
                                                                {t(`achievement.${achievement.id}.name`)}
                                                            </h4>
                                                            <p className="text-xs text-slate-400 mt-0.5">
                                                                {t(`achievement.${achievement.id}.description`)}
                                                            </p>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                            <div
                                                className={`text-xs px-2 py-1 rounded ${unlocked ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}
                                            >
                                                {unlocked ? t('cosmetic.unlocked') : t('cosmetic.locked')}
                                            </div>
                                        </>
                                    }
                                />
                            );
                        })}
                    </div>
                </div>

                <div>
                    <h3 className="text-xl text-blue-300 mb-4 font-bold flex items-center gap-3 uppercase tracking-wider">
                        <Sparkles size={20} /> {t('cosmetic.gameRewards')}
                    </h3>
                    <div className="grid grid-cols-3 gap-3">
                        {TRIVIA_COLLECTIBLES.map((effect, index) => {
                            const unlocked = unlockedCollectibles.includes(effect.id);
                            const isSelected = selectedBorder === effect.effect;
                            return (
                                <CosmeticEffectCard
                                    key={effect.id}
                                    effect={effect}
                                    unlocked={unlocked}
                                    isSelected={isSelected}
                                    tooltipPosition={getTooltipPosition(
                                        BORDER_EFFECTS.length + ACHIEVEMENT_EFFECTS.length + index,
                                    )}
                                    previewClassName={`w-24 h-24 rounded border-4 flex items-center justify-center border-effect-${effect.effect}`}
                                    onSelect={() => {
                                        if (!unlocked) return;
                                        setSelectedBorder(effect.effect);
                                        setShowColorPicker(false);
                                    }}
                                    tooltip={
                                        <div className="text-xs text-slate-400">
                                            {unlocked ? t('cosmetic.rewardUnlocked') : t('cosmetic.rewardTrivia')}
                                        </div>
                                    }
                                />
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CosmeticsDrawer;
