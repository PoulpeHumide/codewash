# Registre de dette technique — CodeWash

**État de référence :** 27 novembre 2026 (audit avant nettoyage)
**Périmètre observé :** application React/Vite et son lanceur Electron, dans `CodeWashGame/`.
**État des travaux :** le constat initial était documentaire et la couverture échouait aux seuils. DEBT-01 est maintenant résolu côté dépôt : tests de caractérisation ajoutés, workflow de packaging replacé et CI locale validée sans modification du comportement métier. La configuration de protection du check requis reste à confirmer dans GitHub Settings.

## 0. Provenance du code de référence

| Élément         | Valeur                                                                                                                            |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Archive reçue   | `CodeWashGame.tgz` (267 332 096 octets)                                                                                           |
| Format réel     | archive **tar POSIX non compressée** créée sur macOS, malgré l’extension `.tgz` (`file CodeWashGame.tgz`)                         |
| SHA-256         | `a6eee7a148b8a3e084944cc84c51b72ec2fa2d39edc2425505cbb13b56b8af30` (`sha256sum CodeWashGame.tgz`)                                 |
| Contenu importé | 286 fichiers sous `CodeWashGame/`, commités sans modification et tagués `v0-original`                                             |
| Exclusions      | 375 entrées `._*` (métadonnées AppleDouble macOS : attributs étendus, pas des fichiers du projet), volontairement non versionnées |
| Vérification    | `tar df CodeWashGame.tgz` ne signale aucune différence de contenu sur les fichiers importés                                       |
| Archive         | non versionnée (`*.tgz` dans `.gitignore`); à joindre à la GitHub Release `v0-original` si on veut la conserver                   |
| Git LFS         | non nécessaire : aucun fichier ne dépasse 50 Mo                                                                                   |

Ce registre décrit les dettes visibles dans le code et les écarts par rapport au protocole du sujet CodeWash. Les risques et estimations sont des évaluations initiales à confirmer avec l’équipe. Les mesures non exécutées sont signalées comme telles plutôt que supposées.

## 1. Cartographie de l’application

```mermaid
flowchart LR
    Entry["src/main.jsx"] --> App["src/App.jsx<br/>orchestration / état de l'application"]
    App --> Skill["components/skills/SkillCard.jsx<br/>cartes et mini-jeux"]
    App --> Drawers["components/drawers/*"]
    App --> Modals["components/modals/*"]
    App --> UI["components/ui/*"]
    App --> Phantom["components/PhantomEvent.jsx"]
    App --> Data["constants/gameData.jsx<br/>données du jeu"]
    App --> Ach["constants/achievements.js"]
    App --> GameUtils["utils/gameUtils.js<br/>règles et génération"]
    App --> AchUtils["utils/achievementUtils.js"]
    App --> MobUtils["utils/mobDisplayUtils.js"]
    App --> Sound["utils/soundManager.js"]
    Skill --> Data
    Skill --> GameUtils
    Skill --> MobUtils
    Skill --> Sound
    Phantom --> Data
    Phantom --> Sound
    Entry --> CSS["src/index.css"]
    App --> GlobalStyles["components/ui/GlobalStyles.jsx"]
    App --> StorageAdapter["storage adapter"]
    Phantom --> StorageAdapter
    StorageAdapter --> Storage["localStorage"]
    App --> SpeechAdapter["speech recognition adapter"]
    App --> Fullscreen["DOM Fullscreen API"]
    Sound --> Audio["Audio API"]
    Electron["electron/main.cjs"] --> Window["BrowserWindow<br/>nodeIntegration=false<br/>contextIsolation=true"]
    Window --> Dist["dist/index.html"]
    Vite["Vite + PostCSS/Tailwind"] --> Dist
```

### Responsabilités et frontières observées

| Zone                                                                                     | Responsabilité actuelle                                                                                                                            |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main.jsx`                                                                           | Point d'entrée React; monte `App` et importe le CSS global.                                                                                        |
| `src/App.jsx` (1 681 lignes)                                                             | État des profils et du joueur, persistance, progression, combats, succès, thèmes, événements, reconnaissance vocale et composition de l'interface. |
| `src/components/skills/SkillCard.jsx` (1 111 lignes)                                     | Présentation des compétences et logique/état de plusieurs mini-jeux (mémoire, Simon, lecture, écriture, calcul, nettoyage).                        |
| `src/components/drawers/*`, `modals/*`, `profile/*`, `ui/*`                              | Réglages, cosmétiques, menu, profils, confirmations et composants d'interface.                                                                     |
| `src/constants/gameData.jsx`, `src/constants/achievements.js`, `src/constants/assets.js` | Données des compétences, thèmes, contenus, ennemis, objets, succès et chemins d'assets.                                                            |
| `src/utils/gameUtils.js`, `achievementUtils.js`, `mobDisplayUtils.js`                    | Règles de jeu, progression/succès et présentation de données.                                                                                      |
| `src/utils/soundManager.js`                                                              | Singleton de gestion de la musique et des sons; crée et joue directement les objets `Audio`.                                                       |
| `src/components/ui/GlobalStyles.jsx`, `src/index.css`                                    | Styles globaux, animations et CSS d'entrée.                                                                                                        |
| `electron/main.cjs`                                                                      | Cycle de vie Electron, création de la fenêtre et chargement de `dist/index.html`.                                                                  |
| `vite.config.js`, `postcss.config.js`, `tailwind.config.js`                              | Build/test/coverage Vitest, transformations React/Tailwind et configuration CSS.                                                                   |

### État et entrées/sorties

- **État React partagé :** concentré dans `App.jsx` (profil courant, statistiques, compétences, thème, combat, challenge, volumes, micro et panneaux); l'état des mini-jeux vit dans `SkillCard.jsx`. Les compteurs et refs de cycle de vie sont locaux aux composants.
- **Singletons/variables mutables :** `soundManager.js` conserve un gestionnaire de musique au niveau du module; `electron/main.cjs` conserve `mainWindow`. L'état d'application principal est partagé par props depuis `App`, pas par un store externe.
- **Fichiers et stockage :** les sauvegardes sont sérialisées en JSON via l'adaptateur injectable; seul celui-ci accède à `localStorage`. Electron charge `dist/index.html`; Vite génère `dist/`.
- **Parsing :** validation, compatibilité de versions et valeurs par défaut sont centralisées dans les modules de stockage; les clés et enveloppes JSON historiques restent identiques.
- **Audio :** la création et la lecture passent par `soundManager.js`, avec une fabrique injectable et un signalement observable des rejets.
- **Microphone :** l'adaptateur sélectionne `SpeechRecognition` standard ou son fallback `webkitSpeechRecognition`; le hook gère l'état et le nettoyage du cycle de vie.
- **Horloge/aléatoire/timers :** les règles et composants reçoivent des dépendances injectables avec des valeurs système par défaut; les temporisations possèdent un nettoyage au démontage ou au changement d'état.
- **DOM/OS :** API plein écran dans `App.jsx`; Electron utilise `BrowserWindow`, raccourcis clavier et cycle de vie de l'application.
- **Réseau :** le signalement de bogue utilise un endpoint HTTP multipart configurable; sans endpoint ou après échec réseau, il exporte localement un bundle JSON. Le serveur de réception reste à fournir/configurer par l'exploitation.

## 2. Registre des dettes

Les priorités sont définies ainsi : **P0** = prérequis bloquant avant refactoring, **P1** = risque élevé ou fonctionnalité importante, **P2** = amélioration à planifier. Les efforts sont des tailles indicatives : **S** (≤ 1 jour), **M** (2–5 jours), **L** (> 5 jours), à valider après découpage en tâches.

| ID      | Emplacement                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Problème / odeur                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |                                                                                                                           Impact (1–3) | Risque / probabilité (1–3) | Effort | Priorité                                                                               | Statut                                                                                                                                                                                                                               |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------: | -------------------------: | ------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| DEBT-01 | `.github/workflows/ci.yml`, `.github/workflows/build-exe.yml`, `CodeWashGame/vite.config.js`, tests `src/**/*.test.{js,jsx}`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Baseline : `npm run test:coverage` échouait aux seuils (43 tests; lignes 16,64 %, statements 16,86 %, fonctions 18,68 %, branches 11,6 %). Des tests de caractérisation couvrent maintenant chargement/sauvegarde, profils, combat et UI sans changer le code métier; le contrôle complet passe avec les seuils inchangés. Le workflow de packaging a été déplacé de `CodeWashGame/.github/workflows/` vers le dossier racine reconnu par GitHub et ses chemins/versions d'outils ont été alignés. `main` est protégée. |                                                                                                                                      3 |                          3 | M      | P0                                                                                     | **Resolved** — validation et mesures ci-dessous. Protection de `main` vérifiée par l'API GitHub le 29/11/2026 : check `quality-gate` obligatoire, branche à jour exigée, règles appliquées aux administrateurs, force-push interdit. |
| DEBT-02 | [`src/App.jsx`](../CodeWashGame/src/App.jsx), `src/hooks/`, `src/utils/profileStorage.js`, `src/components/game/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Monolithe de 1 681 lignes et cinq fonctions de complexité > 10; état, règles, stockage, parole et rendu étaient mêlés. Découpage en orchestration, hooks/services et vues testés; clés de stockage et comportements conservés.                                                                                                                                                                                                                                                                                          |                                                                                                                                      3 |                          3 | L      | P1                                                                                     | **Resolved** — voir mesures avant/après et ADR-001 ci-dessous.                                                                                                                                                                       |
| DEBT-03 | [`src/components/skills/SkillCard.jsx`](../CodeWashGame/src/components/skills/SkillCard.jsx), `src/hooks/minigames/`, `src/utils/minigames/`, `src/components/skills/minigames/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | L'état, les règles, les timers et le rendu des six mini-jeux étaient concentrés dans un composant monolithique. Les règles pures, l'orchestration temporisée et les vues sont maintenant séparées; l'API de `SkillCard` et les délais de jeu sont conservés.                                                                                                                                                                                                                                                            |                                                                                                                                      3 |                          2 | L      | P1                                                                                     | **Resolved** — voir mesures avant/après et ADR-002 ci-dessous.                                                                                                                                                                       |
| DEBT-04 | [`src/utils/storage/`](../CodeWashGame/src/utils/storage/), [`src/utils/profileStorage.js`](../CodeWashGame/src/utils/profileStorage.js), [`src/hooks/useProfileState.js`](../CodeWashGame/src/hooks/useProfileState.js), [`src/hooks/useProfileActions.js`](../CodeWashGame/src/hooks/useProfileActions.js), [`src/components/PhantomEvent.jsx`](../CodeWashGame/src/components/PhantomEvent.jsx)                                                                                                                                                                                                                                                                      | Les accès de stockage et parseurs JSON étaient distribués; `profileNames`/`parentStatus` n'étaient pas validés et `currentProfile` n'était pas borné. Un adaptateur injectable, les schémas de sauvegarde et la compatibilité des clés historiques sont maintenant centralisés; les formats valides restent inchangés.                                                                                                                                                                                                  |                                                                                                                                      3 |                          2 | M      | P1                                                                                     | **Resolved** — voir mesures avant/après et ADR-003 ci-dessous.                                                                                                                                                                       |
| DEBT-05 | [`src/App.jsx`](../CodeWashGame/src/App.jsx), [`src/components/skills/SkillCard.jsx`](../CodeWashGame/src/components/skills/SkillCard.jsx), [`src/components/PhantomEvent.jsx`](../CodeWashGame/src/components/PhantomEvent.jsx), `src/hooks/minigames/`, [`src/hooks/useCombatActions.js`](../CodeWashGame/src/hooks/useCombatActions.js), [`src/hooks/useSpeechRecognition.js`](../CodeWashGame/src/hooks/useSpeechRecognition.js), `src/hooks/useAutoDismiss.js`, `src/utils/gameUtils.js`, `src/utils/mobDisplayUtils.js`, [`src/utils/soundManager.js`](../CodeWashGame/src/utils/soundManager.js), `src/utils/systemEffects.js`, `src/utils/speechRecognition.js` | Horloge, aléatoire, timers, audio et Web Speech sont désormais injectables/encapsulés; nettoyage des temporisations garanti; rejets audio observables et non bloquants.                                                                                                                                                                                                                                                                                                                                                 |                                                                                                                                      2 |                          3 | M      | P1                                                                                     | **Resolved** — voir mesures avant/après et ADR-004 ci-dessous.                                                                                                                                                                       |
| DEBT-06 | [`src/components/modals/BugReportModal.jsx`](../CodeWashGame/src/components/modals/BugReportModal.jsx), [`src/components/drawers/BugReportSettings.jsx`](../CodeWashGame/src/components/drawers/BugReportSettings.jsx), [`src/utils/bugReport/`](../CodeWashGame/src/utils/bugReport/), [`src/utils/diagnostics/`](../CodeWashGame/src/utils/diagnostics/), `src/components/game/GameChrome.jsx`                                                                                                                                                                                                                                                                        | Le signalement est fonctionnel et testable : collecte opt-in, transport injectable/export local, configuration build-time et override local protégé par vérification parentale, capture déclenchée explicitement, aperçu des données et métadonnée limitée au slot de profil. Les noms de profil ne sont jamais transmis.                                                                                                                                                                                               |                                                                                                                                      2 |                          2 | M      | P2                                                                                     | **Resolved** — voir mesures avant/après et ADR-005/ADR-010 ci-dessous.                                                                                                                                                               |
| DEBT-07 | [`src/components/ui/GlobalStyles.jsx`](../CodeWashGame/src/components/ui/GlobalStyles.jsx), [`src/components/ui/GlobalStyles.css`](../CodeWashGame/src/components/ui/GlobalStyles.css), [`src/constants/gameData.jsx`](../CodeWashGame/src/constants/gameData.jsx), `src/constants/*Data.js`, [`src/utils/gameDataUtils.js`](../CodeWashGame/src/utils/gameDataUtils.js)                                                                                                                                                                                                                                                                                                | Les styles/animations et données étaient concentrés dans deux gros modules. Les styles sont maintenant isolés dans un CSS dédié; les données sont réparties par domaine, le formateur est séparé et le barrel conserve ses exports publics.                                                                                                                                                                                                                                                                             |                                                                                                                                      2 |                          2 | M      | P2                                                                                     | **Resolved** — voir mesures avant/après et ADR-006 ci-dessous.                                                                                                                                                                       |
| DEBT-08 | [`src/components/drawers/MenuDrawer.jsx`](../CodeWashGame/src/components/drawers/MenuDrawer.jsx), [`src/components/drawers/CosmeticsDrawer.jsx`](../CodeWashGame/src/components/drawers/CosmeticsDrawer.jsx), [`src/components/modals/ResetModal.jsx`](../CodeWashGame/src/components/modals/ResetModal.jsx), [`src/components/ui/ParentalVerificationModal.jsx`](../CodeWashGame/src/components/ui/ParentalVerificationModal.jsx), `src/components/ui/BaseModal.jsx`, `src/components/ui/MaskedInputSlots.jsx`                                                                                                                                                         | Le drawer historique inutilisé a été supprimé après recherche exhaustive. Les cartes de cosmétiques, les vues d'achievements, les shells de modals et les champs à slots sont partagés; les contrats/props visuels sont conservés.                                                                                                                                                                                                                                                                                      |                                                                                                                                      1 |                          2 | S–M    | P2                                                                                     | **Resolved** — voir mesures avant/après et ADR-007 ci-dessous.                                                                                                                                                                       |
| DEBT-09 | [`src/utils/gameUtils.js`](../CodeWashGame/src/utils/gameUtils.js), `generateMathProblem`, cas `'-'`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Les soustractions standard tirent désormais deux opérandes dans l'intervalle de difficulté et les ordonnent pour garantir `a >= b`; addition, multiplication, division et objet retourné sont préservés.                                                                                                                                                                                                                                                                                                                |                                                                                                                                      2 |                          2 | S      | P2                                                                                     | **Resolved** — voir mesures avant/après et ADR-008 ci-dessous.                                                                                                                                                                       |
| DEBT-10 | `CodeWashGame/package.json`, `CodeWashGame/package-lock.json`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Les vulnérabilités npm Electron/empaquetage ont été corrigées : Electron 45.5.0, electron-builder 26.18.0 et overrides `minimatch` ciblés; audit actuel : 0 vulnérabilité. L'historique de validation est 8 → 0. Des avis de dépréciation transitifs non vulnérables ont été signalés précédemment.                                                                                                                                                                                                                     |                                                                                                                                      2 |                          1 | M      | P1                                                                                     | **Resolved**                                                                                                                                                                                                                         |
| DEBT-11 | `CodeWashGame/package.json`, `CodeWashGame/package-lock.json`, `CodeWashGame/postcss.config.js`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Les types React inutilisés ont été retirés; PostCSS/Tailwind restent correctement configurés. `ci-info` a été dédupliqué sans modifier les versions Electron, les binaires natifs ni les familles multi-version requises. Le `npm ci` propre confirme les deux approbations de scripts et l'audit reste à zéro vulnérabilité.                                                                                                                                                                                           |                                                                                                                                      1 |                          2 | S      | P2                                                                                     | **Resolved** — voir mesures avant/après ci-dessous.                                                                                                                                                                                  |
| DEBT-12 | [`src/App.jsx`](../CodeWashGame/src/App.jsx), [`src/context/`](../CodeWashGame/src/context/), [`src/utils/soundManager.js`](../CodeWashGame/src/utils/soundManager.js), [`src/utils/soundManagerFactory.js`](../CodeWashGame/src/utils/soundManagerFactory.js), [`src/utils/defaultSoundManager.js`](../CodeWashGame/src/utils/defaultSoundManager.js), [`electron/main.cjs`](../CodeWashGame/electron/main.cjs), [`electron/appController.cjs`](../CodeWashGame/electron/appController.cjs)                                                                                                                                                                            | L'état partagé des vues passe maintenant par un Provider injectable. L'audio est instanciable par fabrique, avec l'instance par défaut explicitement assemblée; le cycle Electron est encapsulé et testable sans démarrage à l'import. Les contrats et effets visibles sont préservés.                                                                                                                                                                                                                                  |                                                                                                                                      2 |                          2 | M      | P2                                                                                     | **Resolved** — voir mesures avant/après et ADR-009 ci-dessous.                                                                                                                                                                       |
| DEBT-13 | [`src/utils/gameUtils.js`](../CodeWashGame/src/utils/gameUtils.js), `getMobForSkill`; `src/constants/assets.js`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `getMobForSkill` concentre les cas nettoyage, mémoire, boss, miniboss et mobs hostiles dans une seule fonction (complexité 17, seuil 10). `assets.js` ne contient que des chemins factices et n'est importé nulle part.                                                                                                                                                                                                                                                                                                 | **Faible à moyen.** Fonction la plus complexe du projet après refactoring; fichier mort qui induit en erreur sur la source des assets. |                          S | P2     | **Resolved** — voir §17.                                                               |
| DEBT-14 | [`src/utils/profileStorage.js`](../CodeWashGame/src/utils/profileStorage.js), `loadSkills`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Une sauvegarde illisible (JSON invalide ou sans données de compétences) est remplacée par un profil neuf à la première écriture : la progression est perdue sans trace (test `QUIRK` de caractérisation).                                                                                                                                                                                                                                                                                                               |                                    **Élevé.** Perte définitive de la progression d'un enfant, impossible à récupérer pour l'astreinte. |                          S | P1     | **Resolved** — copie dans `heroSkills_v23_p<N>_corrupted_backup`, voir §17 et RUNBOOK. |
| DEBT-15 | [`src/App.integration.test.jsx`](../CodeWashGame/src/App.integration.test.jsx)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Les tests qui montent toute l'application prennent jusqu'à ~2 s chacun et dépassaient les délais par défaut (5 s par test, 1 s pour `findBy`) sur une machine chargée : échecs intermittents de la suite.                                                                                                                                                                                                                                                                                                               |                                         **Moyen.** Une CI rouge sans régression réelle pousse à relancer ou à contourner le garde-fou. |                          S | P1     | **Resolved** — délais propres à ce fichier, voir §17.                                  |

## 3. Mesures de référence avant nettoyage

Mesures exécutées le 27 novembre 2026 depuis `CodeWashGame/`. Aucune dépendance ni source n'a été modifiée pendant cet audit.

### 3.1 Commandes et résultats

| Mesure              | Commande exacte               | Résultat                                                                                                                                                                                                              |
| ------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tests fonctionnels  | `npm test`                    | Réussi : 3 fichiers, 43 tests.                                                                                                                                                                                        |
| Lint                | `npm run lint`                | Réussi : ESLint sans erreur ni avertissement.                                                                                                                                                                         |
| Format              | `npm run format:check`        | Réussi : tous les fichiers au format Prettier.                                                                                                                                                                        |
| Build               | `npm run build`               | Réussi : JS 362,79 kB (gzip 102,62 kB), CSS 61,80 kB (gzip 11,08 kB), HTML 0,49 kB (gzip 0,30 kB).                                                                                                                    |
| Couverture          | `npm run test:coverage`       | Les 43 tests passent, mais commande en échec sur les seuils : lignes 16,64 % (282/1 694), statements 16,86 % (308/1 826), fonctions 18,68 % (74/396), branches 11,6 % (153/1 318). Seuils configurés : 24/24/40/65 %. |
| Complexité          | `npm run metrics:complexity`  | 0 erreur, 14 avertissements au-dessus de 10.                                                                                                                                                                          |
| Duplication         | `npm run metrics:duplication` | 11 groupes de clones, 206/5 167 lignes analysées (3,99 %), 1 662/43 087 tokens (3,86 %).                                                                                                                              |
| Vulnérabilités      | `npm audit`                   | 0 vulnérabilité.                                                                                                                                                                                                      |
| Installation propre | `npm ci`                      | Réussie lors de la validation des dépendances précédente; non relancée dans cet audit, car aucun manifeste n'a changé.                                                                                                |

Le rapport de couverture montre notamment `App.jsx`, les drawers, les modals, les composants UI, `SkillCard.jsx` et `soundManager.js` à 0 %. Les tests existants couvrent surtout les fonctions utilitaires pures et les modules de données.

### 3.2 Lignes par fichier

Commandes exactes : `find src electron -type f \( -name '*.js' -o -name '*.jsx' -o -name '*.cjs' -o -name '*.css' \) -print0 | sort -z | xargs -0 wc -l` et `wc -l package.json vite.config.js eslint.config.js postcss.config.js tailwind.config.js index.html`. `src/` contient 28 fichiers et 8 594 lignes physiques; avec `electron/main.cjs`, total 8 650 lignes.

| Fichier                                     | Lignes | Fichier                                           | Lignes |
| ------------------------------------------- | -----: | ------------------------------------------------- | -----: |
| `src/App.jsx`                               |  1 681 | `src/components/drawers/CosmeticsDrawer.jsx`      |    373 |
| `src/components/drawers/MenuDrawer.jsx`     |    320 | Ancien `MenuDrawer_old.jsx` (supprimé, DEBT-08)   |    262 |
| `src/components/drawers/SettingsDrawer.jsx` |    118 | `src/components/modals/BugReportModal.jsx`        |     21 |
| `src/components/modals/ResetModal.jsx`      |    121 | `src/components/PhantomEvent.jsx`                 |    150 |
| `src/components/profile/ProfileCard.jsx`    |    212 | `src/components/skills/SkillCard.jsx`             |  1 111 |
| `src/components/ui/AchievementToast.jsx`    |     74 | `src/components/ui/GlobalStyles.jsx`              |  1 302 |
| `src/components/ui/MobWithAura.jsx`         |     65 | `src/components/ui/ParentalVerificationModal.jsx` |    132 |
| `src/components/ui/PixelHeart.jsx`          |     98 | `src/components/ui/SafeImage.jsx`                 |     25 |
| `src/constants/achievements.js`             |    345 | `src/constants/assets.js`                         |     37 |
| `src/constants/gameData.jsx`                |    723 | `src/index.css`                                   |     54 |
| `src/main.jsx`                              |     10 | `src/utils/achievementUtils.js`                   |    217 |
| `src/utils/achievementUtils.test.js`        |    138 | `src/utils/gameUtils.js`                          |    382 |
| `src/utils/gameUtils.test.js`               |    271 | `src/utils/mobDisplayUtils.js`                    |     42 |
| `src/utils/mobDisplayUtils.test.js`         |     25 | `src/utils/soundManager.js`                       |    285 |
| `electron/main.cjs`                         |     56 |                                                   |        |

Fichiers de configuration/manifest supplémentaires : `package.json` 100 lignes, `vite.config.js` 33, `eslint.config.js` 25, `postcss.config.js` 6, `tailwind.config.js` 43, `index.html` 13. Le lockfile fait 8 270 lignes.

### 3.3 Dépendances npm

**Commandes :** `npm audit`; `npm ls --depth=0`; `npm dedupe --dry-run`; lecture croisée des imports `src/`, configurations et scripts npm. `depcheck` n'est pas installé et aucun outil n'a été ajouté pour cet audit.

- Dépendances directes mesurées avant DEBT-11 : **23** (3 `dependencies`, 20 `devDependencies`; l'ancien décompte de cette section indiquait 21). Les trois runtime (`react`, `react-dom`, `lucide-react`) sont importées par l'application. Les dépendances de build, lint, test, couverture, formatage et métriques sont en `devDependencies`; `electron` est utilisé par le lanceur et les scripts, `electron-builder` par le script et la configuration de packaging.
- Les configurations confirment l'usage de `@vitejs/plugin-react`, `@tailwindcss/postcss`, `autoprefixer`, `postcss`, des plugins ESLint, Vitest, `@vitest/coverage-v8`, jscpd, Prettier, Electron et electron-builder.
- `@types/react` et `@types/react-dom` ne sont consommés par aucune source `.ts/.tsx`, aucun JSDoc `@type`, aucun `jsconfig.json` et aucune configuration `.vscode/`; leur seul consommateur déclaré, Testing Library, les définit comme pairs optionnels. Ils ont été retirés du manifeste et du lockfile.
- Le lockfile mesuré avant DEBT-11 contient **647 entrées `node_modules/`, 548 noms de paquets et 47 familles avec plusieurs versions** (l'ancien relevé indiquait 609 / 513 / 46). Les versions multiples ne sont pas toutes redondantes : plusieurs respectent des plages majeures incompatibles ou correspondent aux binaires natifs de Lightning CSS. Le dry-run proposait `ci-info` (4.5.0 → 4.3.1), ainsi que deux mises à jour patch de dépendances de test; seules les modifications de déduplication de `ci-info` ont été conservées.
- `npm audit` ne signale aucune vulnérabilité. Les avis de dépréciation transitifs précédemment vus (`glob`, `rimraf`, `inflight`, `boolean`) ne sont pas des vulnérabilités et aucun override global n'est justifié par cette mesure.

| Catégorie           | Paquets directs                                                                                           | Usage / classement                                                                               |
| ------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Runtime             | `react`, `react-dom`, `lucide-react`                                                                      | Importés par l'application; classement `dependencies` cohérent.                                  |
| Build et CSS        | `@vitejs/plugin-react`, `@tailwindcss/postcss`, `autoprefixer`, `postcss`, `vite` (`rolldown-vite@7.2.5`) | Configurations Vite/PostCSS/Tailwind et scripts de build; classement `devDependencies` cohérent. |
| Electron            | `electron`, `electron-builder`                                                                            | Lanceur/app de bureau et script `electron:build`; classement `devDependencies` cohérent.         |
| Lint                | `@eslint/js`, `eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`             | Importés/référencés par `eslint.config.js`; classement `devDependencies` cohérent.               |
| Tests et couverture | `vitest`, `@vitest/coverage-v8`                                                                           | Scripts npm, tests et configuration de couverture; classement `devDependencies` cohérent.        |
| Qualité             | `prettier`, `jscpd`                                                                                       | Scripts de format et métriques; classement `devDependencies` cohérent.                           |
| Types retirés       | `@types/react`, `@types/react-dom`                                                                        | Aucun usage TS/TSX, JSDoc ou éditeur configuré; pairs optionnels de Testing Library.             |

Exemples de familles multi-version du lockfile : `minimatch` (3/5/11, versions utilisées par des branches de dépendances différentes et overrides ciblés), `semver` (5/6/7), `fs-extra` (7 à 11) et `lightningcss` (1.30/1.33, avec variantes natives). Ces répétitions ne prouvent pas à elles seules une dépendance inutile; seul `ci-info` ressort comme candidat concret du dry-run.

### 3.4 Complexité cyclomatique

Outil : ESLint `complexity` (seuil 10), `npm run metrics:complexity`. **14 fonctions** dépassent 10. Les plus complexes :

| Complexité | Emplacement                                                                   |
| ---------: | ----------------------------------------------------------------------------- |
|        107 | `src/components/skills/SkillCard.jsx:97`                                      |
|         31 | `src/App.jsx:134`                                                             |
|         27 | `src/components/drawers/MenuDrawer.jsx:174`                                   |
|         24 | `src/App.jsx:614`                                                             |
|         21 | `src/components/drawers/CosmeticsDrawer.jsx:140`                              |
|         17 | `src/App.jsx:486`                                                             |
|         16 | `src/App.jsx:79`, `src/App.jsx:1523`                                          |
|         15 | `src/components/drawers/CosmeticsDrawer.jsx:268`, `src/utils/gameUtils.js:47` |

### 3.5 Duplication

Outil : jscpd 4.0.5, clones ≥ 50 tokens, tests exclus, `npm run metrics:duplication`.

| Format     | Fichiers analysés | Lignes analysées | Clones | Lignes dupliquées |   Tokens dupliqués |
| ---------- | ----------------: | ---------------: | -----: | ----------------: | -----------------: |
| JavaScript |                19 |            2 425 |      1 |       31 (1,28 %) |       215 (1,11 %) |
| JSX        |                15 |            2 689 |     10 |      175 (6,51 %) |     1 447 (6,17 %) |
| CSS        |                 1 |               53 |      0 |                 0 |                  0 |
| **Total**  |            **35** |        **5 167** | **11** |  **206 (3,99 %)** | **1 662 (3,86 %)** |

Référence historique avant DEBT-08 : clones détectés entre `MenuDrawer.jsx` et `MenuDrawer_old.jsx`, dans trois zones de `CosmeticsDrawer.jsx`, entre les deux modals (`ResetModal.jsx` / `ParentalVerificationModal.jsx`) et dans des blocs de réglages. Les modules ciblés ont depuis été factorisés; voir les mesures après DEBT-08 ci-dessous.

## 4. Matrice de risque initiale (avant correction)

Échelle qualitative : impact et probabilité de 1 (faible) à 3 (fort). Le produit Impact × Probabilité détermine la priorité indicative; il ne représente pas une fréquence observée.

| Dette                                                        | Impact | Probabilité | Produit | Niveau     | Justification                                                                                                    |
| ------------------------------------------------------------ | -----: | ----------: | ------: | ---------- | ---------------------------------------------------------------------------------------------------------------- |
| DEBT-01 — seuils de couverture bloquants                     |      3 |           3 |       9 | **Traité** | Risque initial : couverture sous les seuils et workflow de packaging non reconnu; voir la résolution ci-dessous. |
| DEBT-02 — orchestration concentrée dans `App.jsx`            |      3 |           3 |       9 | **Résolu** | Le composant a été réduit à 472 lignes; les responsabilités extraites sont couvertes par des tests.              |
| DEBT-03 — mini-jeux concentrés dans `SkillCard.jsx`          |      3 |           2 |       6 | **Résolu** | Les règles, timers et vues des six jeux sont séparés et couverts; le composant d'origine fait 138 lignes.        |
| DEBT-04 — persistance et parsing inline                      |      3 |           2 |       6 | **Élevé**  | Les sauvegardes sont persistantes et leur validation/migration est dispersée.                                    |
| DEBT-05 — effets système non isolés / erreurs audio masquées |      2 |           3 |       6 | **Élevé**  | Horloge, aléatoire, timers, audio et microphone varient selon navigateur/périphérique.                           |
| DEBT-06 — rapport de bogue inactif                           |      2 |           2 |       4 | **Résolu** | Le formulaire configurable transmet via multipart ou exporte un bundle local après consentement explicite.       |
| DEBT-07 — styles et données volumineux                       |      2 |           2 |       4 | **Modéré** | Les changements de thème et d'interface sont plus coûteux à relire.                                              |
| DEBT-08 — duplication et ancien drawer                       |      1 |           2 |       2 | **Résolu** | Ancien fichier supprimé après recherche exhaustive; les composants ciblés sont mutualisés et testés.             |
| DEBT-09 — soustraction pouvant produire un négatif           |      2 |           2 |       4 | **Modéré** | Contenu pédagogique incohérent possible, comportement actuel caractérisé.                                        |
| DEBT-10 — vulnérabilités npm/Electron                        |      2 |           1 |       2 | **Résolu** | `npm audit` retourne 0 vulnérabilité après mise à niveau et overrides ciblés.                                    |
| DEBT-11 — optimisation/déduplication npm                     |      1 |           2 |       2 | **Résolu** | Types inutilisés retirés et `ci-info` consolidé après examen du lockfile; aucune version majeure forcée.         |
| DEBT-12 — état et singletons mutables                        |      2 |           2 |       4 | **Modéré** | Concentration des responsabilités et dépendances implicites compliquent l'isolation des tests.                   |

## 5. Plan d’attaque proposé

1. **Rendre la CI réellement verte (DEBT-01, résolu côté dépôt).** Tests ciblés ajoutés et seuils conservés; workflow de packaging replacé. Vérifier manuellement que `quality-gate` est requis dans la règle de protection GitHub.
2. **Sécuriser les sauvegardes sans casser les données (DEBT-04, DEBT-12).** Caractériser le format `localStorage`, couvrir les parseurs, puis isoler validation/versionnement et accès au stockage. Préserver les clés, valeurs et migrations existantes.
3. **Isoler les effets de bord observés (DEBT-05).** Encapsuler progressivement horloge, aléatoire, timers, audio et reconnaissance vocale; remplacer les catches silencieux par un comportement observable sans dégrader l'expérience sonore.
4. **Découper les gros composants (DEBT-02, DEBT-03 et DEBT-07 résolus).** `App.jsx` et `SkillCard.jsx` sont séparés en orchestration, hooks, règles et vues; styles globaux et données sont maintenant découpés sans modifier les contrats publics, la progression, les commandes ou le rendu. Le découpage des données et styles plus petits reste à planifier.
5. **Réduire les coûts de maintenance (DEBT-08 et DEBT-11 résolus).** Les clones ciblés sont factorisés et `MenuDrawer_old.jsx` a été supprimé après vérification de ses références; les types React inutilisés sont retirés et `ci-info` est consolidé sans override supplémentaire ni changement de binaire Electron.
6. **Décisions produit et suivi.** Maintenir le destinataire et le serveur du rapport configurés pour chaque distribution (DEBT-06 résolu); planifier la règle de soustraction séparément (DEBT-09); conserver `npm audit` à 0 (DEBT-10).
7. **Mesurer et transmettre.** Reprendre les mêmes commandes après chaque étape, consigner les résultats et ne déclarer la CI verte qu'après un run réussi.

**Contrats à préserver pendant les travaux :** progression, difficulté et récompenses des compétences; comportement des profils et compatibilité des sauvegardes; parcours et commandes clavier/souris des mini-jeux; prise en charge vocale lorsqu’elle existe et comportement de repli lorsqu’elle n’existe pas; rendu des thèmes et lancement browser/Electron.

## 6. Traitement de DEBT-01 — validation locale et état final

Les nouveaux tests sont des tests de caractérisation; aucun code métier n'a été changé. Le seul hook d'installation ajouté invoque l'installateur officiel Electron 45.5.0, car le paquet publié ne déclare pas de script `postinstall`. Il respecte `ELECTRON_SKIP_BINARY_DOWNLOAD=1` pour le job qualité. Les autorisations `allowScripts` restent limitées à `electron@45.5.0` et `electron-winstaller@5.4.0`.

### Couverture avant / après

| Métrique   |    Avant (43 tests) |      Après (65 tests) | Seuil conservé |
| ---------- | ------------------: | --------------------: | -------------: |
| Lignes     | 16,64 % (282/1 694) | 72,19 % (1 223/1 694) |           24 % |
| Statements | 16,86 % (308/1 826) | 71,46 % (1 305/1 826) |           24 % |
| Fonctions  |    18,68 % (74/396) |     65,90 % (261/396) |           40 % |
| Branches   | 11,60 % (153/1 318) |   66,38 % (875/1 318) |           65 % |

### Couverture des périmètres caractérisés

Les métriques sont celles des fichiers instrumentés par Vitest; le rapport ne sépare pas les fonctions de chargement, de sauvegarde et de profils à l'intérieur de `App.jsx`.

| Périmètre / module                                      |  Lignes | Statements | Fonctions | Branches |
| ------------------------------------------------------- | ------: | ---------: | --------: | -------: |
| Chargement / sauvegarde — `src/App.jsx`                 | 63,98 % |    62,92 % |   54,81 % |  55,88 % |
| Profils — `src/App.jsx` (même module)                   | 63,98 % |    62,92 % |   54,81 % |  55,88 % |
| Combat — `src/App.jsx`                                  | 63,98 % |    62,92 % |   54,81 % |  55,88 % |
| Combat — `src/components/skills/SkillCard.jsx`          | 48,78 % |    47,10 % |   32,78 % |  51,85 % |
| UI — `src/components/ui/`                               | 96,42 % |    96,62 % |   94,73 % |  93,84 % |
| UI — `src/components/drawers/CosmeticsDrawer.jsx`       | 91,89 % |    92,10 % |   90,90 % |  94,25 % |
| UI — `src/components/drawers/MenuDrawer.jsx`            |   100 % |      100 % |     100 % |  97,10 % |
| Profils / UI — `src/components/profile/ProfileCard.jsx` | 96,07 % |    89,65 % |   87,50 % |  81,13 % |
| Audio — `src/utils/soundManager.js`                     |   100 % |      100 % |   81,81 % |  96,15 % |

### Commandes de validation et état GitHub

Exécutées depuis `CodeWashGame/` avec npm 11.4.2 : `npm ci` (641 paquets installés, Electron inclus), `npm audit` (0 vulnérabilité), `npm run lint`, `npm run format:check`, `npm run test:coverage` (6 fichiers, 65 tests, tous seuils atteints), `npm run build` et `npm run metrics:complexity` (0 erreur; avertissements de complexité informatifs). `node_modules/.bin/electron --version` retourne `v45.5.0`. `npm run electron:dev -- --ozone-platform=x11` a construit l'application et maintenu le processus Electron/renderer actif. Le lancement sans option a aussi démarré, avec un avertissement Wayland/Vulkan propre à cet environnement.

L'API GitHub liste `main` comme protégée et ne liste pas de branche `develop`. Le workflow CI couvre toutes les pull requests et les pushs sur `main`; le packaging Windows couvre les pushs `main` et `workflow_dispatch`. Le workflow de packaging est désormais à `.github/workflows/build-exe.yml`, avec `working-directory: CodeWashGame`, Node 22, npm 11.4.2 et les chemins d'artefacts relatifs au dépôt. L'API disponible ne révèle pas les checks obligatoires : une vérification manuelle reste requise dans **Settings > Branches > Branch protection rules** pour confirmer que `quality-gate` bloque bien le merge.

## 7. Traitement de DEBT-02 — découpage d'`App.jsx`

Le découpage est terminé sans changement des règles de progression, des clés/formats `localStorage`, des commandes de mini-jeux, du repli Web Speech API ou du rendu des thèmes. La persistance des profils est regroupée dans `profileStorage.js` et `useProfileState`; les actions profil, combat, progression et parole sont isolées dans des hooks; le HUD, le carrousel et les overlays sont des vues dédiées. Voir [ADR-001](./adr/ADR-001-decouple-app-monolith.md).

### Mesures avant / après

| Mesure                                                            |                                    Avant DEBT-02 |                                    Après DEBT-02 |
| ----------------------------------------------------------------- | -----------------------------------------------: | -----------------------------------------------: |
| `App.jsx` — lignes                                                |                                            1 681 |                                              472 |
| Fonctions d'`App.jsx` avec complexité > 10                        |                                   5 (maximum 31) |                                                0 |
| Couverture `App.jsx` — lignes / statements / fonctions / branches |            63,98 % / 62,92 % / 54,81 % / 55,88 % |              100 % / 96,40 % / 90,90 % / 79,03 % |
| Couverture globale — lignes / statements / fonctions / branches   | 72,19 % / 71,46 % / 65,90 % / 66,38 % (65 tests) | 90,12 % / 89,46 % / 85,42 % / 81,87 % (99 tests) |
| Duplication — clones / lignes / tokens                            |               11 / 206 (3,99 %) / 1 662 (3,86 %) |               14 / 257 (2,76 %) / 1 971 (2,34 %) |

La duplication est mesurée par `npm run metrics:duplication`. Les dénominateurs et l'ensemble des fichiers ont évolué avec le découpage; la commande exclut les `*.test.js` mais inclut les `*.test.jsx`, comme le montre la sortie. À la clôture de DEBT-02, neuf avertissements de complexité restaient dans le dépôt, dont celui de `SkillCard.jsx`, désormais traité par DEBT-03. Après DEBT-03, les sept avertissements restants concernent d'autres composants/utilitaires; aucune fonction d'`App.jsx` ou des modules extraits ne dépasse 10.

### Couverture lignes des modules extraits

| Module                                  | Couverture lignes |
| --------------------------------------- | ----------------: |
| `src/hooks/useSpeechRecognition.js`     |             100 % |
| `src/hooks/useProfileState.js`          |             100 % |
| `src/hooks/useProfileActions.js`        |             100 % |
| `src/hooks/useCombatActions.js`         |             100 % |
| `src/hooks/gameActions.js`              |             100 % |
| `src/utils/profileStorage.js`           |             100 % |
| `src/components/game/GameChrome.jsx`    |             100 % |
| `src/components/game/SkillCarousel.jsx` |             100 % |
| `src/components/game/GameOverlays.jsx`  |             100 % |

La validation finale depuis `CodeWashGame/` passe : `npm test` (15 fichiers, 99 tests), `npm run test:coverage` (seuils d'origine conservés), `npm run lint`, `npm run format:check`, `npm run build`, `npm run metrics:complexity` (avertissements informatifs préexistants uniquement) et `npm run metrics:duplication`. `npm run electron:dev -- --ozone-platform=x11` a démarré le build et le processus Electron, qui est resté actif jusqu'à l'expiration contrôlée du smoke test (30 s).

## 8. Traitement de DEBT-03 — découpage des mini-jeux de `SkillCard`

Le découpage est terminé sans changement des props publiques de `SkillCard`, des règles de progression/scoring, des classes de présentation ni des séquences et délais des six mini-jeux. Les calculs de réponses, les règles mémoire/Simon et les styles de carte sont isolés dans des utilitaires purs; `useSkillCardMiniGames` orchestre états et effets; `useManagedTimers` annule les transitions au changement de combat et au démontage. Les vues des cartes, défis, jeux, contrôles et panneau de combat sont extraites sous `components/skills/`. Voir [ADR-002](./adr/ADR-002-modularize-skillcard-minigames.md).

### Mesures avant / après

| Mesure                                                                  |       Avant DEBT-03 (Pre-wash mesuré) |                                                    Après DEBT-03 |
| ----------------------------------------------------------------------- | ------------------------------------: | ---------------------------------------------------------------: |
| `SkillCard.jsx` — lignes                                                |                                 1 111 |                                                              138 |
| Fonctions de `SkillCard.jsx` avec complexité > 10                       |                         2 (107 et 13) |                                                                0 |
| Couverture `SkillCard.jsx` — lignes / statements / fonctions / branches | 90,90 % / 90,75 % / 85,24 % / 80,13 % |                               94,44 % / 94,44 % / 50 % / 68,75 % |
| Couverture globale — lignes / statements / fonctions / branches         | 94,88 % / 94,04 % / 89,29 % / 84,99 % |                            96,69 % / 95,71 % / 90,72 % / 87,64 % |
| Couverture lignes des nouveaux modules                                  |                                     — | 100 % sur chacun des 19 modules de règles, hooks et présentation |
| Duplication — clones / lignes / tokens                                  |    15 / 263 (2,76 %) / 2 037 (2,35 %) |                               15 / 263 (2,22 %) / 2 037 (1,89 %) |

La consigne de référence indiquait une couverture initiale de `SkillCard.jsx` de 48,78 % lignes, 47,10 % statements, 32,78 % fonctions et 51,85 % branches. Le Pre-wash a d'abord ajouté les tests de caractérisation; juste avant le refactoring, les mesures observées avaient donc déjà atteint les valeurs « Avant DEBT-03 » ci-dessus. Les seuils de couverture et les règles de lint/format n'ont pas été modifiés. Le résultat de `npm run metrics:complexity` ne contient plus d'avertissement pour `SkillCard.jsx` ni pour les modules extraits; sept avertissements préexistants demeurent dans d'autres composants/utilitaires.

### Validation finale

Depuis `CodeWashGame/` : `npm test` (126 tests, 22 fichiers), `npm run test:coverage` (mêmes 126 tests; couverture globale 96,69 % lignes), `npm run lint`, `npm run format:check`, `npm run build`, `npm run metrics:complexity` et `npm run metrics:duplication`. Les contrôles passent; les sept avertissements de complexité restants sont hors périmètre et aucun seuil n'a été abaissé. `timeout 30s npm run electron:dev -- --ozone-platform=x11` a construit le renderer et maintenu le processus Electron actif jusqu'à l'arrêt contrôlé par timeout.

## 9. Traitement de DEBT-04 — stockage et validation des sauvegardes

Les appels directs au stockage sont remplacés par un adaptateur injectable qui journalise explicitement les erreurs d'accès, de sérialisation et de quota. Les clés existantes (`heroSkills_v23_pN`, `heroSkills_v23`, `currentProfile_v1`, `heroProfileNames_v1`, `heroParentStatus_v1`, `borderEffect_pN`, `borderColor_pN` et `phantomEvent_lastSpawn_v1`) ainsi que l'enveloppe JSON `{ skills, theme, stats }` n'ont pas changé. Le chargement accepte toujours les sauvegardes de profil historiques et fusionne les statistiques partielles; les nouvelles validations écartent les données de schéma invalide vers les valeurs par défaut. Les champs inconnus de statistiques et les métadonnées valides partielles restent conservés.

### Mesures avant / après

| Mesure                                                                         |                            Avant DEBT-04 |                         Après DEBT-04 |
| ------------------------------------------------------------------------------ | ---------------------------------------: | ------------------------------------: |
| Appels directs `localStorage.getItem` / `setItem` / `removeItem` en production |                                       22 |       0 (encapsulés par l'adaptateur) |
| Sites `JSON.parse` dispersés en production                                     |                                        8 |       1, centralisé dans l'adaptateur |
| Parseurs non validés hors adaptateur                                           | 8 sites (dont les métadonnées de profil) |                                     0 |
| Couverture globale — lignes / statements / fonctions / branches                |    96,69 % / 95,71 % / 90,72 % / 87,64 % | 96,77 % / 95,88 % / 91,26 % / 88,37 % |
| Couverture lignes / statements de `profileStorage.js`                          |                          100 % / 99,20 % |                     98,29 % / 98,02 % |
| Couverture lignes de `storageAdapter.js`                                       |                                        — |                                 100 % |
| Couverture lignes de `profileRepository.js`                                    |                                        — |                                 100 % |
| Couverture lignes de `profileSchemas.js`                                       |                                        — |                                 100 % |
| Tests / fichiers de test                                                       |                                 126 / 22 |                              164 / 26 |

Le format est figé par des tests de caractérisation des clés et sérialisations exactes, des profils historiques, des données partielles, des JSON corrompus/tronqués, des identifiants hors plage et des échecs de quota. Les seuils de couverture et les configurations de lint/format n'ont pas été modifiés. Les trois nouveaux modules de stockage ont 100 % de couverture lignes, statements, fonctions et branches.

La validation finale depuis `CodeWashGame/` passe : `npm test` et `npm run test:coverage` (164 tests, 26 fichiers), `npm run lint`, `npm run format:check`, `npm run build`, `npm run metrics:complexity` et `npm run metrics:duplication`. Le résultat de complexité conserve sept avertissements préexistants hors périmètre. Le smoke test `timeout 30s npm run electron:dev -- --ozone-platform=x11` a démarré Electron et l'a maintenu actif jusqu'à l'arrêt contrôlé après 30 secondes. Voir [ADR-003](./adr/ADR-003-centralize-storage-and-schema-validation.md).

## 10. Traitement de DEBT-05 — effets système

Les appels d'horloge, d'aléatoire et de timers utilisent des dépendances injectables avec des valeurs système par défaut. Les timers React sont suivis et nettoyés au démontage ou lorsque leur état devient inactif. La fabrique audio et le gestionnaire sont centralisés; les rejets de `play()` sont journalisés et les callbacks d'erreur ne bloquent pas l'interface. L'adaptateur vocal préfère `SpeechRecognition`, puis utilise `webkitSpeechRecognition` en fallback; les redémarrages différés et l'instance active sont nettoyés au démontage.

### Mesures avant / après

| Mesure en production                                                       |                         Avant DEBT-05 |                                                                  Après DEBT-05 |
| -------------------------------------------------------------------------- | ------------------------------------: | -----------------------------------------------------------------------------: |
| Appels `Date.now()` épars                                                  |                                     2 |                                       0 (1 défaut dans l'adaptateur d'horloge) |
| Appels `Math.random()` épars                                               |                                    31 |                                       0 (1 défaut dans l'adaptateur aléatoire) |
| `new Audio()`                                                              |                                    11 |             0 hors gestionnaire (1 fabrique par défaut dans `soundManager.js`) |
| Références directes à `webkitSpeechRecognition`                            |                                     4 |                                         0 hors adaptateur (fallback encapsulé) |
| `.catch(() => {})` silencieux                                              |                                    11 |                                                                              0 |
| Appels globaux `setTimeout()` épars                                        |                                    17 |                                         0 (1 défaut dans le scheduler système) |
| Couverture globale — lignes / statements / fonctions / branches            | 96,77 % / 95,88 % / 91,26 % / 88,37 % |                                          97,29 % / 96,31 % / 94,12 % / 88,96 % |
| Couverture lignes / statements / fonctions / branches des nouveaux modules |                                     — | 100 % chacun : `systemEffects.js`, `speechRecognition.js`, `useAutoDismiss.js` |
| Duplication — clones / lignes / tokens                                     |    15 / 263 (2,22 %) / 2 037 (1,89 %) |                                             15 / 263 (2,10 %) / 2 037 (1,75 %) |
| Tests / fichiers de test                                                   |                              164 / 26 |                                                                       182 / 29 |

Les compteurs « épars » excluent les implémentations système par défaut conservées dans leurs adaptateurs. Les seuils de couverture et les configurations ESLint/Prettier n'ont pas été modifiés. Les quality gates passent; `metrics:complexity` conserve sept avertissements dans des fonctions préexistantes hors périmètre. Le smoke test `timeout 30s npm run electron:dev -- --ozone-platform=x11` a construit l'application et maintenu Electron actif jusqu'à son arrêt contrôlé par timeout. Voir [ADR-004](./adr/ADR-004-isolate-system-side-effects.md).

## 11. Traitement de DEBT-06 — signalement de bogues

Le modal conserve son contrat d'ouverture/fermeture depuis `GameChrome`, mais collecte maintenant une description, des captures et fichiers autorisés, ainsi qu'un aperçu préalable. Les données de sauvegarde et les diagnostics sont optionnels et désactivés par défaut. Les diagnostics sont conservés dans un buffer borné à 50 entrées; les erreurs runtime, de stockage et audio y sont enregistrées sans pile d'appel ni données de profil. Les valeurs ressemblant à des identifiants courants et les paramètres de requête des URL sont masqués dans les messages.

Le destinataire `VITE_BUG_REPORT_CONTACT` et le endpoint `VITE_BUG_REPORT_ENDPOINT` sont configurables à la compilation. Le transport HTTP injectable envoie un `multipart/form-data`; si aucun endpoint n'est configuré ou si le serveur échoue, l'application exporte un JSON local complet. Sans endpoint, le rapport n'est pas présenté comme reçu par un destinataire. Voir [ADR-005](./adr/ADR-005-bug-reporting-transport-and-privacy.md) et la section « Signaler un bogue » du README.

### Mesures avant / après

| Mesure                                                           |                                      Avant DEBT-06 |                                                                                Après DEBT-06 |
| ---------------------------------------------------------------- | -------------------------------------------------: | -------------------------------------------------------------------------------------------: |
| Modal de signalement                                             | 21 lignes, contenu statique, aucune collecte/envoi |                         Formulaire, aperçu, consentements facultatifs, envoi/fallback testés |
| Contact et endpoint configurables                                |                                              Aucun |     `VITE_BUG_REPORT_CONTACT` et `VITE_BUG_REPORT_ENDPOINT`; aucune destination codée en dur |
| Validation des pièces jointes                                    |                                             Aucune |   10 fichiers maximum, 5 Mio par fichier, 15 Mio au total; images/documents/textes autorisés |
| Diagnostics inclus par défaut                                    |              Aucun buffer ou signalement structuré |                                               Non; opt-in séparé, buffer limité à 50 entrées |
| Couverture globale — lignes / statements / fonctions / branches  |              97,29 % / 96,31 % / 94,12 % / 88,96 % |                                                        97,60 % / 96,74 % / 94,87 % / 90,35 % |
| Couverture lignes des nouveaux modules de signalement/diagnostic |                                                  — | 100 % : modal, collecteur, service, validateur, transport HTTP/export, buffer de diagnostics |
| Complexité cyclomatique > 10 dans le nouveau code                |                                                  — |                       0; les sept avertissements mesurés sont préexistants et hors périmètre |
| Tests / fichiers de test                                         |                                           182 / 29 |                                                                                     206 / 34 |

Les seuils globaux et les configurations ESLint/Prettier n'ont pas été modifiés. Les tests couvrent les livraisons multipart et locales, la protection de la vie privée, les limites/type de fichiers, les erreurs de transport/export, l'ouverture/fermeture du modal et l'intégration menu → diagnostic. Le README documente le schéma attendu par le backend; aucun backend n'est fourni par ce dépôt.

### Extension DEBT-06 — réglages protégés et capture explicite

Cette extension complète les mesures historiques ci-dessus sans modifier les seuils CI. Les overrides locaux du contact et de l'endpoint sont validés, persistés via l'adaptateur de stockage, et protégés par vérification parentale. La capture par `getDisplayMedia` exige une action explicite et un consentement du système; son indisponibilité ou son refus donne un message clair. Les images GIF sont rejetées; seul le numéro de profil (slot 1–3), jamais son nom, est ajouté aux métadonnées et à l'aperçu. Ces ajustements complètent les décisions d'origine documentées dans l'ADR-005; voir [ADR-010](./adr/ADR-010-extend-bug-reporting-configuration-and-capture.md).

| Mesure                                          | Avant l'extension                               | Après l'extension                                                              |
| ----------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------ |
| Configuration dans les réglages                 | Variables `VITE_*` intégrées au build seulement | Overrides locaux contact/endpoint accessibles après vérification parentale     |
| Captures                                        | Sélection manuelle; GIF accepté                 | Capture d'écran explicite si disponible; PNG/JPEG/WebP seulement               |
| Identité du profil                              | Aucun slot visible                              | Numéro de slot 1–3 dans l'aperçu et le rapport; aucun nom transmis             |
| Couverture des nouveaux modules                 | —                                               | 100 % lignes pour réglages, stockage de configuration et capture écran         |
| Complexité cyclomatique des nouvelles fonctions | —                                               | 0 nouvelle fonction au-dessus de 10                                            |
| Quality gates / seuils de couverture            | Seuils existants                                | Suite, couverture, lint, format, build et métriques exécutés; seuils inchangés |

## 12. Traitement de DEBT-07 — séparation des styles et données

`GlobalStyles.jsx` injecte maintenant le texte de `GlobalStyles.css` au même emplacement et dans un unique élément `<style>`. Le CSS a été vérifié contre l'AST de l'original : les règles, déclarations, valeurs et leur ordre sont identiques; seules des normalisations de formatage (espaces, guillemets équivalents et casse hexadécimale) diffèrent. Un test de montage vérifie aussi l'empreinte complète du fichier CSS.

`gameData.jsx` reste le point d'entrée de compatibilité et conserve exactement ses 22 exports nommés. Les données sont séparées en modules `.js` par domaine (`assetData`, `difficultyData`, `themeData`, `readingData`, `writingData`, `skillData`); `formatDisplayName` est isolé dans `utils/gameDataUtils.js`. Aucun fichier de données ne contient de JSX.

### Mesures avant / après

| Mesure                                                          |                           Avant DEBT-07 |                                                                        Après DEBT-07 |
| --------------------------------------------------------------- | --------------------------------------: | -----------------------------------------------------------------------------------: |
| Entrée `GlobalStyles.jsx`                                       |       1 302 lignes, CSS en template JSX |                                                          6 lignes, stylesheet séparé |
| Entrée `gameData.jsx`                                           |  723 lignes, données et formateur mêlés |                                                             30 lignes, barrel public |
| Modules de données                                              |           1 fichier `.jsx` monolithique |                                        6 modules `.js` cohésifs, chacun ≤ 200 lignes |
| Stylesheets CSS                                                 |                   CSS mêlé au composant |                          1 stylesheet, 165 règles/noeuds de premier niveau préservés |
| Couverture lignes des nouveaux modules JavaScript               |                                       — | 100 % pour le barrel, les six modules de données, l'utilitaire et `GlobalStyles.jsx` |
| Tests / fichiers de test                                        | 206 / 34 avant tests de caractérisation |                                                                             209 / 36 |
| Couverture globale — lignes / statements / fonctions / branches |   97,60 % / 96,74 % / 94,87 % / 90,35 % |                                                97,71 % / 96,85 % / 95,04 % / 90,47 % |

Les seuils et configurations de qualité n'ont pas été modifiés. `npm run metrics:complexity` conserve sept avertissements préexistants, sans nouvelle fonction au-dessus de 10; `metrics:duplication` relève 15 clones (261 lignes). Voir [ADR-006](./adr/ADR-006-split-global-styles-and-game-data.md).

## 13. Traitement de DEBT-08 — drawers et modals dupliqués

La recherche exhaustive avec `git grep` sur les fichiers suivis et `rg --hidden --no-ignore` sur le dépôt (hors dépendances et sorties générées) n'a trouvé aucune référence d'exécution ou de test à `MenuDrawer_old.jsx`; ses seules références étaient de la documentation. Le fichier a été supprimé dans un commit `chore` autonome, avant les tests et la refactorisation.

Les tests de caractérisation ont été ajoutés avant l'extraction pour figer la sélection des effets, le clic dans le sélecteur de couleur, le focus des champs à slots et la vérification parentale. `BaseModal` mutualise l'overlay, le conteneur, la fermeture et le portail optionnel; `MaskedInputSlots` mutualise le champ invisible et son wrapper. `CosmeticEffectCard` centralise les cartes/états/infobulles répétées, tandis que `AchievementCard` extrait le rendu et la progression détaillés de `MenuDrawer`. Les noms, props, callbacks, textes, classes visuelles, ordre DOM utile et comportements de focus sont préservés.

### Mesures avant / après

| Mesure                                                          |                                                    Avant DEBT-08 |                                                                         Après DEBT-08 |
| --------------------------------------------------------------- | ---------------------------------------------------------------: | ------------------------------------------------------------------------------------: |
| Référence jscpd du registre                                     |          11 clones / 206 lignes (3,99 %) / 1 662 tokens (3,86 %) |         5 clones / 67 lignes (0,49 %) / 452 tokens (0,35 %) avec la commande actuelle |
| Baseline locale de la même commande avant extraction            |          15 clones / 261 lignes (1,85 %) / 2 029 tokens (1,52 %) |                                   5 clones / 67 lignes (0,49 %) / 452 tokens (0,35 %) |
| Clones dans les composants visés                                | Ancien drawer, cartes Cosmetics et structures de modals détectés |           0 clone dans les fichiers visés; les 5 groupes restants sont hors périmètre |
| Complexité `MenuDrawer.jsx`                                     |                                                               27 |                                                 ≤ 10; aucune fonction au-dessus de 10 |
| Complexités `CosmeticsDrawer.jsx`                               |                                                         21 et 15 |                                                 ≤ 10; aucune fonction au-dessus de 10 |
| Couverture lignes `MenuDrawer` / `CosmeticsDrawer`              |                                                  100 % / 91,89 % |                                                                         100 % / 100 % |
| Couverture lignes `ResetModal` / `ParentalVerificationModal`    |                                                96,29 % / 97,43 % |                                                                         100 % / 100 % |
| Couverture lignes des composants ajoutés                        |                                                                — | 100 % pour `BaseModal`, `MaskedInputSlots`, `CosmeticEffectCard` et `AchievementCard` |
| Couverture globale — lignes / statements / fonctions / branches |                            97,71 % / 96,85 % / 95,04 % / 90,47 % |                                                 99,02 % / 98,07 % / 97,16 % / 92,54 % |
| Tests                                                           |                                                              209 |                                                                     209, tous réussis |

La commande `jscpd` actuelle compte davantage de fichiers et inclut certains fichiers de test `.jsx`, contrairement au relevé historique du registre; les deux références avant/après sont donc indiquées. `npm run metrics:complexity` conserve quatre avertissements préexistants hors des drawers factorisés. Les seuils de couverture et les configurations jscpd/ESLint/CI n'ont pas été modifiés. Voir [ADR-007](./adr/ADR-007-share-drawer-and-modal-components.md).

## 14. Traitement de DEBT-09 — soustractions non négatives

La génération d'une soustraction standard tire les deux opérandes de l'intervalle configuré pour le niveau, puis les ordonne de sorte que l'opérande gauche soit toujours supérieur ou égal à celui de droite. Le résultat reste donc un entier non négatif, y compris lorsque `random` renvoie les bornes testées `0` et `0.999999`. Les problèmes PEMDAS et Nightmare restent inchangés. `generateMathProblem` conserve sa signature, l'injection de `random`, la forme `{ type, question, answer }` et les calculs des autres opérateurs. Il ne génère pas de distracteurs; les tests vérifient que la réponse retournée reste cohérente avec l'expression.

Le test `QUIRK` qui figeait `0 - 1 = -1` est remplacé par des tests de limites pour chaque difficulté pouvant produire une soustraction, ainsi qu'une vérification de réponse non négative à tous les niveaux. Un cas confirme aussi le fallback historique vers l'addition pour un opérateur non reconnu. La logique des opérations standard est séparée dans une fonction interne, ce qui ramène la complexité de `generateMathProblem` sous le seuil de 10.

### Mesures avant / après

| Mesure                                                          |                                                Avant DEBT-09 |                                                                                                 Après DEBT-09 |
| --------------------------------------------------------------- | -----------------------------------------------------------: | ------------------------------------------------------------------------------------------------------------: |
| Soustraction générée aux limites aléatoires                     |                                        `0 - 1 = -1` possible |                                  `a >= b`, résultat ≥ 0 pour les niveaux 3–5 et random `0`, `0.5`, `0.999999` |
| Opérations PEMDAS/Nightmare et autres opérateurs                |                                           Contrats existants |                                                Inchangés; les réponses correspondent toujours aux expressions |
| Complexité `generateMathProblem`                                | 15 au registre (13 mesurée par la commande avant changement) |                                                    ≤ 10; aucun avertissement pour le générateur ou son helper |
| Couverture lignes `gameUtils.js`                                |                                                      96,50 % | 99,31 %; toutes les lignes modifiées sont couvertes, une ligne préexistante hors périmètre reste non couverte |
| Couverture globale — lignes / statements / fonctions / branches |                        99,02 % / 98,07 % / 97,16 % / 92,54 % |                                                                         99,20 % / 98,23 % / 97,17 % / 92,61 % |
| Tests / fichiers de test                                        |                                                     209 / 36 |                                                                                        211 / 36, tous réussis |

Les seuils globaux et ciblés de couverture n'ont pas été modifiés. Les autres avertissements de complexité sont préexistants et hors de `generateMathProblem`. Voir [ADR-008](./adr/ADR-008-enforce-non-negative-subtraction.md).

## 15. Traitement de DEBT-11 — dépendances npm et lockfile

L'audit d'usage n'a trouvé ni TypeScript/TSX, ni `jsconfig.json`/`tsconfig.json`, ni configuration `.vscode/`, ni JSDoc React consommant `@types/react` ou `@types/react-dom`. Ces paquets sont des pairs optionnels de Testing Library et ont été retirés; l'application reste en JavaScript. `postcss.config.js` est utilisé par le build et ses plugins `@tailwindcss/postcss` et `autoprefixer` sont déclarés; `postcss` reste une dépendance de développement du pipeline CSS.

`allowScripts` reste strictement limité à `electron@45.5.0` et `electron-winstaller@5.4.0`. `npm approve-scripts --allow-scripts-pending` ne signale aucun paquet en attente et un `npm ci` propre se termine sans avertissement `allow-scripts`. Les avertissements de dépréciation transitifs affichés par npm ne sont pas des vulnérabilités; aucune montée majeure ou override supplémentaire n'a été appliqué.

Le lockfile a été relu après `npm dedupe`: `ci-info@4.3.1` satisfait à la fois la plage d'`electron-builder` et la résolution exacte déjà utilisée par `app-builder-lib`, ce qui élimine le doublon de `ci-info@4.5.0`. Le dry-run proposait aussi `lru-cache` et `undici` à des versions patch plus récentes sous jsdom; ces changements non nécessaires ont été retirés du lockfile. Aucune entrée Electron, aucun binaire natif et aucune autre famille multi-version n'ont été altérés.

### Mesures avant / après

| Mesure                                     |                                                           Avant DEBT-11 |                                                                                    Après DEBT-11 |
| ------------------------------------------ | ----------------------------------------------------------------------: | -----------------------------------------------------------------------------------------------: |
| Dépendances directes                       | 23 (3 runtime + 20 dev; le décompte antérieur du registre indiquait 21) |                                                                          21 (3 runtime + 18 dev) |
| Entrées `node_modules/` dans le lockfile   |                                                                     647 |                                                                                              643 |
| Noms de paquets distincts dans le lockfile |                                                                     548 |                                                                                              545 |
| Familles à versions multiples              |                                                                      47 |                                                                                               46 |
| `ci-info`                                  |                                                          4.5.0 et 4.3.1 |                                                                                     4.3.1 unique |
| Scripts d'installation                     |           Allowlist définie; avertissement vu hors d'un `npm ci` propre | Allowlist limitée à Electron et electron-winstaller; `npm ci` sans avertissement `allow-scripts` |
| `npm audit`                                |                                                         0 vulnérabilité |                                                                                  0 vulnérabilité |

Le décompte du lockfile utilise les identifiants de paquets complets, y compris les noms scoped; les anciennes mesures du registre ne correspondaient pas aux fichiers présents au début de cette tâche. Les seuils de couverture et les configurations ESLint/Prettier n'ont pas été modifiés.

## 16. Traitement de DEBT-12 — état applicatif et singletons

Le contrôleur Electron n'enregistre plus d'événements et ne crée plus de fenêtre à l'import de `electron/main.cjs`. `createAppController(electronDeps)` possède son état de fenêtre et configure le chargement de `dist/index.html`, les options de sécurité et les raccourcis comme auparavant; `main.cjs` ne lance l'application que lorsqu'il est le module principal. La factory audio garde les mêmes exports publics dans `soundManager.js`; l'instance par défaut est assemblée dans `defaultSoundManager.js`, tandis que `createSoundManager` crée des instances indépendantes. `GameStateProvider` transmet l'état de `App` à `GameChrome`, `SkillCarousel` et `GameOverlays`; les props restent acceptées par ces composants pour les montages isolés existants. Voir [ADR-009](./adr/ADR-009-encapsulate-runtime-and-game-state.md).

### Mesures avant / après

| Mesure                                                          |                                                                         Avant DEBT-12 |                                                                                                       Après DEBT-12 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------: | ------------------------------------------------------------------------------------------------------------------: |
| Variables/instances mutables au niveau module ciblées           |                                          2 : instance audio implicite et `mainWindow` |             1 instance audio par défaut explicite dans `defaultSoundManager.js`; 0 état de fenêtre au niveau module |
| État de fenêtre Electron                                        | `mainWindow` au niveau module; import avec enregistrement des événements et démarrage |                                                       État privé à `createAppController`; import sans effet externe |
| Prop drilling entre `App` et les trois vues principales         |                                     Props transmises directement aux trois composants |                                                                  Contexte ciblé injectable; fallback props préservé |
| Tests existants                                                 |                                                                                   211 |                                                                                                                 219 |
| Couverture globale — lignes / statements / fonctions / branches |                                                          99,20 % avant le refactoring |                                                                               99,21 % / 98,30 % / 97,37 % / 92,69 % |
| `App.jsx` — lignes / statements / fonctions / branches          |                                                           100 % de lignes au pre-wash |                                                                                 100 % / 97,04 % / 90,62 % / 79,68 % |
| Gestionnaire audio — lignes / statements / fonctions / branches |                               100 % / 100 % / 81,81 % / 96,15 % sur `soundManager.js` | 100 % / 100 % / 100 % / 93,93 % sur `soundManagerFactory.js`; façade et assemblage à 100 % sur les quatre métriques |
| `electron/main.cjs`                                             |                                          Non instrumenté et sans test de cycle de vie |                                                                     100 % lignes, statements, fonctions et branches |
| `electron/appController.cjs`                                    |                                                                     Module inexistant |                                                                     100 % lignes, statements, fonctions et branches |
| Modules de contexte                                             |                                                                               Absents |                                                                     100 % lignes, statements, fonctions et branches |

`npm test` et `npm run test:coverage` passent avec 219 tests; les seuils existants restent inchangés. ESLint, Prettier, le build et `npm audit` passent (0 vulnérabilité). Les métriques de complexité n'ont aucun échec et signalent trois avertissements (`ProfileCard.jsx`, `MobWithAura.jsx` et `gameUtils.js`); la mesure de duplication s'exécute avec cinq clones détectés. `electron --version` retourne `v45.5.0`. Le smoke test `npm run electron:dev` a construit l'application et le processus Electron est resté actif jusqu'à l'expiration volontaire du délai de 15 secondes; l'environnement a affiché un avertissement Wayland/Vulkan.

## 17. Traitement de DEBT-13, DEBT-14 et DEBT-15 — passe de finition

- **DEBT-13** : `getMobForSkill` délègue le choix du coffre (`getCleaningChest`) et du mob hostile (`getHostileMob`) à deux fonctions. Le comportement est inchangé et couvert par les tests existants de `gameUtils.test.js`. `src/constants/assets.js` est supprimé, car aucune référence n'existe dans `src/` ni dans `electron/`.
- **DEBT-14** : avant de repartir d'un profil neuf, `loadSkills` copie le contenu brut dans `heroSkills_v23_p<N>_corrupted_backup` et prévient dans la console. Une sauvegarde de secours existante n'est jamais écrasée. Le test `QUIRK` correspondant vérifie maintenant la sauvegarde de secours. La procédure de récupération est dans [RUNBOOK.md](RUNBOOK.md).
- **DEBT-15** : `App.integration.test.jsx` fixe ses propres délais (20 s par test, 5 s pour les recherches asynchrones). Les tests unitaires gardent les délais par défaut. Validation : 10 exécutions complètes consécutives, puis 4 exécutions par paires en parallèle (charge doublée), toutes à 371/371.

### Mesures avant / après

| Mesure                                                | Avant                                 | Après                                    |
| ----------------------------------------------------- | ------------------------------------- | ---------------------------------------- |
| Fonctions au-dessus du seuil de complexité (10)       | 3 (max 17, `getMobForSkill`)          | 2 (max 11, `ProfileCard`, `MobWithAura`) |
| Fichiers source sans référence                        | 1 (`assets.js`)                       | 0                                        |
| Sauvegarde illisible                                  | perdue                                | conservée en secours                     |
| Tests                                                 | 365                                   | 371                                      |
| Couverture lignes / statements / fonctions / branches | 99,46 % / 98,78 % / 98,67 % / 94,20 % | 99,49 % / 98,82 % / 98,68 % / 94,26 %    |
| Duplication (jscpd)                                   | 0,18 %                                | 0,18 %                                   |

## 18. Dette résiduelle transmise

Ce qui reste à faire, et pourquoi ce n'est pas fait :

| Sujet                                                                        | État                                                                                                                                                                                                           | Pourquoi                                                                                                                       |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Mission **Themes** (images, mini-jeux, sons par thème, 2 nouveaux thèmes)    | Non traitée. Constat : les cartes de thème non sélectionnées n'affichent pas de nom, et deux effets de bordure s'appellent tous deux « Default » (`default` et `solid-picker`, déjà le cas dans le code reçu). | Mission non retenue parmi les quatre choisies. Point d'entrée : `src/constants/themeData.js`, `CosmeticsDrawer.jsx`.           |
| Reconnaissance vocale dans l'exécutable Electron                             | `webkitSpeechRecognition` renvoie `network` dans Electron. Le contournement manuel existe (« Skip / Manual Success »).                                                                                         | Electron n'embarque pas le service vocal de Google; il faudrait un moteur local ou un service tiers (décision produit).        |
| Questions Trivia en anglais uniquement                                       | Les libellés sont traduits, les questions de l'API et de secours restent en anglais (ADR-014).                                                                                                                 | La validation des réponses repose sur le texte de l'API.                                                                       |
| Serveur de réception des rapports de bug                                     | Non fourni. Le contrat HTTP est documenté dans le README et l'export local fonctionne.                                                                                                                         | Hors du périmètre du dépôt (infrastructure de l'établissement).                                                                |
| Complexité de `ProfileCard` et `MobWithAura`                                 | 11 pour un seuil de 10 (rapport informatif de la CI).                                                                                                                                                          | Dépassement d'un point, faible risque; à traiter lors d'une prochaine modification de ces composants.                          |
| Boutons du bas (Trivia, bug, langue) sous la ligne de flottaison en 1280×800 | Visibles après défilement, mais pas sans défilement sur un écran de 800 px de haut.                                                                                                                            | Mise en page héritée; à revoir avec la mission Themes (dimensions standardisées).                                              |
| Actions GitHub en Node 20                                                    | `actions/checkout@v4`, `setup-node@v4` et `upload-artifact@v4` affichent un avertissement de dépréciation.                                                                                                     | Passer aux versions majeures suivantes quand elles seront publiées depuis au moins deux semaines.                              |
| Nom du paquet npm                                                            | `eliott-rpg-game@0.0.0` dans `package.json`.                                                                                                                                                                   | Renommer changerait le nom technique du paquet; sans impact sur les sauvegardes (le dossier Electron dépend de `productName`). |
