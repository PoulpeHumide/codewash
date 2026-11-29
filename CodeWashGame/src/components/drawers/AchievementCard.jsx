import React from 'react';
import { getCurrentTier, getNextTier, getTierProgress, isAchievementUnlocked } from '../../utils/achievementUtils';
import { TIER_COLORS, TIER_NAMES } from '../../constants/achievements';
import { useTranslation } from '../../i18n/useTranslation.js';

const getAchievementState = (achievement, stats, skills, t) => {
    const unlocked = isAchievementUnlocked(achievement.id, stats, skills);
    let currentTierIndex = -1;
    let nextTier = null;
    let progress = 0;
    let tierProgress = 0;
    let displayName = t(`achievement.${achievement.id}.name`);

    if (achievement.isTiered) {
        currentTierIndex = getCurrentTier(achievement.id, stats, skills);
        nextTier = getNextTier(achievement.id, stats, skills);
        progress = achievement.getProgress(stats, skills);
        tierProgress = getTierProgress(achievement.id, stats, skills);
        displayName =
            currentTierIndex >= 0
                ? t(`achievement.tier.${achievement.id}.${currentTierIndex}`)
                : t(`achievement.${achievement.id}.name`);
    }

    const tierColor = unlocked && currentTierIndex >= 0 ? TIER_COLORS[currentTierIndex + 1] : null;
    return { unlocked, currentTierIndex, nextTier, progress, tierProgress, displayName, tierColor };
};

const getTooltipPosition = (index) => (index % 6 >= 4 ? 'right-full mr-2' : 'left-full ml-2');
const getTooltipIconClass = (unlocked, tierColor) => {
    if (!unlocked) return 'text-slate-400';
    if (tierColor) return tierColor.text;
    return 'text-yellow-400';
};
const getTooltipIconBackground = (unlocked, tierColor) => {
    if (!unlocked) return 'bg-slate-700';
    if (tierColor) return 'bg-opacity-20';
    return 'bg-yellow-400/20';
};
const getTooltipTitleClass = (unlocked, tierColor) => {
    if (!unlocked) return 'text-slate-400';
    if (tierColor) return tierColor.text;
    return 'text-yellow-400';
};

const AchievementTile = ({ Icon, unlocked, tierColor }) => (
    <div
        className={`w-16 h-16 rounded-lg border-2 flex items-center justify-center transition-all duration-300 cursor-pointer ${
            unlocked
                ? tierColor
                    ? 'hover:scale-110'
                    : 'border-yellow-500 bg-yellow-900/20 hover:scale-110'
                : 'border-stone-600 bg-stone-900/50 opacity-60 hover:opacity-80'
        }`}
        style={unlocked && tierColor ? { borderColor: tierColor.border, backgroundColor: tierColor.bg } : {}}
    >
        {React.createElement(Icon, {
            size: 32,
            className: unlocked ? (tierColor ? tierColor.text : 'text-yellow-400') : 'text-stone-500',
        })}
    </div>
);

const TierProgress = ({ progress, nextTier, tierProgress, tierColor, currentTierIndex, unlocked, t }) => (
    <div className="mb-2">
        <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>{t('achievement.progress', { progress })}</span>
            {nextTier && <span>{t('achievement.next', { level: nextTier.level })}</span>}
        </div>
        {nextTier && (
            <>
                <div className="w-full h-2 bg-stone-900 rounded-full border border-stone-600 overflow-hidden">
                    <div
                        className="h-full origin-left transition-transform duration-300 ease-out"
                        style={{
                            transform: `scaleX(${tierProgress / 100})`,
                            backgroundColor: tierColor ? tierColor.border : '#FFD700',
                        }}
                    ></div>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                    {t('achievement.nextTier', {
                        tier: t(`achievement.legendaryTier.${TIER_NAMES[currentTierIndex + 1].toLowerCase()}`),
                    })}
                </p>
            </>
        )}
        {!nextTier && unlocked && <p className="text-xs text-green-400 font-bold">{t('achievement.maxTier')}</p>}
    </div>
);

const AchievementTooltip = ({ achievement, Icon, state }) => {
    const { t } = useTranslation();
    const { unlocked, displayName, tierColor, progress, nextTier, tierProgress, currentTierIndex } = state;
    return (
        <div
            className={`absolute z-50 ${getTooltipPosition(state.index)} top-0 w-64 bg-slate-900 border-2 border-yellow-400 rounded-lg shadow-2xl p-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pointer-events-none`}
        >
            <div className="flex items-start gap-2 mb-2">
                <div
                    className={`p-1.5 rounded ${getTooltipIconBackground(unlocked, tierColor)}`}
                    style={unlocked && tierColor ? { backgroundColor: tierColor.bg } : {}}
                >
                    {React.createElement(Icon, {
                        size: 20,
                        className: getTooltipIconClass(unlocked, tierColor),
                    })}
                </div>
                <div className="flex-1">
                    <h4 className={`text-sm font-bold ${getTooltipTitleClass(unlocked, tierColor)}`}>{displayName}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{t(`achievement.${achievement.id}.description`)}</p>
                </div>
            </div>
            {achievement.isTiered && (
                <TierProgress
                    progress={progress}
                    nextTier={nextTier}
                    tierProgress={tierProgress}
                    tierColor={tierColor}
                    currentTierIndex={currentTierIndex}
                    unlocked={unlocked}
                    t={t}
                />
            )}
            <div
                className={`text-xs px-2 py-1 rounded ${unlocked ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}
            >
                {unlocked ? t('achievement.unlocked') : t('achievement.locked')}
            </div>
        </div>
    );
};

const AchievementCard = ({ achievement, stats, skills, index }) => {
    const { t } = useTranslation();
    const Icon = achievement.icon;
    const state = { ...getAchievementState(achievement, stats, skills, t), index };
    return (
        <div className="relative group">
            <AchievementTile Icon={Icon} unlocked={state.unlocked} tierColor={state.tierColor} />
            <AchievementTooltip achievement={achievement} Icon={Icon} state={state} />
        </div>
    );
};

export default AchievementCard;
