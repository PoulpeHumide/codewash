import defaultSoundManager from './defaultSoundManager';

export { createSoundManager, UI_SOUND_NAMES } from './soundManagerFactory';

export const getBGMManager = () => defaultSoundManager.getBGMManager();
export const getSfxVolume = () => defaultSoundManager.getSfxVolume();
export const setSfxVolume = (volume) => defaultSoundManager.setSfxVolume(volume);
export const playAudioAsset = (...args) => defaultSoundManager.playAudioAsset(...args);
export const playUISound = (...args) => defaultSoundManager.playUISound(...args);
export const playActionCardLeft = () => defaultSoundManager.playActionCardLeft();
export const playActionCardRight = () => defaultSoundManager.playActionCardRight();
export const playClick = () => defaultSoundManager.playClick();
export const playDeath = () => defaultSoundManager.playDeath();
export const playFail = () => defaultSoundManager.playFail();
export const playLevelUp = () => defaultSoundManager.playLevelUp();
export const playNotification = () => defaultSoundManager.playNotification();
export const playSuccessfulHit = () => defaultSoundManager.playSuccessfulHit();
export const playAchievement = () => defaultSoundManager.playAchievement();
export const playMobHurt = (mobName) => defaultSoundManager.playMobHurt(mobName);
export const playMobDeath = (mobName) => defaultSoundManager.playMobDeath(mobName);
export const playMobSay = (mobName) => defaultSoundManager.playMobSay(mobName);
