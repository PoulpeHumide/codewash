# Ajouter une langue

L'interface utilise des dictionnaires déclaratifs dans `CodeWashGame/src/i18n/`. La langue par défaut reste l'anglais (`en`) afin de préserver le comportement historique et les libellés attendus par les tests existants.

## 1. Créer le dictionnaire de locale

Ajoutez `CodeWashGame/src/i18n/locales/<code>.js` en reprenant toutes les clés de `en.js`. Les clés doivent rester identiques; seules les valeurs visibles sont traduites. Gardez en anglais les contenus pédagogiques lorsque la réponse attendue en dépend, sauf si le jeu et ses règles sont adaptés en même temps.

```js
export default {
    'app.title': 'Level Up RPG',
    'menu.title': '...',
    // Reprendre toutes les autres clés de en.js.
};
```

Le test `src/i18n/languages.test.js` vérifie la parité des clés entre les locales enregistrées. `t(key, params)` prend en charge l'interpolation avec `{{param}}` et retombe sur l'anglais lorsqu'une clé manque.

## 2. Enregistrer la langue

Importez le nouveau dictionnaire et ajoutez une entrée dans `CodeWashGame/src/i18n/languages.js` :

```js
import fr from './locales/fr.js';

// Dans LANGUAGES :
{ code: 'fr', label: 'Français', flag: '🇫🇷', messages: fr },
```

Le sélecteur du menu est généré depuis ce registre. La préférence validée est enregistrée via l'adaptateur de stockage existant et `document.documentElement.lang` est synchronisé automatiquement. Aucune modification des composants React n'est nécessaire.

Avant de proposer la traduction, lancez depuis `CodeWashGame/` :

```bash
npm test -- src/i18n
npm run lint
npm run format:check
```
