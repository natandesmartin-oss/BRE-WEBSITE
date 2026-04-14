# Guide de Contribution

Merci de contribuer au projet BRA Website ! Ce guide vous aidera à bien démarrer.

## 🚀 Démarrage rapide

1. **Fork le projet** (si applicable)
2. **Cloner** le repository
3. **Installer** les dépendances : `npm install`
4. **Configurer** `.env` depuis `.env.example`
5. **Lancer** en mode dev : `npm run dev`

## 📋 Standards de code

### Style de code

- **JavaScript** : ES6+ avec async/await
- **Indentation** : 2 espaces
- **Quotes** : Simple quotes `'...'` sauf pour JSX
- **Semicolons** : Obligatoires
- **Naming** :
  - Variables/fonctions : `camelCase`
  - Constantes : `UPPER_SNAKE_CASE`
  - Classes : `PascalCase`
  - Fichiers : `camelCase.js` ou `kebab-case.js`

### Commentaires

- Commenter les fonctions complexes
- Utiliser JSDoc pour les fonctions publiques
- Éviter les commentaires évidents

Exemple :
```javascript
/**
 * Récupère les posts depuis Instagram
 * @param {string} keyword - Mot-clé de filtrage
 * @returns {Promise<Array>} Liste des posts filtrés
 */
async function fetchInstagramPosts(keyword) {
  // Implementation...
}
```

### Structure

- Un fichier = une responsabilité
- Fonctions courtes (< 50 lignes idéalement)
- Éviter les dépendances circulaires
- Exporter clairement les fonctions publiques

## 🧪 Tests

Avant de commit :

```bash
npm test
```

Pour ajouter des tests :
- Créer un fichier `*.test.js` dans `/backend/tests/`
- Utiliser Jest
- Viser une couverture > 70%

## 📝 Commits

### Format des messages

Utiliser le format **Conventional Commits** :

```
type(scope): description courte

[Corps du message optionnel]

[Footer optionnel]
```

**Types** :
- `feat`: Nouvelle fonctionnalité
- `fix`: Correction de bug
- `docs`: Documentation seulement
- `style`: Formatage, pas de changement de code
- `refactor`: Refactoring sans changement de fonctionnalité
- `test`: Ajout/modification de tests
- `chore`: Tâches de maintenance (deps, config, etc.)

**Exemples** :
```
feat(api): ajouter endpoint pour filtrer projets par ville
fix(sync): corriger extraction du lieu depuis posts Instagram
docs(readme): mettre à jour instructions de déploiement
refactor(textParser): simplifier la fonction extractTitle
```

## 🔀 Workflow Git

1. **Créer une branche** depuis `main` :
   ```bash
   git checkout -b feat/ma-nouvelle-fonctionnalite
   ```

2. **Développer** et commiter régulièrement

3. **Tester** avant de pusher

4. **Pusher** la branche :
   ```bash
   git push origin feat/ma-nouvelle-fonctionnalite
   ```

5. **Créer une Pull Request** vers `main`

## 🐛 Rapporter un bug

Utiliser les Issues GitHub avec le template suivant :

```markdown
**Description du bug**
Description claire et concise.

**Reproduire**
1. Aller à '...'
2. Cliquer sur '...'
3. Voir l'erreur

**Comportement attendu**
Ce qui devrait se passer.

**Captures d'écran**
Si applicable.

**Environnement**
- OS: [e.g. Ubuntu 22.04]
- Node: [e.g. 18.17.0]
- Navigateur: [e.g. Chrome 120]
```

## ✨ Proposer une fonctionnalité

Utiliser les Issues GitHub avec le template suivant :

```markdown
**Problème à résoudre**
Quel problème cette fonctionnalité résout-elle ?

**Solution proposée**
Comment voulez-vous que ça fonctionne ?

**Alternatives considérées**
Y a-t-il d'autres approches ?

**Contexte additionnel**
Informations supplémentaires.
```

## 🔒 Sécurité

- **Ne jamais commiter** de secrets (tokens, passwords, clés API)
- Utiliser `.env` pour les variables sensibles
- Valider **tous** les inputs utilisateur
- Sanitizer le HTML pour éviter XSS
- Utiliser les requêtes préparées pour éviter SQL injection

## 📦 Dépendances

Avant d'ajouter une nouvelle dépendance :

1. Vérifier qu'elle est **activement maintenue**
2. Vérifier la **licence** (compatible avec le projet)
3. Vérifier les **vulnérabilités** : `npm audit`
4. Documenter **pourquoi** elle est nécessaire

## 🎨 Frontend

### CSS

- Utiliser les **variables CSS** définies dans `:root`
- Préfixer les classes custom avec `bra-` si nécessaire
- Mobile-first : écrire les media queries pour desktop ensuite
- Éviter `!important` sauf cas exceptionnel

### JavaScript

- **Vanilla JS** uniquement (pas de framework)
- Utiliser les fonctions fléchées pour les callbacks
- Préférer `const` et `let` à `var`
- Éviter la pollution du scope global
- Utiliser IIFE pour isoler le code

### Accessibilité

- Toujours inclure `alt` sur les images
- Utiliser les rôles ARIA appropriés
- Tester la navigation au clavier
- Respecter les contrastes WCAG AA minimum

## 🔧 Backend

### API

- RESTful conventions
- Toujours retourner du JSON
- Codes HTTP appropriés :
  - 200 : Succès
  - 201 : Créé
  - 400 : Bad request (validation)
  - 401 : Non authentifié
  - 403 : Non autorisé
  - 404 : Non trouvé
  - 500 : Erreur serveur

### Base de données

- Toujours utiliser des requêtes préparées
- Indexer les colonnes fréquemment recherchées
- Documenter les migrations

### Logs

- Utiliser le logger fourni (Pino)
- Niveaux :
  - `error` : Erreurs critiques
  - `warn` : Avertissements
  - `info` : Informations générales
  - `debug` : Debug (dev seulement)

## 📚 Documentation

- Mettre à jour le README si nécessaire
- Documenter les nouvelles variables d'environnement dans `.env.example`
- Mettre à jour le CHANGELOG

## ✅ Checklist avant Pull Request

- [ ] Le code suit les standards du projet
- [ ] Les tests passent (`npm test`)
- [ ] Pas de warnings ESLint
- [ ] Documentation à jour
- [ ] Commits propres et descriptifs
- [ ] Pas de secrets committés
- [ ] Testé localement en dev ET production

## 🙏 Merci !

Vos contributions rendent ce projet meilleur. Merci de prendre le temps de contribuer correctement !

---

**Questions ?** Contactez l'équipe ou ouvrez une Issue.
