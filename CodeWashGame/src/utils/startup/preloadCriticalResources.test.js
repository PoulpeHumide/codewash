import { describe, expect, it, vi } from 'vitest';
import { preloadCriticalResources } from './preloadCriticalResources';
import { STARTUP_SOUND_ASSETS } from '../soundManagerFactory';
import { THEME_CONFIG } from '../../constants/gameData';

const createImage = ({ fail = false, cached = false } = {}) => {
    const image = { complete: cached, naturalWidth: cached ? 10 : 0, onload: null, onerror: null };
    Object.defineProperty(image, 'src', {
        set() {
            if (cached) return;
            const callback = fail ? this.onerror : this.onload;
            queueMicrotask(() => {
                callback?.();
                callback?.();
            });
        },
    });
    return image;
};

const createAudio = ({ fail = false, cached = false } = {}) => ({
    preload: '',
    readyState: cached ? 2 : 0,
    onloadeddata: null,
    onerror: null,
    load() {
        if (cached) return;
        const callback = fail ? this.onerror : this.onloadeddata;
        queueMicrotask(() => {
            callback?.();
            callback?.();
        });
    },
});

describe('preloadCriticalResources', () => {
    it('preloads the active theme images and essential UI sounds', async () => {
        const imageFactory = vi.fn(() => createImage());
        const audioFactory = vi.fn(() => createAudio());
        const result = await preloadCriticalResources({
            themeData: THEME_CONFIG.pokemon,
            imageFactory,
            audioFactory,
        });

        expect(result).toEqual({ loaded: 2 + STARTUP_SOUND_ASSETS.length, failed: 0 });
        expect(imageFactory).toHaveBeenCalledTimes(2);
        expect(audioFactory.mock.calls.map(([src]) => src)).toEqual(STARTUP_SOUND_ASSETS);
    });

    it('reports failed images and audio while allowing startup to continue', async () => {
        const onError = vi.fn();
        const result = await preloadCriticalResources({
            themeData: THEME_CONFIG.minecraft,
            imageFactory: () => createImage({ fail: true }),
            audioFactory: () => createAudio({ fail: true }),
            onError,
        });

        expect(result).toEqual({ loaded: 0, failed: 2 + STARTUP_SOUND_ASSETS.length });
        expect(onError).toHaveBeenCalledWith(expect.objectContaining({ errors: expect.any(Array) }));
    });

    it('accepts cached resources and a theme without a background image', async () => {
        const onError = vi.fn();
        const themeData = { style: { backgroundImage: 'none' }, assets: { logo: '' } };
        const result = await preloadCriticalResources({
            themeData,
            imageFactory: () => createImage({ cached: true }),
            audioFactory: () => createAudio({ cached: true }),
            onError,
        });

        expect(result).toEqual({ loaded: STARTUP_SOUND_ASSETS.length, failed: 0 });
        expect(onError).not.toHaveBeenCalled();
    });

    it('preloads only essential audio when no theme is supplied', async () => {
        const audioFactory = vi.fn(() => createAudio());
        const result = await preloadCriticalResources({ audioFactory });

        expect(result).toEqual({ loaded: STARTUP_SOUND_ASSETS.length, failed: 0 });
    });

    it('uses browser media defaults and logs errors from the default handlers', async () => {
        vi.stubGlobal(
            'Image',
            class {
                complete = true;
                naturalWidth = 10;
            },
        );
        vi.stubGlobal(
            'Audio',
            class {
                readyState = 0;
                onerror = null;
                onloadeddata = null;
                load() {
                    queueMicrotask(() => this.onerror?.());
                }
            },
        );
        const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});

        const result = await preloadCriticalResources({ themeData: THEME_CONFIG.minecraft });

        expect(result).toEqual({ loaded: 2, failed: STARTUP_SOUND_ASSETS.length });
        expect(warning).toHaveBeenCalledWith(
            '[Startup] Some resources could not be preloaded:',
            expect.objectContaining({ errors: expect.any(Array) }),
        );
        vi.unstubAllGlobals();
        warning.mockRestore();
    });
});
