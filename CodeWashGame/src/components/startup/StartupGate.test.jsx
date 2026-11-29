// @vitest-environment jsdom
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import StartupGate from './StartupGate';

const startupDependencies = vi.hoisted(() => ({
    browserStorage: {},
    loadCurrentProfile: vi.fn(() => 2),
    loadTheme: vi.fn(() => 'pokemon'),
    preloadCriticalResources: vi.fn(() => Promise.resolve({ loaded: 0, failed: 0 })),
    themes: {
        minecraft: { id: 'minecraft' },
        pokemon: { id: 'pokemon' },
    },
}));

vi.mock('../../constants/gameData', () => ({ THEME_CONFIG: startupDependencies.themes }));
vi.mock('../../utils/profileStorage', () => ({ loadTheme: startupDependencies.loadTheme }));
vi.mock('../../utils/storage/storageAdapter', () => ({ browserStorage: startupDependencies.browserStorage }));
vi.mock('../../utils/storage/profileRepository', () => ({
    loadCurrentProfile: startupDependencies.loadCurrentProfile,
}));
vi.mock('../../utils/startup/preloadCriticalResources', () => ({
    preloadCriticalResources: startupDependencies.preloadCriticalResources,
}));

afterEach(cleanup);

describe('StartupGate', () => {
    it('shows remaining time while startup is pending and renders the game when ready', async () => {
        let reportProgress;
        let finishStartup;
        const runSequence = vi.fn(({ onProgress }) => {
            reportProgress = onProgress;
            return new Promise((resolve) => {
                finishStartup = resolve;
            });
        });
        const preload = vi.fn();

        render(
            <StartupGate preload={preload} runSequence={runSequence}>
                <h1>Game ready</h1>
            </StartupGate>,
        );

        expect(screen.getByText('100% time remaining')).not.toBeNull();
        act(() => reportProgress(64));
        expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('36');
        await act(async () => finishStartup());
        expect(await screen.findByText('Game ready')).not.toBeNull();
        expect(runSequence).toHaveBeenCalledWith(
            expect.objectContaining({ preload, signal: expect.any(AbortSignal), onProgress: expect.any(Function) }),
        );
        expect(screen.queryByRole('progressbar')).toBeNull();
    });

    it.each([
        ['pokemon', startupDependencies.themes.pokemon],
        ['unknown-theme', startupDependencies.themes.minecraft],
    ])('preloads assets for the saved theme %s', async (themeId, expectedTheme) => {
        startupDependencies.loadTheme.mockReturnValue(themeId);
        const runSequence = vi.fn(({ preload }) => preload());

        render(
            <StartupGate runSequence={runSequence}>
                <h1>Game ready</h1>
            </StartupGate>,
        );

        expect(await screen.findByText('Game ready')).not.toBeNull();
        expect(startupDependencies.loadCurrentProfile).toHaveBeenCalledWith(startupDependencies.browserStorage);
        expect(startupDependencies.loadTheme).toHaveBeenCalledWith(2, startupDependencies.browserStorage);
        expect(startupDependencies.preloadCriticalResources).toHaveBeenCalledWith({ themeData: expectedTheme });
        vi.clearAllMocks();
    });

    it('reports startup failures and allows an explicit continue action', async () => {
        const startupError = new Error('preload failed');
        const runSequence = vi.fn(() => Promise.reject(startupError));
        const errorLogger = vi.spyOn(console, 'error').mockImplementation(() => {});

        render(
            <StartupGate runSequence={runSequence}>
                <h1>Game ready</h1>
            </StartupGate>,
        );

        expect(await screen.findByRole('alert')).not.toBeNull();
        expect(errorLogger).toHaveBeenCalledWith('[Startup] Unable to complete startup:', startupError);
        fireEvent.click(screen.getByRole('button', { name: 'Continue anyway' }));
        expect(screen.getByText('Game ready')).not.toBeNull();
        errorLogger.mockRestore();
    });

    it('does not present cancellation as an error', async () => {
        const cancellation = Object.assign(new Error('cancelled'), { name: 'AbortError' });
        const runSequence = vi.fn(() => Promise.reject(cancellation));
        const errorLogger = vi.spyOn(console, 'error').mockImplementation(() => {});

        render(
            <StartupGate runSequence={runSequence}>
                <h1>Game ready</h1>
            </StartupGate>,
        );

        await act(async () => Promise.resolve());
        expect(screen.queryByRole('alert')).toBeNull();
        expect(errorLogger).not.toHaveBeenCalled();
        errorLogger.mockRestore();
    });

    it('ignores progress and completion after the gate unmounts', async () => {
        let reportProgress;
        let finishStartup;
        const runSequence = vi.fn(({ onProgress }) => {
            reportProgress = onProgress;
            return new Promise((resolve) => {
                finishStartup = resolve;
            });
        });
        const { unmount } = render(
            <StartupGate runSequence={runSequence}>
                <h1>Game ready</h1>
            </StartupGate>,
        );

        unmount();
        reportProgress(50);
        await act(async () => finishStartup());
    });
});
