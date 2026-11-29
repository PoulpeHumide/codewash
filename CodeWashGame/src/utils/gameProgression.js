export const applyRankMilestones = ({ oldLevel, newLevel, difficulty, badges, progression }) => {
    const result = { difficulty, badges: [...badges], earned: [] };
    if (!progression.awardsBadges) return result;

    for (let level = oldLevel; level < newLevel; level += 1) {
        if (level <= 0 || level % progression.difficultyLevels !== 0) continue;

        const tier = Math.floor(level / progression.difficultyLevels);
        if (result.difficulty < progression.difficultyCap) result.difficulty += 1;
        if (result.badges.includes(tier) || tier > progression.badgeCount) continue;

        result.badges.push(tier);
        result.earned.push({ level, tier });
    }

    return result;
};
