import { describe, expect, it } from 'vitest';
import {
    answerTriviaQuestion,
    advanceTriviaGame,
    createTriviaGame,
    getCurrentTriviaQuestion,
    restartTriviaGame,
} from './triviaGame';

const questions = [
    { question: 'First?', correctAnswer: 'yes', answers: ['yes', 'no'] },
    { question: 'Second?', correctAnswer: 'right', answers: ['wrong', 'right'] },
];

describe('trivia game rules', () => {
    it('starts a new game with clean progress and exposes the current question', () => {
        const game = createTriviaGame(questions);

        expect(game).toMatchObject({
            questionIndex: 0,
            score: 0,
            streak: 0,
            bestStreak: 0,
            selectedAnswer: null,
            status: 'playing',
        });
        expect(getCurrentTriviaQuestion(game)).toBe(questions[0]);
        expect(getCurrentTriviaQuestion({ questions: [], questionIndex: 0 })).toBe(null);
        expect(() => createTriviaGame([])).toThrow(TypeError);
        expect(() => createTriviaGame(null)).toThrow(TypeError);
    });

    it('scores correct answers, tracks streaks, and ignores repeated or invalid selections', () => {
        const game = createTriviaGame(questions);
        const answered = answerTriviaQuestion(game, 'yes');

        expect(answered).toMatchObject({ score: 1, streak: 1, bestStreak: 1, selectedAnswer: 'yes' });
        expect(answerTriviaQuestion(answered, 'no')).toBe(answered);
        expect(answerTriviaQuestion(game, 'not-an-option')).toBe(game);
    });

    it('resets the active streak on a wrong answer and advances to completion', () => {
        const firstAnswer = answerTriviaQuestion(createTriviaGame(questions), 'no');
        expect(firstAnswer).toMatchObject({ score: 0, streak: 0, bestStreak: 0, selectedAnswer: 'no' });
        expect(advanceTriviaGame(firstAnswer)).toMatchObject({ questionIndex: 1, selectedAnswer: null });

        const secondAnswer = answerTriviaQuestion(
            advanceTriviaGame(answerTriviaQuestion(createTriviaGame(questions), 'yes')),
            'right',
        );
        const completed = advanceTriviaGame(secondAnswer);

        expect(completed).toMatchObject({
            status: 'completed',
            questionIndex: 1,
            score: 2,
            streak: 2,
            bestStreak: 2,
        });
        expect(advanceTriviaGame(completed)).toBe(completed);
        expect(answerTriviaQuestion(completed, 'wrong')).toBe(completed);
        expect(getCurrentTriviaQuestion(completed)).toBe(questions[1]);
    });

    it('requires an answer before advancing and restarts without sharing progress state', () => {
        const game = createTriviaGame(questions);
        expect(advanceTriviaGame(game)).toBe(game);
        expect(restartTriviaGame(null)).toBe(null);
        expect(restartTriviaGame({ questions: [] })).toEqual({ questions: [] });

        const restarted = restartTriviaGame(answerTriviaQuestion(game, 'yes'));

        expect(restarted).not.toBe(game);
        expect(restarted.questions).toBe(questions);
        expect(restarted).toMatchObject({ questionIndex: 0, score: 0, streak: 0, status: 'playing' });
    });
});
