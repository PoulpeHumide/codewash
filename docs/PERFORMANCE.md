# Mesures de performance

## Méthode

Le build de référence est celui du commit de départ de `feat/improve-performance`, reconstruit avec les mêmes dépendances que le build optimisé. Les tailles brutes sont en octets; les tailles gzip ont été calculées avec `node:zlib.gzipSync`.

Les mesures navigateur sont des médianes de trois rechargements dans Chromium avec le même profil de développement. Le premier affichage et le démarrage ont été mesurés dans la fenêtre de test 240 × 794 px. Les interactions ont été mesurées à 1280 × 800 px avec le compteur de commits React installé par le banc de test. Ces nombres servent à comparer les deux versions; ils ne constituent pas un benchmark de production.

## Avant / Après

| Indicateur | Avant | Après | Écart |
| --- | ---: | ---: | ---: |
| HTML initial | 497 B (306 B gzip) | 2 678 B (892 B gzip) | +2 181 B; écran de démarrage statique inclus |
| CSS initial | 63 435 B (11 453 B gzip) | 65 675 B (12 030 B gzip) | +2 240 B |
| JavaScript initial | 404 644 B (116 713 B gzip) | 348 589 B (102 396 B gzip) | −56 055 B (−13,85 %) |
| Total initial HTML + CSS + JavaScript | 468 576 B | 416 942 B | −51 634 B (−11,02 %) |
| First Contentful Paint | 380 ms | 100 ms | −280 ms (−73,68 %) |
| Premier commit React | 282 ms | 240 ms | −42 ms (−14,89 %) |
| Écran de jeu prêt | Sans écran de chargement; FCP à 380 ms | Médiane 392 ms après le début du chargement | Le nouvel indicateur attend la fin de la séquence de démarrage |
| Images dans le DOM au premier affichage | 199 | 8 | −191 (−95,98 %) |
| Images après ouverture du panneau Succès | 199 | 14 | Les éléments du panneau sont chargés à la demande |

Le premier contenu visible est désormais l'écran de démarrage statique, avant l'hydratation React. Le jeu lui-même apparaît après le préchargement et le compte à rebours; le temps jusqu'à cet écran est donc indiqué séparément du FCP et ne doit pas être interprété comme une amélioration de 280 ms du temps de jeu interactif.

Le JavaScript des écrans secondaires ne fait plus partie du bundle initial. Les chunks de l'application produits par le build final sont `MenuDrawer` (8,27 kB), `SettingsDrawer` (11,89 kB), `CosmeticsDrawer` (10,74 kB), `BugReportModal` (15,29 kB), `ResetModal` (2,49 kB) et `BattleGame` (9,35 kB). Ils sont demandés lors de la première ouverture de leur écran.

### Rendus lors des interactions

Les commits sont comptés dans le même banc de test de développement avant et après. Les rendus de `SkillCarousel` sont le nombre de commits où le composant a travaillé; les deux états restent fonctionnellement identiques.

| Interaction | Commits racine avant → après | Rendus `SkillCarousel` avant → après |
| --- | ---: | ---: |
| Survol du bouton du menu | 0 → 0 | 0 → 0 |
| Ouverture du panneau Succès | 1 → 2 | 1 → 0 |
| Fermeture du panneau | 1 → 2 | 1 → 0 |
| Changement de carte | 2 → 2 | 2 → 2 |

Le commit supplémentaire à la première ouverture est attendu: il monte le panneau différé, puis résout son chunk `React.lazy`. Le carrousel mémoïsé ne se rerend plus à l'ouverture ou à la fermeture du panneau.

### Animations

| Élément | Avant | Après |
| --- | --- | --- |
| Panneaux de menu/réglages | 300 ms, transition de translation, courbe `ease-in-out` | 200 ms, translation, `cubic-bezier(0.22, 1, 0.36, 1)` |
| Cartes du carrousel | 500 ms, `transition: all` | 300 ms, `transform`, `opacity` et `filter`, même courbe réactive |
| Barre de progression des succès | 500 ms, transition de toutes les propriétés | 250 ms, transformation uniquement |
| Carte de profil | Toutes propriétés, 150 ms par défaut | `transform` et `opacity`, 150 ms |
| Boutons de la barre d'outils | Toutes propriétés, 150 ms par défaut | Couleurs uniquement, 150 ms |

Les animations décoratives et les animations fonctionnelles existantes sont conservées. Les transitions des éléments les plus actifs ne déclenchent plus de transition générale de propriétés de mise en page.

## Vérifications

- `npm test`: 260 tests réussis.
- `npm run test:coverage`: 99,37 % de couverture globale des lignes; les nouveaux modules de démarrage sont couverts à 100 % en lignes, fonctions et branches.
- `npm run lint`, `npm run format:check`, `npm run build`, `npm run metrics:complexity` et `npm run metrics:duplication` sont les quality gates du projet. Les seuils de CI n'ont pas été modifiés.
- `npm run electron:dev` démarre Electron 45.5.0 avec les options de sécurité existantes (`nodeIntegration: false`, `contextIsolation: true`). Le test Linux/Wayland a affiché l'avertissement de compatibilité Vulkan du système, sans empêcher le lancement.
