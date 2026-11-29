import React, { useMemo } from 'react';
import { Lock } from 'lucide-react';
import SafeImage from '../ui/SafeImage';
import AchievementCard from './AchievementCard';
import { BADGE_TIERS, BASE_ASSETS, SKILL_DATA } from '../../constants/gameData';
import { ACHIEVEMENTS } from '../../constants/achievements';
import { isAchievementUnlocked } from '../../utils/achievementUtils';
import { calculateXPToLevel } from '../../utils/gameUtils';
import LanguageSelector from '../../i18n/LanguageSelector.jsx';
import { useTranslation } from '../../i18n/useTranslation.js';

const MenuDrawer = ({ isOpen, skills, stats }) => {
    const { t } = useTranslation();
    const totalLevels = useMemo(() => Object.values(skills).reduce((acc, skill) => acc + skill.level, 0), [skills]);
    const totalBadges = useMemo(
        () =>
            Object.values(skills).reduce((acc, skill) => {
                const tierCount = BADGE_TIERS.filter((tier) => skill.level >= tier.level).length;
                const legendaryCount = skill.level >= 180 ? Math.floor((skill.level - 160) / 20) : 0;
                return acc + tierCount + legendaryCount;
            }, 0),
        [skills],
    );
    const unlockedAchievements = useMemo(
        () => Object.keys(ACHIEVEMENTS).filter((id) => isAchievementUnlocked(id, stats, skills)).length,
        [stats, skills],
    );
    const totalAchievements = Object.keys(ACHIEVEMENTS).length;

    return (
        <div
            className={`fixed h-full w-[75%] md:w-[60%] bg-[#1a1a1a]/95 backdrop-blur-md z-50 border-l-4 border-stone-600 shadow-2xl transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${isOpen ? 'translate-x-0 animate-panel-enter-right' : 'translate-x-full'}`}
            style={{ top: 0, right: 0 }}
        >
            <div className="p-6 h-full flex flex-col">
                {/* Header */}
                <div className="shrink-0 border-b-4 border-stone-600 pb-4 mb-4">
                    <h2 className="text-5xl text-yellow-400 font-bold uppercase tracking-widest mb-2 drop-shadow-md">
                        {t('menu.title')}
                    </h2>
                    <div className="flex gap-6 text-stone-400 text-2xl">
                        <p>
                            {t('menu.totalLevel')} <span className="text-white font-bold">{totalLevels}</span>
                        </p>
                        <p>
                            {t('menu.badges')} <span className="text-yellow-400 font-bold">{totalBadges}</span>
                        </p>
                        <p>
                            {t('menu.achievements')}{' '}
                            <span className="text-green-400 font-bold">
                                {unlockedAchievements}/{totalAchievements}
                            </span>
                        </p>
                    </div>
                </div>

                {/* Content Area - Single scrollable view */}
                <div className="flex-1 overflow-y-auto pr-2 scrollbar-hide">
                    <div className="mb-5">
                        <LanguageSelector />
                    </div>
                    {/* Skill Badges Section */}
                    <div className="grid grid-cols-2 gap-4">
                        {Object.keys(skills).map((key) => {
                            const userSkill = skills[key];
                            const skillDifficulty = userSkill.difficulty || 1;
                            const xpToLevel = calculateXPToLevel(skillDifficulty, userSkill.level);
                            const xpPercent = Math.min(100, (userSkill.xp / xpToLevel) * 100);
                            const skillConfig = SKILL_DATA.find((s) => s.id === key);
                            const legendaryCount =
                                userSkill.level >= 180 ? Math.floor((userSkill.level - 160) / 20) : 0;

                            return (
                                <div key={key} className="bg-black/40 p-4 rounded-xl border-2 border-stone-700">
                                    {/* Compact Skill Header */}
                                    <div className="flex items-center gap-3 mb-3">
                                        {skillConfig && (
                                            <SafeImage
                                                src={skillConfig.img}
                                                alt={t(`skill.${key}.name`)}
                                                className="w-12 h-12 object-contain shrink-0"
                                            />
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-center mb-1">
                                                <h3 className="text-2xl font-bold text-white tracking-wide truncate">
                                                    {t(`skill.${key}.name`)}
                                                </h3>
                                                <span className="text-stone-400 text-xl font-bold ml-2 shrink-0">
                                                    {t('menu.skillLevel', { level: userSkill.level })}
                                                </span>
                                            </div>
                                            <div className="w-full h-3 bg-stone-900 rounded-full border border-stone-600 relative overflow-hidden">
                                                <div
                                                    className="absolute inset-y-0 left-0 h-full w-full origin-left bg-gradient-to-r from-green-600 to-green-400 transition-transform duration-[250ms] ease-out"
                                                    style={{ transform: `scaleX(${xpPercent / 100})` }}
                                                ></div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Compact Badge Row */}
                                    <div className="flex flex-wrap gap-2 items-center">
                                        {BADGE_TIERS.map((tier) => {
                                            const isUnlocked = userSkill.level >= tier.level;
                                            return (
                                                <div
                                                    key={tier.level}
                                                    className="group relative"
                                                    title={t('menu.badgeTooltip', {
                                                        badge: t(`cosmetics.badge.${tier.title.toLowerCase()}`),
                                                        level: tier.level,
                                                    })}
                                                >
                                                    <div
                                                        className={`w-11 h-11 border-2 rounded-lg flex items-center justify-center transition-transform duration-200 ease-out ${
                                                            isUnlocked
                                                                ? 'border-yellow-500 bg-stone-800 shadow-md hover:scale-110'
                                                                : 'border-stone-600 bg-stone-900/50 opacity-50 grayscale'
                                                        }`}
                                                    >
                                                        {isUnlocked ? (
                                                            <SafeImage
                                                                src={BASE_ASSETS.badges[tier.title]}
                                                                className="w-8 h-8 object-contain"
                                                            />
                                                        ) : (
                                                            <Lock size={16} className="text-stone-500" />
                                                        )}
                                                    </div>
                                                    {/* Tooltip */}
                                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-black/90 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                                                        {t('menu.badgeTooltip', {
                                                            badge: t(`cosmetics.badge.${tier.title.toLowerCase()}`),
                                                            level: tier.level,
                                                        })}
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        {/* LEGENDARY Badge(s) */}
                                        {legendaryCount > 0 && (
                                            <div className="group relative" title={t('menu.legendary')}>
                                                <div className="w-11 h-11 border-2 rounded-lg flex items-center justify-center border-yellow-500 bg-gradient-to-br from-yellow-900 to-stone-800 shadow-lg relative hover:scale-110 transition-transform duration-200 ease-out">
                                                    <SafeImage
                                                        src={BASE_ASSETS.badges.Legendary}
                                                        className="w-8 h-8 object-contain"
                                                    />
                                                    {legendaryCount >= 2 && (
                                                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 border border-yellow-400 rounded-full flex items-center justify-center">
                                                            <span className="text-white font-bold text-xs">
                                                                {legendaryCount}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-black/90 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                                                    {t('menu.legendaryTooltip')}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Special Achievements Section */}
                    <div className="mt-8">
                        <h3 className="text-3xl text-yellow-400 font-bold uppercase tracking-widest mb-4 border-b-2 border-stone-600 pb-2">
                            {t('menu.specialAchievements')}
                        </h3>
                        <div className="grid grid-cols-6 gap-3">
                            {Object.values(ACHIEVEMENTS).map((achievement, index) => (
                                <AchievementCard
                                    key={achievement.id}
                                    achievement={achievement}
                                    stats={stats}
                                    skills={skills}
                                    index={index}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default React.memo(MenuDrawer);
