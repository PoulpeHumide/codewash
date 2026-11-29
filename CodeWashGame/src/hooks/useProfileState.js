import { useEffect, useMemo, useState } from 'react';
import { isAchievementUnlocked } from '../utils/achievementUtils';
import { getAllAchievements } from '../constants/achievements';
import { getProfileStats, getStorageKey, loadSkills, loadStats, loadTheme } from '../utils/profileStorage';
import { browserStorage } from '../utils/storage/storageAdapter';
import { getUnlockedGameCollectibles, LEVEL_COLLECTIBLES } from '../constants/gameRegistry';
import {
    loadCurrentProfile,
    loadParentStatus,
    loadProfileNames,
    saveCurrentProfile,
    saveParentStatus,
    saveProfileNames,
} from '../utils/storage/profileRepository';

export default function useProfileState() {
    const [currentProfile, setCurrentProfile] = useState(() => loadCurrentProfile(browserStorage));
    const [profileNames, setProfileNames] = useState(() => loadProfileNames(browserStorage));
    const [parentStatus, setParentStatus] = useState(() => loadParentStatus(browserStorage));
    const [skills, setSkills] = useState(() => loadSkills(currentProfile, browserStorage));
    const [activeTheme, setActiveTheme] = useState(() => loadTheme(currentProfile, browserStorage));
    const [stats, setStats] = useState(() => loadStats(currentProfile, browserStorage));
    const [selectedBorder, setSelectedBorder] = useState(() => {
        const saved = browserStorage.getItem(`borderEffect_p${currentProfile}`);
        return saved || 'solid';
    });
    const [borderColor, setBorderColor] = useState(() => {
        const saved = browserStorage.getItem(`borderColor_p${currentProfile}`);
        return saved || '#FFD700';
    });

    useEffect(() => {
        const dataToSave = { skills: skills, theme: activeTheme, stats: stats };
        browserStorage.writeJSON(getStorageKey(currentProfile), dataToSave);
        saveCurrentProfile(currentProfile, browserStorage);
        saveProfileNames(profileNames, browserStorage);
        saveParentStatus(parentStatus, browserStorage);
    }, [skills, currentProfile, activeTheme, profileNames, parentStatus, stats]);

    useEffect(() => {
        browserStorage.setItem(`borderEffect_p${currentProfile}`, selectedBorder);
        browserStorage.setItem(`borderColor_p${currentProfile}`, borderColor);
    }, [selectedBorder, borderColor, currentProfile]);

    const unlockedAchievements = useMemo(() => {
        return getAllAchievements()
            .filter(({ id }) => isAchievementUnlocked(id, stats, skills))
            .map(({ id }) => id);
    }, [stats, skills]);

    const unlockedCollectibles = useMemo(
        () => getUnlockedGameCollectibles(skills, unlockedAchievements),
        [skills, unlockedAchievements],
    );
    const unlockedBorders = useMemo(
        () => unlockedCollectibles.filter((id) => LEVEL_COLLECTIBLES.some((collectible) => collectible.id === id)),
        [unlockedCollectibles],
    );

    return {
        currentProfile,
        setCurrentProfile,
        profileNames,
        setProfileNames,
        parentStatus,
        setParentStatus,
        skills,
        setSkills,
        activeTheme,
        setActiveTheme,
        stats,
        setStats,
        selectedBorder,
        setSelectedBorder,
        borderColor,
        setBorderColor,
        unlockedBorders,
        unlockedAchievements,
        unlockedCollectibles,
        loadSkills,
        loadTheme,
        getProfileStats: (profileId, liveSkills = null) => getProfileStats(profileId, liveSkills, activeTheme),
    };
}
