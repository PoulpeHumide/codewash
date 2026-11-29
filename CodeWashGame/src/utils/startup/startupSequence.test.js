import { afterEach, describe, expect, it, vi } from 'vitest';
import { runStartupSequence } from './startupSequence';

afterEach(() => {
    vi.useRealTimers();
});

const createScheduler = () => {
    vi.useFakeTimers();
    let time = 0;
    let intervalCallback;
    const timers = {
        setInterval: (callback, delay) => {
            intervalCallback = callback;
            return setInterval(() => {
                time += delay;
                callback();
            }, delay);
        },
        clearInterval,
    };
    return { clock: { now: () => time }, timers, runIntervalAfterStop: () => intervalCallback?.() };
};

describe('runStartupSequence', () => {
    it('counts down to zero after preload completes and the estimated duration elapses', async () => {
        const { clock, timers, runIntervalAfterStop } = createScheduler();
        const progress = [];
        const preload = vi.fn();
        const startup = runStartupSequence({
            preload,
            onProgress: (value) => progress.push(value),
            clock,
            timers,
            durationMs: 32,
            intervalMs: 16,
        });

        await Promise.resolve();
        await vi.advanceTimersByTimeAsync(32);
        await startup;

        expect(preload).toHaveBeenCalledOnce();
        expect(progress).toEqual([100, 50, 0]);
        expect(vi.getTimerCount()).toBe(0);
        runIntervalAfterStop();
    });

    it('holds at one percent until slow preload work completes', async () => {
        const { clock, timers } = createScheduler();
        const progress = [];
        let finishPreload;
        const startup = runStartupSequence({
            preload: () =>
                new Promise((resolve) => {
                    finishPreload = resolve;
                }),
            onProgress: (value) => progress.push(value),
            clock,
            timers,
            durationMs: 16,
            intervalMs: 16,
        });

        await vi.advanceTimersByTimeAsync(32);
        expect(progress.at(-1)).toBe(1);
        finishPreload();
        await Promise.resolve();
        await startup;

        expect(progress.at(-1)).toBe(0);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('clears its timer and propagates preload failures', async () => {
        const { clock, timers } = createScheduler();
        const preloadError = new Error('preload failed');
        const startup = runStartupSequence({
            preload: () => Promise.reject(preloadError),
            onProgress: vi.fn(),
            clock,
            timers,
        });

        await expect(startup).rejects.toBe(preloadError);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('cancels the timer when its injected abort signal is triggered', async () => {
        const { clock, timers, runIntervalAfterStop } = createScheduler();
        let abortListener;
        let finishPreload;
        const signal = {
            aborted: false,
            addEventListener: vi.fn((event, listener) => {
                if (event === 'abort') abortListener = listener;
            }),
            removeEventListener: vi.fn(),
        };
        const startup = runStartupSequence({
            preload: () =>
                new Promise((resolve) => {
                    finishPreload = resolve;
                }),
            onProgress: vi.fn(),
            clock,
            timers,
            signal,
        });

        await Promise.resolve();
        abortListener();
        await expect(startup).rejects.toMatchObject({ name: 'AbortError' });
        abortListener();
        runIntervalAfterStop();
        finishPreload();
        await Promise.resolve();
        expect(vi.getTimerCount()).toBe(0);
    });

    it('ignores a preload rejection after cancellation', async () => {
        const { clock, timers } = createScheduler();
        let abortListener;
        let failPreload;
        const signal = {
            aborted: false,
            addEventListener: (_, listener) => {
                abortListener = listener;
            },
            removeEventListener: vi.fn(),
        };
        const startup = runStartupSequence({
            preload: () =>
                new Promise((_, reject) => {
                    failPreload = reject;
                }),
            onProgress: vi.fn(),
            clock,
            timers,
            signal,
        });

        await Promise.resolve();
        abortListener();
        await expect(startup).rejects.toMatchObject({ name: 'AbortError' });
        failPreload(new Error('late preload failure'));
        await Promise.resolve();

        expect(vi.getTimerCount()).toBe(0);
    });

    it('handles an already-aborted signal and a zero-duration estimate', async () => {
        const { clock, timers } = createScheduler();
        const controller = new AbortController();
        controller.abort();
        await expect(
            runStartupSequence({
                preload: vi.fn(),
                onProgress: vi.fn(),
                clock,
                timers,
                signal: controller.signal,
            }),
        ).rejects.toMatchObject({ name: 'AbortError' });

        const progress = [];
        const startup = runStartupSequence({
            preload: vi.fn(),
            onProgress: (value) => progress.push(value),
            clock,
            timers,
            durationMs: 0,
            intervalMs: 0,
        });
        await Promise.resolve();
        await vi.advanceTimersByTimeAsync(1);
        await startup;

        expect(progress).toEqual([100, 0]);
        expect(vi.getTimerCount()).toBe(0);
    });
});
