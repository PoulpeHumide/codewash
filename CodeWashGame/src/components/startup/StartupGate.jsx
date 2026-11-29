import { useEffect, useState } from 'react';
import { THEME_CONFIG } from '../../constants/gameData';
import { loadTheme } from '../../utils/profileStorage';
import { browserStorage } from '../../utils/storage/storageAdapter';
import { loadCurrentProfile } from '../../utils/storage/profileRepository';
import { preloadCriticalResources } from '../../utils/startup/preloadCriticalResources';
import { runStartupSequence } from '../../utils/startup/startupSequence';

const preloadStartupAssets = () => {
    const currentProfile = loadCurrentProfile(browserStorage);
    const themeId = loadTheme(currentProfile, browserStorage);
    const themeData = THEME_CONFIG[themeId] || THEME_CONFIG.minecraft;
    return preloadCriticalResources({ themeData });
};

const StartupScreen = ({ remaining }) => (
    <div className="startup-screen" role="status" aria-live="polite">
        <div className="startup-panel">
            <p className="startup-title">Starting your game</p>
            <div
                className="startup-progress"
                role="progressbar"
                aria-label="Startup time remaining"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={100 - remaining}
            >
                <div className="startup-progress-fill" style={{ transform: `scaleX(${(100 - remaining) / 100})` }} />
            </div>
            <p className="startup-remaining">{remaining}% time remaining</p>
        </div>
    </div>
);

export default function StartupGate({ children, preload = preloadStartupAssets, runSequence = runStartupSequence }) {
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
                    <p className="startup-title">The game could not finish starting.</p>
                    <p className="startup-remaining">Some resources may be unavailable.</p>
                    <button className="startup-continue" onClick={() => setReady(true)}>
                        Continue anyway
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
