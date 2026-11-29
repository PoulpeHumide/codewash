# Changelog

Ce fichier résume ce qui a changé entre la version reçue (tag `v0-original`, 18 novembre 2026) et la version livrée.
Le détail de chaque changement se trouve dans les pull requests, dans [`docs/DEBT.md`](docs/DEBT.md) (mesures avant/après) et dans les ADR ([`docs/adr/`](docs/adr/)).

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).

## [Livraison] — 29 novembre 2026

### Ajouté

- **Filet de sécurité** : suite Vitest lancée par une seule commande (`npm run test:coverage`), avec 371 tests, dont des tests de caractérisation des règles du jeu, des sauvegardes `localStorage` et des parcours critiques (combat, profils, Trivia). La couverture des lignes est d'environ 99 %.
- **Intégration continue** (`.github/workflows/ci.yml`), lancée sur chaque PR et chaque push sur `main` : ESLint (analyse statique), Prettier, tests avec seuils de couverture, build, rapport de complexité, et rapport de couverture en artefact. `main` est protégée : le check `quality-gate` est obligatoire et aucun merge n'est possible sur du rouge.
- **Mission « Improve performance »** : écran de démarrage avec pourcentage de temps restant, chargement différé des panneaux secondaires, mesures avant/après dans [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md) (ADR-011).
- **Mission « Bug Reporting »** : formulaire complet (description, captures d'écran, fichiers, diagnostics facultatifs), contact et endpoint configurables par `.env.local` ou dans les réglages protégés, export local du rapport quand il n'y a pas d'endpoint (ADR-005, ADR-010).
- **Mission « New game »** : mini-jeu Trivia branché sur Open Trivia DB, avec un jeu de questions de secours hors ligne (ADR-012).
- **Mission « New game+ »** : Trivia intégré aux niveaux, à l'XP, aux succès et aux récompenses cosmétiques ; registre central des jeux pour en ajouter d'autres ([`docs/ADDING_A_GAME.md`](docs/ADDING_A_GAME.md), ADR-013).
- **Mission « Translation »** : interface en anglais et en espagnol, bouton de langue sur l'écran principal et dans le menu des succès, choix mémorisé ; dictionnaires extensibles sans toucher aux composants ([`docs/ADDING_A_LANGUAGE.md`](docs/ADDING_A_LANGUAGE.md), ADR-014).
- **Documentation de passation** : README (installation, lancement, tests), registre de dette, 14 ADR, [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/RUNBOOK.md`](docs/RUNBOOK.md) et ce changelog.
- **Sauvegarde de secours** : une sauvegarde illisible est copiée dans `heroSkills_v23_p<N>_corrupted_backup` avant d'être remplacée par un profil neuf.

### Modifié

- `App.jsx` (1 492 lignes à la réception) est découpé en hooks, vues et contexte : il fait 576 lignes (DEBT-02, ADR-001).
- Les mini-jeux de `SkillCard` sont séparés en règles, timers et vues (DEBT-03, ADR-002).
- Le stockage est centralisé et les sauvegardes sont validées par schéma (DEBT-04, ADR-003). **Les clés et le format des sauvegardes sont inchangés**, donc les profils existants se chargent toujours.
- L'horloge, l'aléatoire, l'audio, la reconnaissance vocale et Electron sont injectables (DEBT-05, DEBT-12, ADR-004, ADR-009).
- Les styles globaux et les données de jeu sont découpés par domaine (DEBT-07, ADR-006). Les drawers et les modals partagent leurs composants (DEBT-08, ADR-007).
- Mise à jour des dépendances : Electron 39 → 45.5, electron-builder 26.18, Vitest 5. `npm audit` est passé de 36 vulnérabilités à 0 (DEBT-10, DEBT-11).
- Le workflow de packaging Windows est déplacé dans `.github/workflows/build-exe.yml`, où GitHub Actions le détecte enfin.
- Prérequis : Node.js ≥ 22.12 (exigé par Electron 45).

### Corrigé

- Une soustraction pouvait demander `0 - 1 = ?` à de jeunes joueurs. La réponse n'est plus jamais négative (DEBT-09, ADR-008).
- Une métadonnée de profil corrompue (`heroProfileNames_v1`, `heroParentStatus_v1`) empêchait le jeu de démarrer. Le jeu utilise désormais les valeurs par défaut.
- Un `currentProfile_v1` invalide enregistrait la partie sous `heroSkills_v23_pNaN`. Le jeu revient au profil 1.
- Le bouton « Discovered a bug? » n'envoyait rien (DEBT-06).

### Supprimé

- `MenuDrawer_old.jsx` (composant mort, copie de `MenuDrawer.jsx`) et `src/constants/assets.js` (chemins factices importés nulle part).
- Les types React inutilisés dans les dépendances de développement.
