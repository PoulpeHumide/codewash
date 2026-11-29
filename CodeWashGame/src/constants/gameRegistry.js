import { Brain, CheckCircle, Crown, Sparkles, Trophy, Zap } from 'lucide-react';
import { BASE_ASSETS } from './assetData.js';
import { SKILL_DATA as CORE_SKILLS } from './skillData.js';
import { BADGE_TIERS } from './themeData.js';

const LEVEL_COLLECTIBLES = [
    ...BADGE_TIERS.map(({ title }, index) => ({
        id: title,
        name: `${title} Badge`,
        unlock: { type: 'badge-tier', tier: index + 1 },
    })),
    {
        id: 'Star',
        name: 'Star Badge',
        unlock: { type: 'skill-level', level: 180 },
    },
];

const createCombatProgression = (awardsBadges = true) => ({
    mode: 'combat',
    difficultyCap: 7,
    difficultyLevels: 20,
    badgeCount: 8,
    awardsBadges,
});

const triviaQuestionDifficulty = (difficulty) => {
    if (difficulty <= 2) return 'easy';
    if (difficulty <= 4) return 'medium';
    return 'hard';
};

const TRIVIA_ACHIEVEMENTS = [
    {
        id: 'trivia_first_game',
        name: 'Curious Mind',
        description: 'Complete your first Trivia game',
        icon: Brain,
        category: 'skill',
        isTiered: false,
        checkUnlock: (stats) => (stats.triviaGamesCompleted || 0) >= 1,
    },
    {
        id: 'trivia_streak',
        name: 'Quick Thinker',
        description: 'Get five Trivia answers right in a row',
        icon: Zap,
        category: 'skill',
        isTiered: false,
        checkUnlock: (stats) => (stats.triviaBestStreak || 0) >= 5,
    },
    {
        id: 'trivia_mastery',
        name: 'Trivia Master',
        description: 'Reach Trivia mastery levels',
        icon: Trophy,
        category: 'progression',
        isTiered: true,
        tiers: [
            { level: 5, tierName: 'Bronze Trivia Scholar' },
            { level: 10, tierName: 'Silver Trivia Scholar' },
            { level: 20, tierName: 'Gold Trivia Scholar' },
        ],
        getProgress: (_stats, skills) => skills.trivia?.level || 0,
    },
    {
        id: 'trivia_perfect',
        name: 'Perfect Recall',
        description: 'Answer every question correctly in a Trivia game',
        icon: CheckCircle,
        category: 'completion',
        isTiered: false,
        checkUnlock: (stats) => (stats.triviaPerfectGames || 0) >= 1,
        collectibleId: 'trivia-perfect',
    },
];

const TRIVIA_COLLECTIBLES = [
    {
        id: 'trivia-crown',
        name: 'Quiz Crown',
        description: 'Reach Trivia level 20',
        icon: Crown,
        effect: 'trivia-crown',
        unlock: { type: 'skill-level', skillId: 'trivia', level: 20 },
    },
    {
        id: 'trivia-perfect',
        name: 'Perfect Recall',
        description: 'Complete a perfect Trivia game',
        icon: Sparkles,
        effect: 'trivia-perfect',
        unlock: { type: 'achievement', achievementId: 'trivia_perfect' },
    },
];

export const createGameDefinition = (game) => {
    const { progression = {}, achievements = [], collectibles = [], ui = {}, ...skill } = game;

    return {
        id: skill.id,
        skill,
        progression: {
            ...createCombatProgression(skill.id !== 'cleaning'),
            ...progression,
        },
        achievements,
        collectibles: [...LEVEL_COLLECTIBLES, ...collectibles],
        ui: {
            cardComponent: 'SkillCard',
            gameComponent: 'BattleGame',
            presentation: 'carousel',
            ...ui,
        },
    };
};

const triviaSkill = {
    id: 'trivia',
    name: 'Trivia',
    class: 'Trivia',
    fantasyName: 'Knowledge Arena',
    actionName: 'Play Trivia!',
    taskDescription: 'Answer questions, earn experience, and unlock new ranks!',
    img: BASE_ASSETS.items.BOOK,
    colorStyle: { background: 'linear-gradient(to bottom, #ca8a04, #9a3412)' },
    accent: 'text-yellow-300',
    boss: 'Knowledge Tome',
    hasChallenge: true,
    challengeType: 'trivia',
    mobOffset: 24,
    displayMob: { name: 'Knowledge Tome', img: BASE_ASSETS.items.BOOK },
};

const triviaGame = createGameDefinition({
    ...triviaSkill,
    progression: {
        mode: 'trivia',
        questionDifficulty: triviaQuestionDifficulty,
    },
    achievements: TRIVIA_ACHIEVEMENTS,
    collectibles: TRIVIA_COLLECTIBLES,
    ui: {
        gameComponent: 'TriviaGame',
        presentation: 'dialog',
        load: () => import('../components/skills/minigames/TriviaGame.jsx'),
    },
});

export const GAME_REGISTRY = [...CORE_SKILLS.map(createGameDefinition), triviaGame];
export const GAME_COLLECTIBLES = GAME_REGISTRY.flatMap(({ collectibles }) => collectibles);
export { LEVEL_COLLECTIBLES, TRIVIA_COLLECTIBLES };

export const getGameDefinition = (gameId) => GAME_REGISTRY.find(({ id }) => id === gameId) || null;

export const getUnlockedDifficulty = (gameId, level) => {
    const game = getGameDefinition(gameId);
    if (!game || !Number.isFinite(level)) return 1;
    return Math.min(
        game.progression.difficultyCap,
        Math.floor(Math.max(0, level) / game.progression.difficultyLevels) + 1,
    );
};

export const isGameCollectibleUnlocked = (collectible, skill, unlockedAchievements = []) => {
    const { type, tier, level, achievementId } = collectible.unlock;
    if (type === 'badge-tier') return Array.isArray(skill?.earnedBadges) && skill.earnedBadges.includes(tier);
    if (type === 'skill-level') return (skill?.level || 0) >= level;
    if (type === 'achievement') return unlockedAchievements.includes(achievementId);
    return false;
};

export const getUnlockedGameCollectibles = (skills, unlockedAchievements = []) => {
    const unlocked = new Set();
    GAME_REGISTRY.forEach((game) => {
        const skill = skills?.[game.id];
        game.collectibles.forEach((collectible) => {
            if (isGameCollectibleUnlocked(collectible, skill, unlockedAchievements)) unlocked.add(collectible.id);
        });
    });
    return Array.from(unlocked);
};
