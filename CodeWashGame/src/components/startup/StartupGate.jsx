import { useEffect, useState } from 'react';
import { THEME_CONFIG } from '../../constants/gameData';
import { loadTheme } from '../../utils/profileStorage';
import { browserStorage } from '../../utils/storage/storageAdapter';
import { loadCurrentProfile } from '../../utils/storage/profileRepository';
import { preloadCriticalResources } from '../../utils/startup/preloadCriticalResources';
import { runStartupSequence } from '../../utils/startup/startupSequence';
import { useTranslation } from '../../i18n/useTranslation.js';

const preloadStartupAssets = () => {
    const currentProfile = loadCurrentProfile(browserStorage);
    const themeId = loadTheme(currentProfile, browserStorage);
    const themeData = THEME_CONFIG[themeId] || THEME_CONFIG.minecraft;
    return preloadCriticalResources({ themeData });
};

const StartupScreen = ({ remaining }) => {
    const { t } = useTranslation();
    return (
        <div className="startup-screen" role="status" aria-live="polite">
            <div className="startup-panel">
                <p className="startup-title">{t('startup.title')}</p>
                <div
                    className="startup-progress"
                    role="progressbar"
                    aria-label={t('startup.progressLabel')}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={100 - remaining}
                >
                    <div
                        className="startup-progress-fill"
                        style={{ transform: `scaleX(${(100 - remaining) / 100})` }}
                    />
                </div>
                <p className="startup-remaining">{t('startup.remaining', { count: remaining })}</p>
            </div>
        </div>
    );
};

export default function StartupGate({ children, preload = preloadStartupAssets, runSequence = runStartupSequence }) {
    const { t } = useTranslation();
    const [remaining, setRemaining] = useState(100);
    const [ready, setReady] = useState(false);
    const [startupError, setStartupError] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        let mounted = true;
        runSequence({
            preload,
            signal: controller.signal,
            onProgress: (progress) => {
                if (mounted) setRemaining(progress);
            },
        })
            .then(() => {
                if (mounted) setReady(true);
            })
            .catch((error) => {
                if (mounted && error.name !== 'AbortError') {
                    console.error('[Startup] Unable to complete startup:', error);
                    setStartupError(error);
                }
            });

        return () => {
            mounted = false;
            controller.abort();
        };
    }, [preload, runSequence]);

    if (ready) return children;

    if (startupError) {
        return (
            <div className="startup-screen" role="alert">
                <div className="startup-panel">
                    <p className="startup-title">{t('startup.errorTitle')}</p>
                    <p className="startup-remaining">{t('startup.errorDetails')}</p>
                    <button className="startup-continue" onClick={() => setReady(true)}>
                        {t('startup.continue')}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <>
            <div aria-hidden="true" inert={true}>
                {children}
            </div>
            <StartupScreen remaining={remaining} />
        </>
    );
}
