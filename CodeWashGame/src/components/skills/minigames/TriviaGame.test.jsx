// @vitest-environment jsdom
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SKILL_DATA } from '../../../constants/gameData';
import { getDefaultStats, isAchievementUnlocked } from '../../../utils/achievementUtils';
import { getProfileStats, getStorageKey, loadSkills } from '../../../utils/profileStorage';
import TriviaGame from './TriviaGame';

vi.mock('../../../utils/soundManager', () => ({ playClick: vi.fn() }));

const questions = [
    {
        category: 'Science',
        difficulty: 'easy',
        question: 'Which planet is known as the Red Planet?',
        correctAnswer: 'Mars',
        answers: ['Mars', 'Venus', 'Jupiter', 'Mercury'],
    },
    {
        category: 'Geography',
        difficulty: 'easy',
        question: 'Which ocean is the largest?',
        correctAnswer: 'Pacific',
        answers: ['Atlantic', 'Pacific', 'Indian', 'Arctic'],
    },
];

const toApiQuestions = (items) =>
    items.map(({ category, difficulty, question, correctAnswer, answers }) => ({
        category,
        difficulty,
        question,
        correct_answer: correctAnswer,
        incorrect_answers: answers.filter((answer) => answer !== correctAnswer),
    }));

const createApiResponse = (items = questions) => ({
    ok: true,
    json: vi.fn().mockResolvedValue({
        response_code: 0,
        results: toApiQuestions(items),
    }),
});

const createFetch = (items = questions) => vi.fn().mockResolvedValue(createApiResponse(items));

afterEach(() => {
    cleanup();
    localStorage.clear();
});

describe('TriviaGame', () => {
    it('plays and replays online trivia without changing tracked progression', async () => {
        const skills = Object.fromEntries(SKILL_DATA.map(({ id }) => [id, { level: 1, xp: 0 }]));
        const originalProfile = {
            skills,
            stats: getDefaultStats(),
            theme: 'minecraft',
        };
        localStorage.setItem(getStorageKey(1), JSON.stringify(originalProfile));
        const savedProfile = localStorage.getItem(getStorageKey(1));
        let resolveFetch;
        const fetchImpl = vi.fn(
            () =>
                new Promise((resolve) => {
                    resolveFetch = resolve;
                }),
        );
        render(<TriviaGame fetchImpl={fetchImpl} random={() => 0.999} onClose={vi.fn()} />);

        expect(screen.getByRole('status').textContent).toMatch(/loading trivia/i);
        fireEvent.keyDown(document, { key: '1' });
        resolveFetch(createApiResponse());

        expect(await screen.findByText(questions[0].question)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Answer Mars (1)' }));
        fireEvent.keyDown(document, { key: '2' });
        expect(screen.getByText('Correct!')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Next question' }));
        expect(await screen.findByText(questions[1].question)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Answer Atlantic (2)' }));
        expect(screen.getByText('Not quite.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Finish game' }));

        expect(await screen.findByRole('heading', { name: 'Trivia complete!' })).toBeTruthy();
        expect(screen.getByText('You scored 1 out of 2.')).toBeTruthy();
        fireEvent.keyDown(document, { key: '1' });
        const loadedSkills = loadSkills(1);
        expect(localStorage.getItem(getStorageKey(1))).toBe(savedProfile);
        expect(Object.keys(loadedSkills)).toEqual(SKILL_DATA.map(({ id }) => id));
        expect(getProfileStats(1, loadedSkills).totalLevel).toBe(SKILL_DATA.length);
        expect(isAchievementUnlocked('level_up', getDefaultStats(), loadedSkills)).toBe(false);
        fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
        expect(await screen.findByText(questions[0].question)).toBeTruthy();
        expect(fetchImpl).toHaveBeenCalledOnce();
    });

    it('reports a completed run once with its score and best streak', async () => {
        const onGameComplete = vi.fn();
        const oneQuestion = [questions[0]];
        render(
            <TriviaGame
                fetchImpl={createFetch(oneQuestion)}
                random={() => 0}
                onClose={vi.fn()}
                onGameComplete={onGameComplete}
            />,
        );

        expect(await screen.findByText(oneQuestion[0].question)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: /answer mars/i }));
        fireEvent.click(screen.getByRole('button', { name: 'Finish game' }));

        expect(await screen.findByRole('heading', { name: 'Trivia complete!' })).toBeTruthy();
        expect(onGameComplete).toHaveBeenCalledOnce();
        expect(onGameComplete).toHaveBeenCalledWith({
            score: 1,
            totalQuestions: 1,
            bestStreak: 1,
            difficulty: 'easy',
        });

        fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
        fireEvent.click(screen.getByRole('button', { name: /answer mars/i }));
        fireEvent.click(screen.getByRole('button', { name: 'Finish game' }));
        await waitFor(() => expect(onGameComplete).toHaveBeenCalledTimes(2));
    });

    it('supports number and enter keys, shows offline fallback, and closes with Escape', async () => {
        const fetchImpl = vi.fn().mockRejectedValue(new Error('network down'));
        const onClose = vi.fn();
        render(<TriviaGame fetchImpl={fetchImpl} random={() => 0.999} onClose={onClose} />);

        expect(await screen.findByText(/offline questions/i)).toBeTruthy();
        expect(screen.getByRole('dialog', { name: 'Trivia' })).toBeTruthy();
        fireEvent.keyDown(document, { key: '5' });
        fireEvent.keyDown(document, { key: 'Enter' });
        expect(screen.getByText(/question 1 of/i)).toBeTruthy();
        fireEvent.keyDown(document, { key: '1' });
        expect(screen.getByRole('button', { name: /answer/i, pressed: true })).toBeTruthy();
        fireEvent.keyDown(document, { key: 'Enter' });
        await waitFor(() => expect(screen.getByText(/question 2 of/i)).toBeTruthy());
        fireEvent.keyDown(document, { key: 'Escape' });

        expect(onClose).toHaveBeenCalledOnce();
    });

    it('reports an unrecoverable load error and offers a retry', async () => {
        const fetchImpl = createFetch();
        const { rerender } = render(<TriviaGame fetchImpl={fetchImpl} random={null} onClose={vi.fn()} />);

        expect((await screen.findByRole('alert')).textContent).toMatch(/random/i);
        fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
        expect(fetchImpl).not.toHaveBeenCalled();
        rerender(<TriviaGame fetchImpl={fetchImpl} random={() => 0.999} onClose={vi.fn()} />);
        expect(await screen.findByText(questions[0].question)).toBeTruthy();
        expect(fetchImpl).toHaveBeenCalledOnce();
    });

    it('shows a clear error for a non-Error dependency failure', async () => {
        const failure = 'random source failure';
        const random = () => {
            throw failure;
        };
        render(<TriviaGame fetchImpl={createFetch()} random={random} onClose={vi.fn()} />);

        expect((await screen.findByRole('alert')).textContent).toMatch(/could not load trivia questions/i);
    });

    it('ignores a successful load after the dialog is unmounted', async () => {
        let resolveFetch;
        const fetchImpl = vi.fn(
            () =>
                new Promise((resolve) => {
                    resolveFetch = resolve;
                }),
        );
        const { unmount } = render(<TriviaGame fetchImpl={fetchImpl} random={() => 0.999} onClose={vi.fn()} />);
        expect(fetchImpl).toHaveBeenCalledOnce();

        unmount();
        await act(async () => {
            resolveFetch(createApiResponse());
            await Promise.resolve();
        });
    });

    it('ignores a rejected load after the dialog is unmounted', async () => {
        const failure = 'random source failure';
        const random = () => {
            throw failure;
        };
        const { unmount } = render(<TriviaGame fetchImpl={createFetch()} random={random} onClose={vi.fn()} />);

        unmount();
        await act(async () => {
            await Promise.resolve();
            await Promise.resolve();
        });
    });
});
