import { STARTUP_SOUND_ASSETS } from '../soundManagerFactory';

const loadImage = (src, createImage) =>
    new Promise((resolve, reject) => {
        const image = createImage();
        let settled = false;
        const finish = (error) => {
            if (settled) return;
            settled = true;
            image.onload = null;
            image.onerror = null;
            if (error) reject(error);
            else resolve(src);
        };

        image.onload = () => finish();
        image.onerror = () => finish(new Error(`Unable to preload image: ${src}`));
        image.src = src;
        if (image.complete && image.naturalWidth > 0) finish();
    });

const loadAudio = (src, createAudio) =>
    new Promise((resolve, reject) => {
        const audio = createAudio(src);
        let settled = false;
        const finish = (error) => {
            if (settled) return;
            settled = true;
            audio.onloadeddata = null;
            audio.onerror = null;
            if (error) reject(error);
            else resolve(src);
        };

        audio.preload = 'auto';
        audio.onloadeddata = () => finish();
        audio.onerror = () => finish(new Error(`Unable to preload audio: ${src}`));
        audio.load();
        if (audio.readyState >= 2) finish();
    });

const getThemeImageSources = (themeData) => {
    const backgroundImage = themeData.style.backgroundImage.match(/url\((['"]?)(.*?)\1\)/)?.[2];
    return [backgroundImage, themeData.assets.logo].filter(Boolean);
};

export const preloadCriticalResources = async ({
    themeData,
    imageFactory = () => new Image(),
    audioFactory = (src) => new Audio(src),
    onError = (error) => console.warn('[Startup] Some resources could not be preloaded:', error),
} = {}) => {
    const imageSources = themeData ? getThemeImageSources(themeData) : [];
    const resources = [
        ...imageSources.map((src) => loadImage(src, imageFactory)),
        ...STARTUP_SOUND_ASSETS.map((src) => loadAudio(src, audioFactory)),
    ];
    const results = await Promise.allSettled(resources);
    const errors = results.filter((result) => result.status === 'rejected').map((result) => result.reason);

    if (errors.length > 0) {
        const error = new Error('Some startup resources failed to preload');
        error.errors = errors;
        onError(error);
    }

    return { loaded: results.length - errors.length, failed: errors.length };
};
