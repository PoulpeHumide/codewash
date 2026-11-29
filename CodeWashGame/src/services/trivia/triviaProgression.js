import { getGameDefinition } from '../../constants/gameRegistry';
import { calculateMobHealth, calculateXPReward, calculateXPToLevel } from '../../utils/gameUtils';
import { applyRankMilestones } from '../../utils/gameProgression';

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const validateGameResult = (gameResult) => {
    if (!isRecord(gameResult)) throw new TypeError('Trivia game result must be an object.');
    const { score, totalQuestions } = gameResult;
    if (!Number.isInteger(totalQuestions) || totalQuestions < 1) {
        throw new RangeError('Trivia question count must be a positive integer.');
    }
    if (!Number.isInteger(score) || score < 0 || score > totalQuestions) {
        throw new RangeError('Trivia score must be an integer within the question count.');
    }
};

const validateSkill = (skill, progression) => {
    if (!isRecord(skill)) throw new TypeError('Trivia skill state must be an object.');
    if (!Number.isInteger(skill.level) || skill.level < 1) throw new RangeError('Trivia skill level must be positive.');
    if (!Number.isInteger(skill.difficulty) || skill.difficulty < 1 || skill.difficulty > progression.difficultyCap) {
        throw new RangeError('Trivia difficulty is outside the registered progression range.');
    }
};

export const applyTriviaGameResult = (skill, gameResult) => {
    const game = getGameDefinition('trivia');
    validateGameResult(gameResult);
    validateSkill(skill, game.progression);
    if (skill.xp !== undefined && (!Number.isFinite(skill.xp) || skill.xp < 0)) {
        throw new RangeError('Trivia experience must be a non-negative number.');
    }

    const earnedXp = Math.floor(
        calculateXPReward(skill.difficulty, skill.level) * (gameResult.score / gameResult.totalQuestions),
    );
    const xpToLevel = calculateXPToLevel(skill.difficulty, skill.level);
    const totalXp = (skill.xp || 0) + earnedXp;
    const levelsGained = Math.floor(totalXp / xpToLevel);
    const previousLevel = skill.level;
    const rankProgress = applyRankMilestones({
        oldLevel: previousLevel,
        newLevel: previousLevel + levelsGained,
        difficulty: skill.difficulty,
        badges: Array.isArray(skill.earnedBadges) ? skill.earnedBadges : [],
        progression: game.progression,
    });
    const progress = {
        level: skill.level + levelsGained,
        xp: totalXp % xpToLevel,
        difficulty: rankProgress.difficulty,
        earnedBadges: rankProgress.badges,
        badgesEarned: rankProgress.earned.map(({ tier }) => tier),
        milestonesEarned: rankProgress.earned,
    };

    const mobMaxHealth = levelsGained > 0 ? calculateMobHealth(progress.difficulty) : skill.mobMaxHealth;

    return {
        earnedXp,
        levelsGained,
        badgesEarned: progress.badgesEarned,
        milestonesEarned: progress.milestonesEarned,
        skill: {
            ...skill,
            level: progress.level,
            xp: progress.xp,
            difficulty: progress.difficulty,
            earnedBadges: progress.earnedBadges,
            mobHealth: levelsGained > 0 ? mobMaxHealth : skill.mobHealth,
            mobMaxHealth,
        },
    };
};
