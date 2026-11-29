# Runbook — en cas de panne pendant une journée de classe

Ce document s'adresse à la personne d'astreinte. Chaque fiche décrit le symptôme, la vérification à faire, puis l'action à mener. Commencez toujours par la fiche qui correspond à ce que vous voyez à l'écran.

## Avant tout : ouvrir la console

| Version                                        | Comment                                                                                                                                                                                                                                                   |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Navigateur (`npm run dev` ou build servi)      | `F12`, puis les onglets **Console** et **Application → Local Storage**.                                                                                                                                                                                   |
| Exécutable Windows (`LevelUpRPG-Portable.exe`) | Les outils de développement sont désactivés dans l'exécutable. Lancez la même version depuis le dépôt avec `cd CodeWashGame && npm ci && npm run electron:dev`. Elle utilise le même dossier de données (`%APPDATA%\Level Up RPG`) et `F12` y fonctionne. |

Les messages du jeu commencent par `Failed to parse…`, `Invalid…` ou `Unreadable save kept in…`. Ils indiquent quelle donnée pose problème.

## 1. Le jeu reste sur un écran noir ou sur « Starting your game »

1. Regardez la console. S'il y a une erreur JavaScript, capturez-la avec le bouton de signalement (fiche 7) ou par une capture d'écran.
2. Rechargez la page avec `Ctrl+R`. Dans l'exécutable, fermez-le puis relancez-le.
3. Si le problème persiste sur un seul poste, c'est probablement une donnée locale. Passez à la fiche 2.
4. S'il persiste sur tous les postes, c'est la version installée. Revenez à l'exécutable précédent (fiche 8).

## 2. La progression d'un enfant a disparu

Une sauvegarde illisible est **mise de côté**, pas effacée. Le jeu repart alors d'un profil neuf.

1. Dans **Application → Local Storage**, cherchez `heroSkills_v23_p<N>_corrupted_backup`, où `<N>` est le numéro du profil (1 à 3).
2. Si la clé existe, copiez sa valeur dans un fichier texte **avant toute autre action**.
3. Si le contenu est réparable (une accolade manquante, par exemple), corrigez-le, collez-le dans `heroSkills_v23_p<N>`, puis supprimez la clé `_corrupted_backup` et rechargez la page.
4. Si le contenu n'est pas réparable, joignez le fichier à un rapport de bug pour l'équipe de développement.

Le jeu ne remplace jamais une sauvegarde de secours déjà présente. Pensez à la supprimer une fois le problème traité, pour que la prochaine puisse être conservée.

## 3. Mauvais profil, noms ou contrôle parental bizarres

Ces données sont dans `currentProfile_v1` (valeurs `1`, `2` ou `3`), `heroProfileNames_v1` et `heroParentStatus_v1`. Si l'une d'elles est invalide, le jeu affiche un avertissement et utilise les valeurs par défaut (profil 1, « Player 1-3 », contrôle parental désactivé). Supprimez la clé fautive puis rechargez la page.

## 4. Pas de son

1. Vérifiez **Réglages → Audio configuration** : les curseurs musique et effets ne doivent pas être à 0 %.
2. Le navigateur bloque le son tant que l'enfant n'a pas cliqué une première fois dans la page. C'est normal.
3. Vérifiez le volume du poste et la sortie audio choisie.

## 5. Le jeu de lecture n'entend pas l'enfant

- La reconnaissance vocale (`webkitSpeechRecognition`) ne fonctionne que dans **Chrome ou Edge**, avec un accès à Internet. **Elle ne fonctionne pas dans l'exécutable Electron** : la console affiche alors `[Speech Recognition] Error: network`.
- Autorisez le micro quand le navigateur le demande, ou dans les réglages du site.
- Pour ne pas bloquer la séance, le lien **Skip / Manual Success** sous le bouton micro valide le mot à la main.
- Détails : `CodeWashGame/docs/MICROPHONE_FEATURE.md`.

## 6. Trivia affiche « offline questions »

C'est voulu. Quand Open Trivia DB est injoignable ou limite les requêtes, le jeu passe sur ses questions locales. La partie et l'XP fonctionnent normalement. Si ça dure, vérifiez l'accès réseau à `opentdb.com`.

## 7. Le signalement de bug échoue

- Sans endpoint configuré, le jeu **télécharge** un fichier JSON du rapport. Envoyez ce fichier au contact affiché dans la fenêtre.
- Avec un endpoint, une erreur réseau propose le même export local.
- Pour changer le contact ou l'endpoint sur un poste : **Réglages → Bug report delivery**, protégé par la vérification parentale. Pour tous les postes, utilisez `CodeWashGame/.env.local` (voir le README).

## 8. Revenir à la version précédente

1. Chaque merge sur `main` publie une release GitHub contenant `LevelUpRPG-Portable.exe` (workflow `build-exe.yml`).
2. Sur la page **Releases** du dépôt, téléchargez l'exécutable de la release précédente et remplacez celui du poste. Les sauvegardes sont conservées, car elles ne sont pas dans l'exécutable.
3. Signalez la régression avec un rapport de bug et ouvrez une issue qui cite la version fautive.

## 9. Tout remettre à zéro sur un poste

**Réglages → Danger zone → Delete profile progress** efface le profil courant. Pour tout effacer, videz le Local Storage du jeu. Cette action est irréversible : sauvegardez d'abord les clés `heroSkills_v23_p*` si un doute existe.

## Pour l'équipe de développement

- Reproduire en local : `cd CodeWashGame && npm ci && npm run dev`, puis coller dans le Local Storage les clés récupérées sur le poste.
- Avant tout correctif : écrire un test qui reproduit le problème. La CI (`quality-gate`) doit être verte avant le merge.
- Architecture et emplacement de chaque donnée : [ARCHITECTURE.md](ARCHITECTURE.md).
