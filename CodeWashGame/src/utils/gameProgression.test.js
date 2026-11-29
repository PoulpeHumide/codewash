import { describe, expect, it } from 'vitest';
import { applyRankMilestones } from './gameProgression';

const progression = {
    awardsBadges: true,
    difficultyCap: 7,
    difficultyLevels: 20,
    badgeCount: 8,
};

describe('shared rank progression', () => {
    it('awards each crossed rank and raises difficulty up to its cap', () => {
        expect(
            applyRankMilestones({
                oldLevel: 20,
                newLevel: 60,
                difficulty: 1,
                badges: [],
                progression,
            }),
        ).toEqual({
            difficulty: 3,
            badges: [1, 2],
            earned: [
                { level: 20, tier: 1 },
                { level: 40, tier: 2 },
            ],
        });
    });

    it('leaves progression unchanged when rank rewards are disabled or no level is crossed', () => {
        const input = { oldLevel: 20, newLevel: 20, difficulty: 2, badges: [1], progression };
        expect(applyRankMilestones(input)).toEqual({ difficulty: 2, badges: [1], earned: [] });
        expect(
            applyRankMilestones({ ...input, newLevel: 41, progression: { ...progression, awardsBadges: false } }),
        ).toEqual({ difficulty: 2, badges: [1], earned: [] });
    });

    it('preserves duplicate badge behavior while capping difficulty and ignoring invalid tiers', () => {
        expect(
            applyRankMilestones({
                oldLevel: 20,
                newLevel: 21,
                difficulty: 7,
                badges: [1],
                progression,
            }),
        ).toEqual({ difficulty: 7, badges: [1], earned: [] });
        expect(
            applyRankMilestones({
                oldLevel: 180,
                newLevel: 201,
                difficulty: 7,
                badges: [],
                progression,
            }),
        ).toEqual({ difficulty: 7, badges: [], earned: [] });
    });

    it('skips non-positive levels and earns a milestone when crossing level twenty', () => {
        expect(
            applyRankMilestones({
                oldLevel: -1,
                newLevel: 21,
                difficulty: 1,
                badges: [],
                progression,
            }),
        ).toEqual({ difficulty: 2, badges: [1], earned: [{ level: 20, tier: 1 }] });
    });
});
