# 🚀 Guide de Démarrage Rapide - BRA Website

## ✅ Checklist de configuration

### 1. Installations préalables

- [ ] Node.js >= 18.0.0 installé
- [ ] npm >= 9.0.0 installé
- [ ] (Optionnel) Ollama installé pour l'IA locale

### 2. Configuration du projet

```bash
# Cloner ou se positionner dans le dossier
cd /Users/lijge/Desktop/BRA/WebSite

# Installer les dépendances
npm install

# Copier le fichier d'environnement
cp .env.example .env
```

### 3. Configuration `.env`

Ouvrir `.env` et configurer **au minimum** :

```env
# Serveur
NODE_ENV=development
PORT=3000

# Admin (IMPORTANT : Changer le mot de passe !)
ADMIN_USER=admin
ADMIN_PASSWORD=MotDePasseSecurise123!

# Email de test
CONTACT_EMAIL=pro.handdevil@gmail.com

# Google Maps (Obtenir une clé sur Google Cloud Console)
GOOGLE_MAPS_API_KEY=votre_cle_google_maps
```

### 4. Configuration Google Maps

1. Aller sur https://console.cloud.google.com/
2. Créer un projet
3. Activer "Maps JavaScript API"
4. Créer une clé API
5. Copier la clé dans `.env`
6. Dans `frontend/public/index.html`, remplacer `YOUR_GOOGLE_MAPS_API_KEY` par votre clé (2 endroits)

### 5. Démarrer le serveur

```bash
npm run dev
```

Le serveur démarre sur http://localhost:3000

### 6. Tester le site

- **Site public** : http://localhost:3000
- **Admin panel** : http://localhost:3000/admin
  - Username : `admin`
  - Password : celui configuré dans `.env`

## 🎯 Fonctionnalités clés

### Logo BRA

Le logo a été créé et intégré automatiquement :
- Logo principal : `/images/logo-bra.svg`
- Favicon : `/images/favicon.svg`

### Google Maps

La section "Zone d'intervention" affiche maintenant :
- Une carte Google Maps interactive
- Un cercle de 190 km autour d'Auriol
- Un marqueur sur Auriol avec les informations de contact

### Pages légales

Trois pages légales professionnelles et conformes RGPD :
- Mentions légales : http://localhost:3000/mentions-legales.html
- Politique de confidentialité : http://localhost:3000/politique-confidentialite.html
- Cookies : http://localhost:3000/cookies.html

### Formulaire de contact

Le formulaire envoie maintenant les messages à : **pro.handdevil@gmail.com**

Pour tester :
1. Configurer SMTP dans `.env` :
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=votre_email@gmail.com
   SMTP_PASSWORD=votre_mot_de_passe_app
   ```
2. Remplir le formulaire sur le site
3. Vérifier la réception à pro.handdevil@gmail.com

### Admin Panel

Accès : http://localhost:3000/admin

**Fonctionnalités** :
1. **Dashboard** : Vue d'ensemble (stats, santé du système)
2. **Projets** : Gérer tous les projets (CRUD complet)
3. **Messages** : Voir les messages de contact
4. **Configuration** : Mot-clé, plateformes sociales, sync auto
5. **Synchronisation** : Sync manuelle + historique

**Guide complet** : Voir [GUIDE_ADMIN.md](./GUIDE_ADMIN.md)

## 🔧 Configuration avancée (Optionnel)

### APIs sociales (Instagram/Facebook)

Pour synchroniser les posts automatiquement :

1. Créer une app Facebook : https://developers.facebook.com/apps/
2. Obtenir un token long-lived
3. Configurer dans `.env` :
   ```env
   META_ACCESS_TOKEN=votre_token
   INSTAGRAM_BUSINESS_ACCOUNT_ID=votre_ig_id
   FACEBOOK_PAGE_ID=votre_fb_page_id
   ```

Voir README.md pour plus de détails.

### IA locale (Ollama)

Pour générer des résumés automatiques :

```bash
# Installer Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Télécharger le modèle
ollama pull llama3.1:8b

# Démarrer le service
ollama serve
```

Configurer dans `.env` :
```env
AI_MODE=local
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama3.1:8b
```

### Synchronisation automatique

Dans `.env` :
```env
SYNC_AUTO_ENABLED=true
SYNC_CRON_SCHEDULE=0 */6 * * *  # Toutes les 6 heures
FILTER_KEYWORD=PROJET
```

## 🎨 Personnalisation

### Ajouter vos propres images

Placez vos images dans `/frontend/public/images/` :

- `hero-background.jpg` - Fond de la section hero
- `about-placeholder.jpg` - Photo équipe/fondateur
- `placeholder-project.jpg` - Image par défaut des projets
- `og-image.jpg` - Image pour partages sociaux

### Modifier les couleurs

Dans `frontend/public/css/main.css`, modifier les variables :

```css
--color-primary: #0e176a;  /* Bleu BRA */
--color-accent: #b49f40;   /* Or BRA */
```

## 📋 Checklist avant mise en production

- [ ] Changer `NODE_ENV=production` dans `.env`
- [ ] Changer le mot de passe admin (fort et unique)
- [ ] Configurer les tokens Meta (si sync automatique)
- [ ] Configurer SMTP pour les emails
- [ ] Configurer Google Maps API
- [ ] Compléter les pages légales (SIRET, etc.)
- [ ] Tester le formulaire de contact
- [ ] Tester l'admin panel
- [ ] Ajouter vos propres images
- [ ] Configurer le domaine et SSL

## 🆘 Aide rapide

### Problèmes fréquents

**Le serveur ne démarre pas**
```bash
# Vérifier Node.js
node -v  # Doit être >= 18.0.0

# Réinstaller les dépendances
rm -rf node_modules package-lock.json
npm install
```

**Google Maps ne s'affiche pas**
- Vérifier que la clé API est correcte
- Vérifier que Maps JavaScript API est activée
- Vérifier la console du navigateur pour les erreurs

**Impossible d'accéder à /admin**
- Vérifier que le serveur est démarré
- Vérifier l'URL : `http://localhost:3000/admin`
- Vérifier les identifiants dans `.env`

**Formulaire ne s'envoie pas**
- Vérifier la config SMTP dans `.env`
- Vérifier les logs du serveur
- Tester avec Gmail App Password si Gmail

### Commandes utiles

```bash
# Développement
npm run dev

# Production
npm start

# Tests
npm test

# Migration DB
npm run db:migrate

# Logs (production)
sudo journalctl -u bra-website -f
```

## 📚 Documentation complète

- **README.md** : Documentation technique complète
- **GUIDE_ADMIN.md** : Guide détaillé du dashboard admin
- **DEPLOYMENT_CHECKLIST.md** : Checklist de déploiement production
- **CONTRIBUTING.md** : Guide de contribution au code

## 📞 Contact

- **Email** : a.bomtemps@outlook.fr
- **Téléphone** : 06 69 09 71 59
- **Email test** : pro.handdevil@gmail.com

---

**Bon développement ! 🎉**
