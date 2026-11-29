import { lazy, Suspense, useState } from 'react';
import { Brain, Bug, Maximize, Menu, Minimize, Settings, Sparkles } from 'lucide-react';
import PixelHeart from '../ui/PixelHeart';
import { playClick } from '../../utils/soundManager';
import { useGameState } from '../../context/useGameState';
import { getGameDefinition } from '../../constants/gameRegistry';
import { useTranslation } from '../../i18n/useTranslation.js';
import LanguageSelector from '../../i18n/LanguageSelector.jsx';

const CosmeticsDrawer = lazy(() => import('../drawers/CosmeticsDrawer'));
const MenuDrawer = lazy(() => import('../drawers/MenuDrawer'));
const SettingsDrawer = lazy(() => import('../drawers/SettingsDrawer'));
const ResetModal = lazy(() => import('../modals/ResetModal'));
const BugReportModal = lazy(() => import('../modals/BugReportModal'));
const TriviaGame = lazy(getGameDefinition('trivia').ui.load);

const PanelLoading = () => {
    const { t } = useTranslation();
    return (
        <div className="fixed inset-0 z-[60] grid place-items-center text-xl text-yellow-300" role="status">
            {t('app.panelLoading')}
        </div>
    );
};

const LazyPanel = ({ visible, children }) =>
    visible ? <Suspense fallback={<PanelLoading />}>{children}</Suspense> : null;

const PanelBackdrop = ({ isOpen, onClick }) =>
    isOpen ? <div className="fixed inset-0 bg-black/50 z-40" onClick={onClick} /> : null;

const BattleBackdrop = ({ battlingSkillId, endBattle }) =>
    battlingSkillId ? (
        <div
            className="fixed inset-0 bg-black/50 z-40"
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                minWidth: '100vw',
                minHeight: '100vh',
            }}
            onClick={endBattle}
        />
    ) : null;

export default function GameChrome(props) {
    const { t } = useTranslation();
    const {
        playerHealth,
        isMenuOpen,
        setIsMenuOpen,
        isSettingsOpen,
        setIsSettingsOpen,
        isCosmeticsOpen,
        setIsCosmeticsOpen,
        isResetOpen,
        setIsResetOpen,
        isBugReportOpen,
        setIsBugReportOpen,
        isFullscreen,
        toggleFullscreen,
        activeTheme,
        handleThemeChange,
        selectedBorder,
        handleBorderChange,
        borderColor,
        setBorderColor,
        unlockedBorders,
        unlockedAchievements,
        unlockedCollectibles,
        handleReset,
        bgmVol,
        setBgmVol,
        sfxVol,
        setSfxVolState,
        currentProfile,
        handleSwitchProfile,
        profileNames,
        handleRenameProfile,
        getProfileStats,
        parentStatus,
        handleParentVerified,
        skills,
        stats,
        bugReportContext,
        isTriviaOpen,
        setIsTriviaOpen,
        handleTriviaGameComplete,
        triviaDifficulty,
        battlingSkillId,
        endBattle,
    } = { ...props, ...useGameState() };
    const [hasOpenedCosmetics, setHasOpenedCosmetics] = useState(isCosmeticsOpen);
    const [hasOpenedSettings, setHasOpenedSettings] = useState(isSettingsOpen);
    const [hasOpenedMenu, setHasOpenedMenu] = useState(isMenuOpen);
    const [localTriviaOpen, setLocalTriviaOpen] = useState(false);
    const triviaOpen = isTriviaOpen ?? localTriviaOpen;
    const updateTriviaOpen = setIsTriviaOpen ?? setLocalTriviaOpen;
    const fullscreenControl = isFullscreen
        ? { label: t('app.exitFullscreen'), Icon: Minimize }
        : { label: t('app.enterFullscreen'), Icon: Maximize };

    return (
        <>
            <button
                onClick={() => {
                    setIsMenuOpen(false);
                    setIsCosmeticsOpen(false);
                    setHasOpenedSettings(true);
                    setIsSettingsOpen(true);
                    playClick();
                }}
                aria-label={t('app.openSettings')}
                title={t('settings.title')}
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-colors duration-150 shadow-lg"
                style={{ top: '24px', left: '24px' }}
            >
                <Settings size={48} className="text-slate-400" />
            </button>
            <button
                onClick={() => {
                    setIsMenuOpen(false);
                    setIsSettingsOpen(false);
                    setHasOpenedCosmetics(true);
                    setIsCosmeticsOpen(true);
                    playClick();
                }}
                aria-label={t('app.openCosmetics')}
                title={t('cosmetics.title')}
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-colors duration-150 shadow-lg"
                style={{ top: '24px', left: 'calc(24px + 76px + 12px)' }}
            >
                <Sparkles size={48} className="text-purple-400" />
            </button>

            <div
                className="absolute z-40 flex gap-1.5"
                style={{ bottom: '20px', left: '50%', transform: 'translateX(-50%)' }}
            >
                {Array(10)
                    .fill(0)
                    .map((_, index) => (
                        <PixelHeart key={index} size={48} filled={index < playerHealth} />
                    ))}
            </div>

            <PanelBackdrop
                isOpen={isCosmeticsOpen}
                onClick={() => {
                    setIsCosmeticsOpen(false);
                    playClick();
                }}
            />
            <LazyPanel visible={hasOpenedCosmetics}>
                <CosmeticsDrawer
                    isOpen={isCosmeticsOpen}
                    activeTheme={activeTheme}
                    setActiveTheme={handleThemeChange}
                    selectedBorder={selectedBorder}
                    setSelectedBorder={handleBorderChange}
                    borderColor={borderColor}
                    setBorderColor={setBorderColor}
                    unlockedBorders={unlockedBorders}
                    unlockedAchievements={unlockedAchievements}
                    unlockedCollectibles={unlockedCollectibles}
                />
            </LazyPanel>

            <PanelBackdrop
                isOpen={isSettingsOpen}
                onClick={() => {
                    setIsSettingsOpen(false);
                    playClick();
                }}
            />
            <LazyPanel visible={hasOpenedSettings}>
                <SettingsDrawer
                    isOpen={isSettingsOpen}
                    onReset={() => setIsResetOpen(true)}
                    bgmVol={bgmVol}
                    setBgmVol={setBgmVol}
                    sfxVol={sfxVol}
                    setSfxVol={setSfxVolState}
                    currentProfile={currentProfile}
                    onSwitchProfile={handleSwitchProfile}
                    profileNames={profileNames}
                    onRenameProfile={handleRenameProfile}
                    getProfileStats={getProfileStats}
                    parentStatus={parentStatus}
                    onParentVerified={handleParentVerified}
                    currentSkills={skills}
                />
            </LazyPanel>
            <LazyPanel visible={isResetOpen}>
                <ResetModal isOpen onClose={() => setIsResetOpen(false)} onConfirm={handleReset} />
            </LazyPanel>
            <LazyPanel visible={isBugReportOpen}>
                <BugReportModal isOpen onClose={() => setIsBugReportOpen(false)} context={bugReportContext} />
            </LazyPanel>
            <LazyPanel visible={triviaOpen}>
                <TriviaGame
                    difficulty={triviaDifficulty}
                    onClose={() => updateTriviaOpen(false)}
                    onGameComplete={handleTriviaGameComplete}
                />
            </LazyPanel>

            <button
                onClick={toggleFullscreen}
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-colors duration-150 shadow-lg"
                style={{ top: '24px', right: 'calc(24px + 76px + 12px)' }}
                aria-label={fullscreenControl.label}
                title={fullscreenControl.label}
            >
                <fullscreenControl.Icon size={48} />
            </button>
            <button
                onClick={() => {
                    setIsSettingsOpen(false);
                    setIsCosmeticsOpen(false);
                    setHasOpenedMenu(true);
                    setIsMenuOpen(true);
                    playClick();
                }}
                aria-label={t('app.openMenu')}
                title={t('menu.title')}
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-colors duration-150 shadow-lg"
                style={{ top: '24px', right: '24px' }}
            >
                <Menu size={48} />
            </button>

            <PanelBackdrop
                isOpen={isMenuOpen}
                onClick={() => {
                    setIsMenuOpen(false);
                    playClick();
                }}
            />
            <LazyPanel visible={hasOpenedMenu}>
                <MenuDrawer isOpen={isMenuOpen} skills={skills} stats={stats} />
            </LazyPanel>

            <button
                onClick={() => {
                    setIsMenuOpen(false);
                    setIsCosmeticsOpen(false);
                    setIsSettingsOpen(false);
                    setIsBugReportOpen(true);
                    playClick();
                }}
                aria-label={t('app.openBugReport')}
                title={t('bug.discovered')}
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-colors duration-150 shadow-lg"
                style={{ bottom: '24px', right: '24px' }}
            >
                <Bug size={48} className="text-red-400" />
            </button>
            <button
                type="button"
                onClick={() => {
                    setIsMenuOpen(false);
                    setIsSettingsOpen(false);
                    setIsCosmeticsOpen(false);
                    setIsResetOpen(false);
                    setIsBugReportOpen(false);
                    updateTriviaOpen(true);
                    playClick();
                }}
                aria-label={t('app.openTrivia')}
                title={t('app.playTrivia')}
                className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-yellow-500 hover:bg-stone-700 transition-colors duration-150 shadow-lg"
                style={{ bottom: '24px', right: 'calc(24px + 76px + 12px)' }}
            >
                <Brain size={48} className="text-yellow-300" />
            </button>
            <LanguageSelector
                variant="header"
                className="absolute z-40"
                style={{ bottom: '24px', right: 'calc(24px + 2 * (76px + 12px))' }}
            />

            <BattleBackdrop battlingSkillId={battlingSkillId} endBattle={endBattle} />
        </>
    );
}
