import { describe, expect, it, vi } from 'vitest';
import { decodeHtmlEntities, fetchTriviaQuestions, getOfflineMessageKey } from './triviaApi';

const createQuestion = (overrides = {}) => ({
    category: 'Science &amp; Nature',
    difficulty: 'easy',
    question: 'What is 2 &amp; 2? &quot;Answer&quot;',
    correct_answer: '4',
    incorrect_answers: ['3', '5', '6'],
    ...overrides,
});

const createResponse = (payload, options = {}) => ({
    ok: true,
    status: 200,
    json: vi.fn().mockResolvedValue(payload),
    ...options,
});

describe('trivia API client', () => {
    it('maps offline notices to localized dictionary keys with a safe generic fallback', () => {
        expect(getOfflineMessageKey('Open Trivia DB rate limit reached.')).toBe('trivia.offline.rateLimit');
        expect(getOfflineMessageKey('Open Trivia DB has no matching questions.')).toBe('trivia.offline.noQuestions');
        expect(getOfflineMessageKey('Could not reach Open Trivia DB.')).toBe('trivia.offline.network');
        expect(getOfflineMessageKey('Open Trivia DB is temporarily unavailable.')).toBe('trivia.offline.temporary');
        expect(getOfflineMessageKey('Open Trivia DB returned an invalid response.')).toBe(
            'trivia.offline.invalidResponse',
        );
        expect(getOfflineMessageKey('Open Trivia DB returned invalid questions.')).toBe(
            'trivia.offline.invalidQuestions',
        );
        expect(getOfflineMessageKey('Open Trivia DB returned invalid data.')).toBe('trivia.offline.invalidData');
        expect(getOfflineMessageKey('Open Trivia DB returned HTTP 503.')).toBe('trivia.offline.http');
        expect(getOfflineMessageKey('Open Trivia DB is unavailable.')).toBe('trivia.offline.unavailable');
        expect(getOfflineMessageKey('Unexpected offline state.')).toBe('trivia.offline.generic');
    });

    it('decodes named and numeric HTML entities without changing unknown entities', () => {
        expect(decodeHtmlEntities('&quot;A&amp;B&#039; &#x1F600; &unknown;')).toBe('"A&B\' 😀 &unknown;');
        expect(decodeHtmlEntities('&#0; &#x110000; &#xD800;')).toBe('&#0; &#x110000; &#xD800;');
        expect(decodeHtmlEntities('&Uuml; &uuml; &ntilde; &euro; &trade;')).toBe('Ü ü ñ € ™');
        expect(decodeHtmlEntities('')).toBe('');
        expect(decodeHtmlEntities(null)).toBe(null);
    });

    it('requests, validates, decodes, and deterministically shuffles online questions', async () => {
        const fetchImpl = vi.fn().mockResolvedValue(createResponse({ response_code: 0, results: [createQuestion()] }));
        const random = vi.fn(() => 0);

        const result = await fetchTriviaQuestions({ amount: 1, fetchImpl, random });

        expect(fetchImpl).toHaveBeenCalledOnce();
        expect(fetchImpl.mock.calls[0][0]).toContain('amount=1');
        expect(fetchImpl.mock.calls[0][0]).toContain('type=multiple');
        expect(result).toMatchObject({ source: 'online', message: null });
        expect(result.questions[0]).toMatchObject({
            category: 'Science & Nature',
            question: 'What is 2 & 2? "Answer"',
            correctAnswer: '4',
        });
        expect(result.questions[0].answers).toHaveLength(4);
        expect(result.questions[0].answers).toEqual(['3', '5', '6', '4']);
        expect(random).toHaveBeenCalledTimes(3);
    });

    it('requests the selected question difficulty when provided', async () => {
        const fetchImpl = vi.fn().mockResolvedValue(createResponse({ response_code: 0, results: [createQuestion()] }));

        await fetchTriviaQuestions({ amount: 1, difficulty: 'hard', fetchImpl, random: () => 0 });

        expect(fetchImpl.mock.calls[0][0]).toContain('difficulty=hard');
        await expect(
            fetchTriviaQuestions({ amount: 1, difficulty: 'impossible', fetchImpl, random: () => 0 }),
        ).rejects.toThrow(/difficulty/i);
    });

    it('uses the offline set and explains a rate-limited response', async () => {
        const fetchImpl = vi.fn().mockResolvedValue(createResponse({ response_code: 5, results: [] }));

        const result = await fetchTriviaQuestions({ amount: 1, fetchImpl, random: () => 0 });

        expect(result.source).toBe('offline');
        expect(result.message).toMatch(/rate limit/i);
        expect(result.messageKey).toBe('trivia.offline.rateLimit');
        expect(result.questions).toHaveLength(1);
        expect(result.questions[0].answers).toHaveLength(4);
    });

    it('keeps offline question labels aligned with the selected difficulty', async () => {
        const result = await fetchTriviaQuestions({
            amount: 1,
            difficulty: 'hard',
            fetchImpl: null,
            random: () => 0,
        });

        expect(result.questions[0].difficulty).toBe('hard');
    });

    it('supports injected offline questions and rejects an invalid fallback set explicitly', async () => {
        const fallbackQuestions = [createQuestion({ category: 'Local' })];
        const result = await fetchTriviaQuestions({
            amount: 1,
            fetchImpl: null,
            random: () => 0,
            fallbackQuestions,
        });

        expect(result.questions[0].category).toBe('Local');
        await expect(
            fetchTriviaQuestions({ amount: 1, fetchImpl: null, random: () => 0, fallbackQuestions: [] }),
        ).rejects.toThrow(/offline trivia question set is invalid/i);
    });

    it.each([
        ['network failure', vi.fn().mockRejectedValue(new Error('offline')), /could not reach/i],
        ['non-Error network failure', vi.fn().mockRejectedValue('offline'), /temporarily unavailable/i],
        ['HTTP failure', vi.fn().mockResolvedValue(createResponse({}, { ok: false, status: 503 })), /HTTP 503/i],
        [
            'invalid JSON',
            vi.fn().mockResolvedValue({ ok: true, json: vi.fn().mockRejectedValue(new Error('bad json')) }),
            /invalid/i,
        ],
        ['invalid payload', vi.fn().mockResolvedValue(createResponse({ response_code: 0, results: [] })), /invalid/i],
        [
            'unknown API response code',
            vi.fn().mockResolvedValue(createResponse({ response_code: 2, results: [] })),
            /unavailable/i,
        ],
        ['missing response code', vi.fn().mockResolvedValue(createResponse({ results: [] })), /invalid response/i],
        ['empty response object', vi.fn().mockResolvedValue(undefined), /HTTP unknown/i],
        [
            'no matching questions',
            vi.fn().mockResolvedValue(createResponse({ response_code: 1, results: [] })),
            /no matching/i,
        ],
    ])('falls back with an explicit message for %s', async (_label, fetchImpl, message) => {
        const result = await fetchTriviaQuestions({ amount: 1, fetchImpl, random: () => 0 });

        expect(result.source).toBe('offline');
        expect(result.message).toMatch(message);
        if (result.messageKey === 'trivia.offline.http') {
            expect(result.messageParams.status).toBe(result.message.match(/HTTP ([\w-]+)/)?.[1]);
        }
        expect(result.questions).toHaveLength(1);
    });

    it('falls back when fetch is unavailable and rejects invalid requests or random values', async () => {
        const unavailable = await fetchTriviaQuestions({ amount: 1, fetchImpl: null, random: () => 0 });
        expect(unavailable.source).toBe('offline');
        await expect(fetchTriviaQuestions({ amount: 0, fetchImpl: vi.fn(), random: () => 0 })).rejects.toThrow(
            RangeError,
        );
        await expect(fetchTriviaQuestions({ amount: 1.5, fetchImpl: vi.fn(), random: () => 0 })).rejects.toThrow(
            RangeError,
        );
        await expect(fetchTriviaQuestions({ amount: 51, fetchImpl: vi.fn(), random: () => 0 })).rejects.toThrow(
            RangeError,
        );

        const fetchImpl = vi.fn().mockResolvedValue(createResponse({ response_code: 0, results: [createQuestion()] }));
        await expect(fetchTriviaQuestions({ amount: 1, fetchImpl, random: () => 1 })).rejects.toThrow(RangeError);
        await expect(fetchTriviaQuestions({ amount: 1, fetchImpl, random: () => -0.1 })).rejects.toThrow(RangeError);
        await expect(fetchTriviaQuestions({ amount: 1, fetchImpl, random: () => Number.NaN })).rejects.toThrow(
            RangeError,
        );
        await expect(
            fetchTriviaQuestions({
                amount: 1,
                fetchImpl,
                random: null,
            }),
        ).rejects.toThrow(TypeError);
    });

    it.each([
        ['not an object', null],
        ['missing distractors', createQuestion({ incorrect_answers: undefined })],
        ['wrong number of distractors', createQuestion({ incorrect_answers: [] })],
        ['empty distractor', createQuestion({ incorrect_answers: ['3', '', '6'] })],
        ['non-string category', createQuestion({ category: null })],
    ])('falls back when a question has %s', async (_label, question) => {
        const fetchImpl = vi.fn().mockResolvedValue(createResponse({ response_code: 0, results: [question] }));
        const result = await fetchTriviaQuestions({ amount: 1, fetchImpl, random: () => 0 });

        expect(result.source).toBe('offline');
        expect(result.questions).toHaveLength(1);
    });
});
