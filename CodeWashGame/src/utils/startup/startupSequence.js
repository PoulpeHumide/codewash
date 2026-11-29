import { systemClock, systemTimers } from '../systemEffects';

export const STARTUP_ESTIMATE_MS = 80;

export const runStartupSequence = ({
    preload,
    onProgress,
    clock = systemClock,
    timers = systemTimers,
    durationMs = STARTUP_ESTIMATE_MS,
    intervalMs = 16,
    signal,
}) =>
    new Promise((resolve, reject) => {
        const startedAt = clock.now();
        const duration = Math.max(1, durationMs);
        let preloadComplete = false;
        let settled = false;
        let intervalId;

        const stopTimer = () => {
            if (intervalId !== undefined) timers.clearInterval(intervalId);
            signal?.removeEventListener('abort', handleAbort);
        };

        const handleAbort = () => {
            if (settled) return;
            settled = true;
            stopTimer();
            const error = new Error('Startup sequence was cancelled');
            error.name = 'AbortError';
            reject(error);
        };

        if (signal?.aborted) {
            handleAbort();
            return;
        }

        onProgress(100);
        intervalId = timers.setInterval(
            () => {
                if (settled) return;
                const elapsed = Math.max(0, clock.now() - startedAt);
                const remaining = Math.max(1, Math.ceil(100 - (elapsed / duration) * 100));
                onProgress(preloadComplete && elapsed >= duration ? 0 : remaining);

                if (preloadComplete && elapsed >= duration) {
                    settled = true;
                    stopTimer();
                    resolve();
                }
            },
            Math.max(1, intervalMs),
        );
        signal?.addEventListener('abort', handleAbort, { once: true });

        Promise.resolve()
            .then(preload)
            .then(() => {
                if (settled) return;
                preloadComplete = true;
                const elapsed = Math.max(0, clock.now() - startedAt);
                if (elapsed >= duration) {
                    onProgress(0);
                    settled = true;
                    stopTimer();
                    resolve();
                }
            })
            .catch((error) => {
                if (settled) return;
                settled = true;
                stopTimer();
                reject(error);
            });
    });
