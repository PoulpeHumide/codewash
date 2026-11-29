# Architecture — CodeWash (version livrée)

Ce document décrit le système **tel qu'il est aujourd'hui**. La cartographie du code reçu, avant tout nettoyage, reste dans [`DEBT.md` §1](DEBT.md#1-cartographie-de-lapplication). Les raisons de chaque choix sont dans les ADR ([`adr/`](adr/)).

## Vue d'ensemble

```mermaid
flowchart TD
    subgraph Desktop["Electron (electron/)"]
        MAIN["main.cjs<br/>bootstrap()"] --> CTRL["appController.cjs<br/>fenêtre, cycle de vie"]
    end
    CTRL -- "charge dist/index.html" --> ENTRY

    subgraph UI["React (src/)"]
        ENTRY["main.jsx"] --> I18N["I18nProvider<br/>(i18n/)"]
        I18N --> GATE["StartupGate<br/>écran de chargement %"]
        GATE --> APP["App.jsx<br/>orchestration"]
        APP --> CTX["GameStateProvider<br/>(context/)"]
        CTX --> CHROME["GameChrome<br/>boutons, drawers, modals"]
        CTX --> CAROUSEL["SkillCarousel<br/>cartes de compétence"]
        CTX --> OVERLAYS["GameOverlays<br/>victoires, succès"]
        CAROUSEL --> CARD["SkillCard + minigames/"]
        CHROME --> TRIVIA_UI["TriviaGame"]
        CHROME --> BUG_UI["BugReportModal"]
    end

    subgraph Domain["Règles et état (sans I/O)"]
        HOOKS["hooks/<br/>useProfileState, useCombatActions,<br/>useProfileActions, gameActions"]
        RULES["utils/<br/>gameUtils, achievementUtils,<br/>gameProgression, minigames/"]
        REG["constants/gameRegistry<br/>déclaration des jeux"]
        TRIVIA_SVC["services/trivia/<br/>triviaGame, triviaProgression"]
    end

    subgraph IO["Entrées/sorties injectables"]
        STORE["utils/storage/<br/>storageAdapter, profileRepository,<br/>profileSchemas + profileStorage"]
        EFFECTS["utils/systemEffects<br/>horloge, aléatoire, timers"]
        SOUND["utils/soundManager"]
        SPEECH["utils/speechRecognition"]
        API["services/trivia/triviaApi"]
        BUG["utils/bugReport/<br/>collecteur, transport HTTP, capture"]
    end

    APP --> HOOKS
    HOOKS --> RULES
    HOOKS --> REG
    TRIVIA_UI --> TRIVIA_SVC
    HOOKS --> STORE
    APP --> EFFECTS
    CARD --> SOUND
    CARD --> SPEECH
    TRIVIA_SVC --> API
    BUG_UI --> BUG

    STORE --> LS[("localStorage")]
    SOUND --> AUDIO[("HTMLAudioElement")]
    SPEECH --> WSR[("webkitSpeechRecognition")]
    API --> OTDB[("Open Trivia DB")]
    BUG --> ENDPOINT[("Endpoint HTTPS<br/>ou export local")]
```

## Responsabilités

| Couche          | Dossier                                                     | Rôle                                                                                                                     | Règle                                                                         |
| --------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Lanceur bureau  | `electron/`                                                 | Crée la fenêtre et charge le build Vite. `bootstrap()` ne démarre l'application que si `main.cjs` est le point d'entrée. | Aucune logique de jeu.                                                        |
| Démarrage       | `components/startup/`, `utils/startup/`                     | Précharge les ressources critiques et affiche le pourcentage restant.                                                    | Les panneaux secondaires sont chargés à la demande (`lazy`).                  |
| Interface       | `components/`                                               | Affichage et interactions.                                                                                               | Lit l'état par `useGameState()` ; ne touche ni au stockage ni au réseau.      |
| État et actions | `hooks/`, `context/`                                        | État des profils, combats, actions de jeu.                                                                               | Reçoit horloge, aléatoire et timers en paramètres.                            |
| Règles          | `utils/` (hors I/O), `utils/minigames/`, `services/trivia/` | Calculs purs : XP, niveaux, mobs, succès, règles des mini-jeux et du Trivia.                                             | Fonctions pures testées dans Node.                                            |
| Données         | `constants/`                                                | Compétences, thèmes, succès, assets, **registre des jeux**.                                                              | Un nouveau jeu se déclare dans `gameRegistry.js` ([guide](ADDING_A_GAME.md)). |
| Traduction      | `i18n/`                                                     | Dictionnaires `locales/*.js`, liste `languages.js`, `useTranslation()`.                                                  | Aucun texte en dur dans les composants ([guide](ADDING_A_LANGUAGE.md)).       |
| Entrées/sorties | `utils/storage/`, `utils/bugReport/`, `utils/*Manager*`     | `localStorage`, audio, micro, réseau, capture d'écran.                                                                   | Toujours derrière un adaptateur injectable : les tests passent un faux.       |

## Où vit l'état

| Donnée                              | Où                              | Persistance                                                         |
| ----------------------------------- | ------------------------------- | ------------------------------------------------------------------- |
| Profil courant, noms, statut parent | `useProfileState`               | `currentProfile_v1`, `heroProfileNames_v1`, `heroParentStatus_v1`   |
| Compétences, thème, statistiques    | `useProfileState`               | `heroSkills_v23_p<1-3>` (format historique conservé)                |
| Sauvegarde illisible                | —                               | `heroSkills_v23_p<N>_corrupted_backup` (voir [RUNBOOK](RUNBOOK.md)) |
| Langue                              | `I18nProvider`                  | `languagePreference_v1`                                             |
| Réglages de signalement             | `bugReportConfigurationStorage` | `bugReportConfiguration_v1`                                         |
| Combat en cours, panneaux ouverts   | `App.jsx` / `GameChrome`        | Non persisté                                                        |

Les clés de sauvegarde sont un **contrat public** avec les joueurs existants. Ne pas les renommer sans migration (ADR-003).

## Présenter le système en 5 minutes

1. **Lancer** : `cd CodeWashGame && npm ci && npm run dev`. L'écran de chargement affiche un pourcentage, puis le carrousel des compétences apparaît.
2. **Jouer** : sur la carte Math, cliquer sur **CALCULATE!**, taper la réponse et faire `Entrée`. L'XP augmente et la sauvegarde se met à jour dans `localStorage`.
3. **Nouveau jeu** : avec l'icône cerveau (en bas à droite), faire une partie de Trivia. Le score donne de l'XP et peut débloquer un succès.
4. **Langue** : avec l'icône de traduction (en bas à droite), passer en **Español**. Toute l'interface change et le choix est mémorisé.
5. **Signaler un bug** : avec l'icône rouge, remplir le formulaire, ajouter une capture, puis exporter ou envoyer.
6. **Qualité** : `npm run test:coverage` montre 371 tests et environ 99 % de couverture. La CI de chaque PR applique les mêmes seuils.
