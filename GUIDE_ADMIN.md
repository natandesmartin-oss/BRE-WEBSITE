# Guide d'accès au Dashboard Admin BRA

## 🔐 Comment accéder au dashboard admin

### URL d'accès

Une fois le serveur démarré, le dashboard admin est accessible à l'adresse :

```
http://localhost:3000/admin
```

En production :
```
https://batiment-renovation-amenagement.fr/admin
```

### Identifiants de connexion

Le dashboard admin est protégé par une **authentification Basic Auth**.

#### Identifiants par défaut (à modifier !)

- **Nom d'utilisateur** : `admin`
- **Mot de passe** : celui configuré dans `.env` (variable `ADMIN_PASSWORD`)

#### Configuration des identifiants

Les identifiants sont configurés dans le fichier `.env` :

```env
ADMIN_USER=admin
ADMIN_PASSWORD=VotreMotDePasseSecurisé123!
```

**⚠️ IMPORTANT** :
- Changez immédiatement le mot de passe par défaut
- Utilisez un mot de passe fort (minimum 12 caractères, majuscules, minuscules, chiffres, caractères spéciaux)
- Ne partagez jamais ces identifiants

### Première connexion

1. **Démarrer le serveur** :
   ```bash
   npm run dev  # Mode développement
   # ou
   npm start    # Mode production
   ```

2. **Ouvrir le navigateur** et aller sur :
   ```
   http://localhost:3000/admin
   ```

3. **Entrer les identifiants** :
   - Une fenêtre d'authentification s'affichera automatiquement
   - Entrer le nom d'utilisateur et le mot de passe
   - Cliquer sur "Se connecter" ou appuyer sur Entrée

4. **Accès au dashboard** :
   - Vous êtes maintenant connecté au panneau d'administration
   - Le navigateur mémorisera vos identifiants pour cette session

## 📊 Fonctionnalités du Dashboard

### 1. Dashboard (Vue d'ensemble)

La page d'accueil affiche :
- **Statistiques** : Projets actifs, messages non lus, dernière sync, uptime serveur
- **Santé du système** : État de la base de données, APIs sociales, IA, email, scheduler

### 2. Gestion des Projets

#### Voir tous les projets
- Liste complète des projets (actifs et inactifs)
- Informations : titre, plateforme, lieu, date, statut

#### Modifier un projet
1. Cliquer sur **"Modifier"** à côté du projet
2. Modifier les champs souhaités :
   - Titre
   - Lieu
   - Texte original
   - Résumé
   - Statut (actif/inactif)
3. Cliquer sur **"Enregistrer"**

#### Ajouter un projet manuel
1. Cliquer sur **"+ Ajouter un projet manuel"**
2. Remplir le formulaire :
   - Titre (obligatoire)
   - Lieu
   - URL du post (optionnel)
   - Description (le résumé sera généré automatiquement par IA)
3. Cliquer sur **"Créer le projet"**

#### Supprimer un projet
1. Cliquer sur **"Supprimer"** à côté du projet
2. Confirmer la suppression
3. Le projet est définitivement supprimé

#### Activer/Désactiver un projet
- Un projet **actif** est visible sur le site public
- Un projet **inactif** est masqué du site mais conservé en base de données
- Modifier le projet et cocher/décocher "Projet actif"

### 3. Gestion des Messages de Contact

#### Voir les messages
- Liste de tous les messages reçus via le formulaire de contact
- Informations : nom, email, téléphone, message, date
- Les messages **non lus** apparaissent en **gras** avec un fond bleu clair

#### Marquer un message comme lu
1. Cliquer sur **"Marquer lu"** à côté du message
2. Le message passe en statut "Lu"
3. Le compteur de messages non lus se met à jour

#### Répondre à un message
- Cliquer sur l'email du contact pour ouvrir votre client email
- Ou copier l'email et répondre manuellement

### 4. Configuration

#### Modifier le mot-clé de filtrage
1. Aller dans **Configuration**
2. Modifier le champ **"Mot-clé de filtrage"**
3. Par défaut : `PROJET`
4. Les posts contenant ce mot-clé seront importés (case-insensitive)

#### Activer/Désactiver les plateformes sociales
- Cocher/décocher les cases :
  - ✅ Instagram Business
  - ✅ Facebook Page
  - ✅ LinkedIn (si configuré)

#### Activer/Désactiver la synchronisation automatique
- Cocher "Activer la synchronisation automatique"
- La sync se fera selon le cron configuré (par défaut : toutes les 6h)

#### Enregistrer la configuration
- Cliquer sur **"Enregistrer la configuration"**
- Un message de confirmation s'affiche

### 5. Synchronisation

#### Lancer une synchronisation manuelle
1. Aller dans **Synchronisation**
2. Cliquer sur **"Lancer une synchronisation manuelle"**
3. Attendre la fin du processus (peut prendre quelques secondes)
4. Les résultats s'affichent :
   - Posts récupérés
   - Posts filtrés (avec le mot-clé)
   - Insérés (nouveaux)
   - Mis à jour (modifiés)

#### Voir l'historique des synchronisations
- Liste des syncs précédentes avec :
  - Date et heure
  - Plateforme
  - Statut (success/error)
  - Statistiques (récupérés, filtrés, insérés, mis à jour)

## 🔒 Sécurité

### Déconnexion

Pour vous déconnecter :
1. **Fermer le navigateur** : les identifiants ne seront plus mémorisés
2. **Vider le cache** : effacer l'historique et les données de navigation

### Changer le mot de passe

1. Modifier le fichier `.env` :
   ```env
   ADMIN_PASSWORD=NouveauMotDePasseTrèsSecurisé456!
   ```

2. Redémarrer le serveur :
   ```bash
   # Arrêter le serveur (Ctrl+C)
   npm start
   ```

3. À la prochaine connexion, utiliser le nouveau mot de passe

### Bonnes pratiques

- ✅ Utiliser un mot de passe unique et fort
- ✅ Ne pas partager les identifiants
- ✅ Se déconnecter après chaque session (fermer le navigateur)
- ✅ Ne pas accéder à l'admin depuis un réseau public non sécurisé
- ✅ Activer HTTPS en production
- ❌ Ne jamais stocker le mot de passe en clair quelque part

## 🚨 Dépannage

### "Authentification requise" en boucle

**Problème** : Le navigateur demande les identifiants en boucle

**Solutions** :
1. Vérifier que les identifiants sont corrects (vérifier `.env`)
2. Vérifier qu'il n'y a pas d'espaces avant/après le nom d'utilisateur ou mot de passe
3. Essayer avec un autre navigateur
4. Vider le cache du navigateur
5. Redémarrer le serveur

### Mot de passe oublié

**Solution** :
1. Modifier le fichier `.env` avec un nouveau mot de passe
2. Redémarrer le serveur
3. Se connecter avec le nouveau mot de passe

### Impossible d'accéder à /admin

**Solutions** :
1. Vérifier que le serveur est démarré : `npm start`
2. Vérifier l'URL : `http://localhost:3000/admin` (pas `/administrator` ni `/admin/`)
3. Vérifier les logs du serveur pour les erreurs
4. Essayer de redémarrer le serveur

### Dashboard vide ou erreurs

**Solutions** :
1. Vérifier la connexion à la base de données
2. Vérifier les logs du serveur : `sudo journalctl -u bra-website -f`
3. Vérifier que la base de données est bien initialisée
4. Tester l'API directement : `curl http://localhost:3000/health`

## 📱 Accès mobile

Le dashboard admin est **responsive** et s'adapte aux mobiles et tablettes.

Cependant, pour une meilleure expérience, il est recommandé d'utiliser un **ordinateur** pour les tâches d'administration.

## 🆘 Support

En cas de problème ou de question :

- 📧 Email : a.bomtemps@outlook.fr
- 📞 Téléphone : 06 69 09 71 59
- 📖 Documentation complète : README.md

---

**Bon travail ! 🎉**
