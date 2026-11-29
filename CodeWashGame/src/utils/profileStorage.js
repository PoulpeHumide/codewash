import { getRandomAura } from './mobDisplayUtils';
import { calculateMobHealth, getRandomBoss, getRandomFriendlyMob, getRandomMiniboss, getRandomMob } from './gameUtils';
import { SKILL_DATA } from '../constants/gameData';
import { getDefaultStats } from './achievementUtils';
import { browserStorage, createStorageAdapter } from './storage/storageAdapter';
import { getProfileDataKey, LEGACY_PROFILE_DATA_KEY } from './storage/profileRepository';
import { getSavedSkillsData, isRecord, isValidTheme, normalizeSavedStats } from './storage/profileSchemas';

const INVALID_SAVED_PROFILE = Symbol('invalid-saved-profile');
const getStorageAdapter = (storage) =>
    typeof storage.readJSON === 'function' ? storage : createStorageAdapter(storage);

export const getStorageKey = getProfileDataKey;

const readSavedProfile = (profileId, storage) => {
    let saved = storage.getItem(getStorageKey(profileId));
    if (!saved && profileId === 1) saved = storage.getItem(LEGACY_PROFILE_DATA_KEY);
    return saved;
};

export const getCorruptedBackupKey = (profileId) => `${getStorageKey(profileId)}_corrupted_backup`;

// A save that cannot be read is replaced by a fresh profile on the next write.
// Keep its raw content first so that progress can be recovered by hand
// (see docs/RUNBOOK.md). An existing backup is never overwritten.
const backupCorruptedSave = (profileId, saved, adapter) => {
    const backupKey = getCorruptedBackupKey(profileId);
    if (adapter.getItem(backupKey) !== null) return;
    if (adapter.setItem(backupKey, saved)) console.warn(`Unreadable save kept in ${backupKey}.`);
};

const createSpecialSkillMobs = (skill) => ({
    memoryMob: skill.id === 'memory' ? getRandomFriendlyMob() : null,
    patternMob: skill.id === 'patterns' ? getRandomMob(null) : null,
});

const createCombatSkillMobs = (skill) => ({
    readingMob: skill.id === 'reading' ? getRandomMob(null) : null,
    mathMob: skill.id === 'math' ? getRandomMob(null) : null,
    writingMob: skill.id === 'writing' ? getRandomMob(null) : null,
});

const createSkillAuras = (skill) => ({
    readingMobAura: skill.id === 'reading' ? getRandomAura() : null,
    mathMobAura: skill.id === 'math' ? getRandomAura() : null,
    writingMobAura: skill.id === 'writing' ? getRandomAura() : null,
    patternMobAura: skill.id === 'patterns' ? getRandomAura() : null,
});

const createInitialSkill = (skill) => {
    const initialDifficulty = 1;
    return {
        level: 1,
        xp: 0,
        currentMob: getRandomMob(null),
        difficulty: initialDifficulty,
        earnedBadges: [],
        mobHealth: calculateMobHealth(initialDifficulty),
        mobMaxHealth: calculateMobHealth(initialDifficulty),
        lostLevel: false,
        recoveryDifficulty: null,
        ...createSpecialSkillMobs(skill),
        currentMiniboss: getRandomMiniboss(),
        currentBoss: getRandomBoss(),
        ...createCombatSkillMobs(skill),
        ...createSkillAuras(skill),
        currentMinibossAura: getRandomAura(),
        currentBossAura: getRandomAura(),
    };
};

const ensureCoreSkillFields = (skill) => {
    if (typeof skill.difficulty !== 'number') skill.difficulty = 1;
    if (!Array.isArray(skill.earnedBadges)) skill.earnedBadges = [];
    if (typeof skill.mobHealth !== 'number') {
        const difficulty = skill.difficulty || 1;
        skill.mobHealth = calculateMobHealth(difficulty);
        skill.mobMaxHealth = calculateMobHealth(difficulty);
    }
    if (typeof skill.lostLevel !== 'boolean') skill.lostLevel = false;
    if (skill.recoveryDifficulty === undefined) skill.recoveryDifficulty = null;
};

const ensureSpecialSkillMobs = (skill, key) => {
    if (key === 'memory' && !skill.memoryMob) skill.memoryMob = getRandomFriendlyMob();
    if (key === 'patterns' && !skill.patternMob) skill.patternMob = getRandomMob(null);
};

const ensureCombatSkillMobs = (skill, key) => {
    if (key === 'reading' && !skill.readingMob) skill.readingMob = getRandomMob(null);
    if (key === 'math' && !skill.mathMob) skill.mathMob = getRandomMob(null);
    if (key === 'writing' && !skill.writingMob) skill.writingMob = getRandomMob(null);
};

const ensureSkillMobs = (skill, key) => {
    ensureSpecialSkillMobs(skill, key);
    ensureCombatSkillMobs(skill, key);
};

const ensureSkillAuras = (skill, key) => {
    if (key === 'reading' && !skill.readingMobAura) skill.readingMobAura = getRandomAura();
    if (key === 'math' && !skill.mathMobAura) skill.mathMobAura = getRandomAura();
    if (key === 'writing' && !skill.writingMobAura) skill.writingMobAura = getRandomAura();
    if (key === 'patterns' && !skill.patternMobAura) skill.patternMobAura = getRandomAura();
};

const ensureEncounterData = (skill, key) => {
    if (key === 'cleaning' || key === 'memory') return;
    if (!skill.currentMiniboss) skill.currentMiniboss = getRandomMiniboss();
    if (!skill.currentBoss) skill.currentBoss = getRandomBoss();
    if (!skill.currentMinibossAura) skill.currentMinibossAura = getRandomAura();
    if (!skill.currentBossAura) skill.currentBossAura = getRandomAura();
};

const normalizeSavedSkill = (initial, key, savedSkill) => {
    initial[key] = { ...initial[key], ...savedSkill };
    const skill = initial[key];
    ensureCoreSkillFields(skill);
    ensureSkillMobs(skill, key);
    ensureSkillAuras(skill, key);
    ensureEncounterData(skill, key);
};

export const loadSkills = (profileId, storage = browserStorage) => {
    const adapter = getStorageAdapter(storage);
    const initial = {};
    SKILL_DATA.forEach((skill) => {
        initial[skill.id] = createInitialSkill(skill);
    });

    const saved = readSavedProfile(profileId, adapter);
    if (saved) {
        const parsed = adapter.parseJSON(saved, INVALID_SAVED_PROFILE, 'Failed to parse saved skills:');
        if (parsed === INVALID_SAVED_PROFILE) {
            backupCorruptedSave(profileId, saved, adapter);
            return initial;
        }
        const data = getSavedSkillsData(parsed);
        if (!data) {
            console.warn('Invalid saved skills; using defaults.');
            backupCorruptedSave(profileId, saved, adapter);
            return initial;
        }
        Object.keys(data).forEach((key) => {
            if (!isRecord(data[key])) {
                console.warn(`Invalid saved skill "${key}"; using defaults.`);
                return;
            }
            normalizeSavedSkill(initial, key, data[key]);
        });
    }
    return initial;
};

export const loadTheme = (profileId, storage = browserStorage) => {
    const adapter = getStorageAdapter(storage);
    const saved = readSavedProfile(profileId, adapter);
    if (!saved) return 'minecraft';

    const data = adapter.parseJSON(saved, INVALID_SAVED_PROFILE, 'Failed to parse theme:');
    if (data === INVALID_SAVED_PROFILE) return 'minecraft';
    if (isRecord(data) && isValidTheme(data.theme)) return data.theme;
    if (isRecord(data) && data.theme === undefined) return 'minecraft';

    console.warn('Invalid saved theme; using minecraft.');
    return 'minecraft';
};

export const loadStats = (profileId, storage = browserStorage) => {
    const adapter = getStorageAdapter(storage);
    const saved = readSavedProfile(profileId, adapter);
    if (!saved) return getDefaultStats();

    const data = adapter.parseJSON(saved, INVALID_SAVED_PROFILE, 'Failed to parse stats:');
    if (data === INVALID_SAVED_PROFILE) return getDefaultStats();
    if (!isRecord(data) || data.stats === undefined) return getDefaultStats();

    const stats = normalizeSavedStats(data.stats);
    if (stats) return stats;

    console.warn('Invalid saved statistics; using defaults.');
    return getDefaultStats();
};

const summarizeSkillLevels = (skills) => {
    let totalLevel = 0;
    let highestLevel = 0;
    Object.values(skills).forEach((skill) => {
        if (skill && typeof skill.level === 'number') {
            totalLevel += skill.level;
            highestLevel = Math.max(highestLevel, skill.level);
        }
    });
    return { totalLevel, highestLevel };
};

export const getProfileStats = (id, liveSkills = null, activeTheme = 'minecraft', storage = browserStorage) => {
    if (liveSkills) {
        return { ...summarizeSkillLevels(liveSkills), skills: liveSkills, theme: activeTheme };
    }

    const adapter = getStorageAdapter(storage);
    const saved = readSavedProfile(id, adapter);
    if (!saved) return null;
    const data = adapter.parseJSON(saved, INVALID_SAVED_PROFILE, 'Failed to parse profile stats:');
    if (data === INVALID_SAVED_PROFILE) return null;

    if (!getSavedSkillsData(data)) {
        console.warn('Invalid saved profile stats; no skill data was found.');
        return null;
    }

    const theme = isRecord(data) && isValidTheme(data.theme) ? data.theme : 'minecraft';
    const skills = loadSkills(id, adapter);
    return { ...summarizeSkillLevels(skills), skills, theme };
};
