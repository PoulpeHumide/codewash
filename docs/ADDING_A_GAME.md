# Ajouter un mini-jeu

Ce guide décrit le chemin de référence pour ajouter un mini-jeu sans disperser ses règles dans l'application. Le registre central est [`CodeWashGame/src/constants/gameRegistry.js`](../CodeWashGame/src/constants/gameRegistry.js); les fonctions de progression réutilisent les règles communes de profil, d'XP et de récompenses.

## 1. Choisir le type d'intégration

- **Jeu de compétence dans le carrousel** : ajoutez ses métadonnées à `CodeWashGame/src/constants/skillData.js`. Le registre lui fournit le contrat standard de compétence, de difficulté et de badges.
- **Jeu spécialisé ou dialogué** : déclarez une entrée dans `gameRegistry.js`, comme Trivia, avec son composant et son chargeur dynamique. Il peut aussi être lancé depuis une carte de compétence.

Dans les deux cas, une entrée de registre possède un identifiant stable, les métadonnées de la carte, ses règles de progression, ses succès, ses collectables et sa déclaration UI. `gameData.SKILL_DATA` est dérivé de ce registre; ne maintenez pas un second tableau de compétences.

## 2. Implémenter les règles et l'interface

Placez les règles sans dépendance React dans `src/services/<jeu>/` ou `src/utils/minigames/`. Le composant React ne doit appeler que des fonctions de domaine et recevoir ses dépendances externes (réseau, hasard, horloge) par injection.

Trivia suit ce modèle :

```jsx
<TriviaGame
    fetchImpl={fetchImpl}
    random={random}
    difficulty={questionDifficulty}
    onGameComplete={({ score, totalQuestions, bestStreak }) => {
        // Transmettre un résultat de domaine au système de progression.
    }}
/>
```

Le résultat est validé avant d'affecter le profil. Ne stockez ni questions distantes ni état d'interface dans `localStorage`.

## 3. Déclarer le jeu

Pour une nouvelle compétence standard, ajoutez les métadonnées dans `skillData.js`. Les propriétés facultatives `progression`, `achievements`, `collectibles` et `ui` sont consommées par `createGameDefinition` et ne sont pas copiées dans l'état de compétence :

```js
{
    id: 'science',
    name: 'Science',
    class: 'Science',
    fantasyName: 'Alchemy Lab',
    actionName: 'Experiment!',
    taskDescription: 'Solve a science challenge.',
    img: 'assets/skills/science_icon.png',
    colorStyle: { background: 'linear-gradient(to bottom, #047857, #164e63)' },
    accent: 'text-emerald-300',
    boss: 'The Alchemist',
    hasChallenge: true,
    challengeType: 'science',
    mobOffset: 28,
    progression: {
        mode: 'combat',
        difficultyCap: 7,
        difficultyLevels: 20,
        badgeCount: 8,
        awardsBadges: true,
    },
    achievements: [],
    collectibles: [],
    ui: { gameComponent: 'BattleGame', presentation: 'carousel' },
}
```

La déclaration précédente reprend le contrat de compétence utilisé par les cartes standard. Pour un jeu spécialisé, appelez `createGameDefinition` dans `gameRegistry.js`, fournissez les mêmes métadonnées, puis ajoutez les règles spécifiques :

```js
const scienceGame = createGameDefinition({
    ...scienceSkill,
    progression: scienceProgression,
    achievements: scienceAchievements,
    collectibles: scienceCollectibles,
    ui: {
        gameComponent: 'ScienceGame',
        presentation: 'dialog',
        load: () => import('../components/skills/minigames/ScienceGame.jsx'),
    },
});
```

Ajoutez cette entrée à `GAME_REGISTRY`. Un composant dialogué doit utiliser le chargeur `ui.load` avec `React.lazy`; ne chargez pas les mini-jeux lourds dans le bundle de démarrage.

## 4. Brancher la progression

Les compétences standard sont hydratées par `loadSkills` et incluses dans les niveaux globaux. Les règles de rang partagées sont dans `src/utils/gameProgression.js`; le carrousel calcule les difficultés disponibles depuis la déclaration `progression`.

Pour un résultat spécialisé, ajoutez une fonction pure dans `src/services/<jeu>/` qui :

1. valide le résultat et l'état de compétence;
2. calcule l'XP selon les fonctions communes de `src/utils/gameUtils.js`;
3. passe les niveaux gagnés à `applyRankMilestones`;
4. retourne le nouvel état, les badges et les récompenses sans appeler React.

L'action d'intégration met à jour ensemble la compétence et `stats`, puis appelle `checkAchievements` avec l'ancien et le nouvel état. Les stats persistées doivent être déclarées dans `getDefaultStats`; `normalizeSavedStats` ajoute automatiquement leurs valeurs par défaut aux sauvegardes partielles.

## 5. Déclarer succès et collectables

Ajoutez les succès au champ `achievements` de l'entrée du jeu. Reprenez exactement le format de `src/constants/achievements.js` :

```js
{
    id: 'science_first_win',
    name: 'First Discovery',
    description: 'Complete a science game',
    icon: Trophy,
    category: 'skill',
    isTiered: false,
    checkUnlock: (stats) => (stats.scienceGamesCompleted || 0) >= 1,
}
```

Les succès du registre sont fusionnés dans `ACHIEVEMENTS`; les utilitaires existants gèrent les déblocages, les paliers, la vue et les toasts. Les IDs sont des clés de persistance fonctionnelles : ne les renommez pas sans migration.

Déclarez les récompenses dans `collectibles`. Les conditions prises en charge sont `badge-tier`, `skill-level` et `achievement`. Pour un nouvel effet équipable, fournissez aussi un `effect` stable, un composant `icon` et une classe `border-effect-<effect>` dans `GlobalStyles.css`. La liste déverrouillée est dérivée des compétences et des succès; le choix équipé reste dans la clé de profil existante.

## 6. Préserver les profils existants

Ne changez pas `heroSkills_v23` ni les clés `heroSkills_v23_pN` pour un ajout compatible :

- un nouveau jeu reçoit l'état initial de `loadSkills` si la sauvegarde ne contient pas encore son ID;
- les nouveaux champs de statistiques sont complétés par `normalizeSavedStats`;
- les champs inconnus des sauvegardes sont conservés;
- `getProfileStats` hydrate les compétences enregistrées avant de calculer les niveaux affichés.

Ajoutez un test avec une ancienne sauvegarde partielle sans le nouvel ID, et vérifiez que ses valeurs existantes restent intactes après hydratation et réécriture.

## 7. Tests requis

Ajoutez des tests déterministes et sans réseau réel :

- règles pures et cas invalides (XP, niveaux, badges, difficulté);
- entrée, métadonnées et récompenses du registre;
- déblocage des succès et progression des paliers;
- migration/hydratation de profil ancien;
- interaction clavier/souris et parcours complet du composant;
- intégration prouvant la réception du résultat par le système de progression.

Injectez `fetch`, `random` et les timers. Visez 100 % des lignes et branches des nouveaux modules; n'abaissez jamais les seuils de `vite.config.js`, ESLint, Prettier ou de la CI. Avant livraison, depuis `CodeWashGame/`, exécutez `npm test`, `npm run test:coverage`, `npm run lint`, `npm run format:check`, `npm run build`, `npm run metrics:complexity` et `npm run metrics:duplication`.
