import { describe, expect, it } from 'vitest';
import { calculateXPReward, calculateXPToLevel } from '../../utils/gameUtils';
import { applyTriviaGameResult } from './triviaProgression';

const skillAt = (overrides = {}) => ({
    level: 1,
    xp: 0,
    difficulty: 1,
    earnedBadges: [],
    mobHealth: 60,
    mobMaxHealth: 60,
    ...overrides,
});

describe('Trivia skill progression', () => {
    it('awards proportional XP and one level for a perfect starting game', () => {
        const result = applyTriviaGameResult(skillAt(), { score: 10, totalQuestions: 10 });

        expect(result).toMatchObject({
            earnedXp: calculateXPReward(1, 1),
            levelsGained: 1,
            badgesEarned: [],
            skill: { level: 2, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60 },
        });
    });

    it('keeps partial-game XP without granting a level prematurely', () => {
        const result = applyTriviaGameResult(skillAt(), { score: 5, totalQuestions: 10 });

        expect(result.earnedXp).toBe(50);
        expect(result.levelsGained).toBe(0);
        expect(result.skill).toMatchObject({ level: 1, xp: 50, difficulty: 1 });
    });

    it('uses the current difficulty and preserves XP across a rank milestone', () => {
        const skill = skillAt({
            level: 20,
            xp: calculateXPToLevel(1, 20) - 1,
        });
        const result = applyTriviaGameResult(skill, { score: 10, totalQuestions: 10 });

        expect(result).toMatchObject({
            levelsGained: 1,
            badgesEarned: [1],
            skill: { level: 21, xp: expect.any(Number), difficulty: 2, earnedBadges: [1] },
        });
        expect(result.skill.mobHealth).toBe(result.skill.mobMaxHealth);
    });

    it('does not duplicate already earned rank badges', () => {
        const result = applyTriviaGameResult(
            skillAt({ level: 20, xp: calculateXPToLevel(1, 20) - 1, earnedBadges: [1] }),
            { score: 10, totalQuestions: 10 },
        );

        expect(result.badgesEarned).toEqual([]);
        expect(result.skill.earnedBadges).toEqual([1]);
    });

    it('treats a malformed optional badge list as empty and retains fractional XP', () => {
        const result = applyTriviaGameResult(skillAt({ xp: 2.5, earnedBadges: 'invalid' }), {
            score: 0,
            totalQuestions: 10,
        });

        expect(result).toMatchObject({
            earnedXp: 0,
            levelsGained: 0,
            skill: { level: 1, xp: 2.5, earnedBadges: [] },
        });
    });

    it.each([
        [null, /game result/i],
        [{ score: -1, totalQuestions: 10 }, /score/i],
        [{ score: 11, totalQuestions: 10 }, /score/i],
        [{ score: 1, totalQuestions: 0 }, /question count/i],
        [{ score: 1.5, totalQuestions: 10 }, /score/i],
    ])('rejects invalid game result %j', (gameResult, message) => {
        expect(() => applyTriviaGameResult(skillAt(), gameResult)).toThrow(message);
    });

    it.each([
        [skillAt({ level: 0 }), /skill level/i],
        [skillAt({ difficulty: 8 }), /difficulty/i],
        [skillAt({ xp: -1 }), /experience/i],
        [null, /skill state/i],
    ])('rejects invalid skill state %j', (skill, message) => {
        expect(() => applyTriviaGameResult(skill, { score: 1, totalQuestions: 1 })).toThrow(message);
    });
});
