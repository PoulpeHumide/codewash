import { describe, expect, it } from 'vitest';
import {
    GAME_REGISTRY,
    LEVEL_COLLECTIBLES,
    TRIVIA_COLLECTIBLES,
    createGameDefinition,
    getGameDefinition,
    getUnlockedGameCollectibles,
    getUnlockedDifficulty,
    isGameCollectibleUnlocked,
} from './gameRegistry';

describe('game registry', () => {
    it('declares every tracked game with a shared progression and UI contract', () => {
        expect(GAME_REGISTRY.map(({ id }) => id)).toEqual([
            'reading',
            'math',
            'writing',
            'cleaning',
            'memory',
            'patterns',
            'trivia',
        ]);
        GAME_REGISTRY.forEach((game) => {
            expect(game).toEqual(
                expect.objectContaining({
                    id: game.skill.id,
                    skill: expect.objectContaining({ name: expect.any(String) }),
                    progression: expect.objectContaining({
                        difficultyCap: 7,
                        difficultyLevels: 20,
                    }),
                    achievements: expect.any(Array),
                    collectibles: expect.any(Array),
                    ui: expect.objectContaining({ cardComponent: 'SkillCard' }),
                }),
            );
        });
        expect(getGameDefinition('missing')).toBeNull();
    });

    it('maps level milestones to the existing badge rewards and unlocks Trivia rewards', () => {
        const trivia = getGameDefinition('trivia');
        expect(LEVEL_COLLECTIBLES.map(({ id }) => id)).toEqual([
            'Wood',
            'Stone',
            'Gold',
            'Iron',
            'Emerald',
            'Diamond',
            'Netherite',
            'Obsidian',
            'Star',
        ]);
        expect(trivia.collectibles).toEqual(expect.arrayContaining(TRIVIA_COLLECTIBLES));
        expect(getUnlockedGameCollectibles({ trivia: { level: 19, earnedBadges: [] } }, [])).toEqual([]);
        expect(getUnlockedGameCollectibles({ trivia: { level: 20, earnedBadges: [1] } }, ['trivia_perfect'])).toEqual([
            'Wood',
            'trivia-crown',
            'trivia-perfect',
        ]);
    });

    it('uses the game progression contract to unlock difficulty tiers', () => {
        expect(getUnlockedDifficulty('trivia', 1)).toBe(1);
        expect(getUnlockedDifficulty('trivia', 20)).toBe(2);
        expect(getUnlockedDifficulty('reading', 200)).toBe(7);
        expect(getUnlockedDifficulty('missing', 200)).toBe(1);
        expect(getUnlockedDifficulty('trivia', Number.NaN)).toBe(1);
        expect(getGameDefinition('trivia').progression.questionDifficulty(2)).toBe('easy');
        expect(getGameDefinition('trivia').progression.questionDifficulty(3)).toBe('medium');
        expect(getGameDefinition('trivia').progression.questionDifficulty(7)).toBe('hard');
        expect(isGameCollectibleUnlocked({ unlock: { type: 'unsupported' } }, {}, [])).toBe(false);
    });

    it('loads the registered Trivia game component lazily', async () => {
        const module = await getGameDefinition('trivia').ui.load();
        expect(module.default).toBeTypeOf('function');
    });

    it('applies optional progression, achievement, collectible, and UI declarations', () => {
        const achievement = { id: 'future-first-win' };
        const collectible = { id: 'future-trophy', unlock: { type: 'achievement', achievementId: achievement.id } };
        const game = createGameDefinition({
            id: 'future-game',
            name: 'Future Game',
            achievements: [achievement],
            collectibles: [collectible],
            progression: { difficultyCap: 4, mode: 'custom' },
            ui: { gameComponent: 'FutureGame' },
        });

        expect(game).toMatchObject({
            id: 'future-game',
            skill: { id: 'future-game', name: 'Future Game' },
            progression: { difficultyCap: 4, difficultyLevels: 20, mode: 'custom' },
            achievements: [achievement],
            ui: { cardComponent: 'SkillCard', gameComponent: 'FutureGame', presentation: 'carousel' },
        });
        expect(game.collectibles).toEqual([...LEVEL_COLLECTIBLES, collectible]);
    });
});
