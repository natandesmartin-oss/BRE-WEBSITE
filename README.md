# BRE Website - Bâtiment Rénovation Électricité

Site vitrine one-page ultra moderne avec synchronisation automatique des posts sociaux et résumés IA.

## 🎯 Fonctionnalités

- **Site one-page premium** : Design moderne, sobre et professionnel
- **Synchronisation automatique** : Récupération des posts Instagram, Facebook (et LinkedIn optionnel)
- **Résumés IA** : Génération automatique via Ollama (local) ou APIs externes (OpenAI/Anthropic)
- **Module projets** : Modals interactives avec carousel d'images
- **Admin panel** : Gestion complète (projets, messages, configuration, synchronisation)
- **SEO local optimisé** : JSON-LD, sitemap, robots.txt, meta tags
- **Sécurité** : Helmet, rate limiting, validation, sanitization, CORS
- **Monitoring** : Health checks, logs, métriques Prometheus

## 📁 Structure du projet

```
/
├── backend/
│   ├── src/
│   │   ├── config/           # Configuration centralisée
│   │   ├── controllers/      # Logique métier
│   │   ├── database/         # Base de données (SQLite/Postgres)
│   │   ├── middleware/       # Auth, validation, etc.
│   │   ├── routes/           # Routes API
│   │   ├── services/         # Services (Meta API, IA, sync, email)
│   │   ├── utils/            # Utilitaires (logger, parser)
│   │   └── server.js         # Serveur principal
│   └── data/                 # Base SQLite (généré)
├── frontend/
│   ├── public/               # Site vitrine
│   │   ├── css/
│   │   ├── js/
│   │   ├── images/
│   │   ├── index.html
│   │   ├── robots.txt
│   │   └── sitemap.xml
│   └── admin/                # Panel admin
│       ├── css/
│       ├── js/
│       └── index.html
├── deployment/
│   ├── nginx.conf            # Configuration Nginx
│   ├── bre-website.service   # Service systemd
│   └── ssl-setup.sh          # Script SSL (Let's Encrypt)
├── .env.example              # Variables d'environnement
├── package.json
└── README.md
```

## 🚀 Installation & Configuration

### 1. Prérequis

- **Node.js** >= 18.0.0
- **npm** >= 9.0.0
- **Ollama** (pour résumés IA locaux) - Optionnel mais recommandé
- **Nginx** (pour production)
- **Certbot** (pour SSL)

### 2. Cloner le projet

```bash
cd /var/www
git clone <votre-repo> bre-website
cd bre-website
```

### 3. Installer les dépendances

```bash
npm install
```

### 4. Configuration

Copier `.env.example` vers `.env` et personnaliser :

```bash
cp .env.example .env
nano .env
```

**Variables essentielles :**

```env
# Serveur
NODE_ENV=production
PORT=3000

# Base de données (SQLite par défaut)
DB_TYPE=sqlite
DB_PATH=./backend/data/bre.db

# Admin panel
ADMIN_USER=admin
ADMIN_PASSWORD=VotreMotDePasseSecurisé123!

# Meta Graph API (Instagram + Facebook)
META_ACCESS_TOKEN=votre_token_long_lived
INSTAGRAM_BUSINESS_ACCOUNT_ID=votre_instagram_id
FACEBOOK_PAGE_ID=votre_facebook_page_id

# IA pour résumés (Ollama local par défaut)
AI_MODE=local
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama3.1:8b

# Email (formulaire contact)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=a.bomtemps@outlook.fr
SMTP_PASSWORD=votre_mot_de_passe_app
CONTACT_EMAIL=pro.handdevil@gmail.com

# Google Maps API (pour la carte de zone d'intervention)
GOOGLE_MAPS_API_KEY=votre_cle_api_google_maps

# Mot-clé de filtrage
FILTER_KEYWORD=PROJET

# Synchronisation automatique (toutes les 6h)
SYNC_AUTO_ENABLED=true
SYNC_CRON_SCHEDULE=0 */6 * * *
```

### 5. Obtenir les tokens Meta (Instagram/Facebook)

#### Créer une application Facebook

1. Aller sur https://developers.facebook.com/apps/
2. Créer une nouvelle application (type "Business")
3. Ajouter le produit "Instagram Basic Display" ou "Instagram Graph API"
4. Configurer les permissions :
   - `instagram_basic`
   - `instagram_manage_insights`
   - `pages_read_engagement`
   - `pages_show_list`

#### Obtenir un token long-lived

1. Aller dans **Graph API Explorer** : https://developers.facebook.com/tools/explorer/
2. Sélectionner votre app
3. Générer un token avec les permissions nécessaires
4. **Échanger le token** pour obtenir un token long-lived (60 jours) :

```bash
curl -G \
  -d "grant_type=fb_exchange_token" \
  -d "client_id=VOTRE_APP_ID" \
  -d "client_secret=VOTRE_APP_SECRET" \
  -d "fb_exchange_token=VOTRE_SHORT_LIVED_TOKEN" \
  https://graph.facebook.com/oauth/access_token
```

#### Récupérer l'ID Instagram Business

```bash
curl "https://graph.facebook.com/v18.0/me/accounts?access_token=VOTRE_TOKEN"

# Puis avec le page_id:
curl "https://graph.facebook.com/v18.0/PAGE_ID?fields=instagram_business_account&access_token=VOTRE_TOKEN"
```

**Note** : Les tokens Meta expirent. Prévoyez un renouvellement régulier ou utilisez un webhook.

### 6. Configurer Google Maps API

Le site utilise l'API Google Maps pour afficher la zone d'intervention avec un cercle de 190 km autour d'Auriol.

#### Obtenir une clé API Google Maps

1. Aller sur [Google Cloud Console](https://console.cloud.google.com/)
2. Créer un nouveau projet ou sélectionner un projet existant
3. Activer l'API **Maps JavaScript API** :
   - Menu hamburger → APIs & Services → Library
   - Rechercher "Maps JavaScript API"
   - Cliquer sur "ENABLE"
4. Créer une clé API :
   - APIs & Services → Credentials
   - "+ CREATE CREDENTIALS" → API key
   - Copier la clé générée
5. (Recommandé) Restreindre la clé :
   - Cliquer sur la clé créée
   - Application restrictions : HTTP referrers
   - Ajouter votre domaine : `batiment-renovation-electricite.fr/*`
   - API restrictions : Maps JavaScript API

#### Configurer la clé

1. Dans `.env`, ajouter :
   ```env
   GOOGLE_MAPS_API_KEY=votre_cle_api_google_maps
   ```

2. Dans `frontend/public/index.html`, remplacer `YOUR_GOOGLE_MAPS_API_KEY` par votre clé :
   ```html
   <script async defer src="https://maps.googleapis.com/maps/api/js?key=VOTRE_CLE_API&callback=initMap&language=fr"></script>
   ```

3. Ou laisser tel quel et le système utilisera la variable d'environnement

**Note** : En développement, la carte affichera un message d'erreur si la clé n'est pas configurée, mais le site restera fonctionnel.

### 7. Installer Ollama (IA locale - Recommandé)

#### Installation

```bash
# Ubuntu/Debian
curl -fsSL https://ollama.com/install.sh | sh

# Démarrer le service
sudo systemctl start ollama
sudo systemctl enable ollama
```

#### Télécharger le modèle

```bash
ollama pull llama3.1:8b
# ou
ollama pull mistral
```

#### Vérifier

```bash
curl http://localhost:11434/api/tags
```

**Alternative** : Si vous ne voulez pas utiliser Ollama, configurez `AI_MODE=openai` ou `AI_MODE=anthropic` avec les clés API correspondantes.

### 7. Lancer le serveur

#### Mode développement

```bash
npm run dev
```

#### Mode production

```bash
npm start
```

Le serveur démarre sur `http://localhost:3000`

### 8. Initialiser la base de données

Au premier lancement, la base de données sera créée automatiquement.

Vous pouvez vérifier :

```bash
sqlite3 backend/data/bre.db
.tables
.quit
```

## 🔧 Déploiement sur VPS Linux

### 1. Configuration Nginx

Copier la configuration Nginx :

```bash
sudo cp deployment/nginx.conf /etc/nginx/sites-available/bre-website
sudo ln -s /etc/nginx/sites-available/bre-website /etc/nginx/sites-enabled/
```

Vérifier la configuration :

```bash
sudo nginx -t
```

### 2. Configuration SSL (Let's Encrypt)

Rendre le script exécutable et lancer :

```bash
chmod +x deployment/ssl-setup.sh
sudo ./deployment/ssl-setup.sh
```

### 3. Configuration Systemd

Copier le service :

```bash
sudo cp deployment/bre-website.service /etc/systemd/system/
```

Créer l'utilisateur (si nécessaire) :

```bash
sudo useradd -r -s /bin/false www-data
```

Ajuster les permissions :

```bash
sudo chown -R www-data:www-data /var/www/bre-website
sudo chmod -R 755 /var/www/bre-website
```

Activer et démarrer :

```bash
sudo systemctl daemon-reload
sudo systemctl enable bre-website
sudo systemctl start bre-website
```

Vérifier le statut :

```bash
sudo systemctl status bre-website
```

Voir les logs :

```bash
sudo journalctl -u bre-website -f
```

### 4. Recharger Nginx

```bash
sudo systemctl reload nginx
```

### 5. Tester

Accéder à :
- Site public : https://batiment-renovation-electricite.fr
- Admin panel : https://batiment-renovation-electricite.fr/admin
- Health : https://batiment-renovation-electricite.fr/health

## 🔐 Admin Panel

### Accès

URL : `https://batiment-renovation-electricite.fr/admin`

En développement : `http://localhost:3000/admin`

**Credentials** (configurés dans `.env`) :
- Username : `admin`
- Password : celui défini dans `ADMIN_PASSWORD`

**⚠️ Changez immédiatement le mot de passe par défaut en production !**

### Guide complet

Consultez le guide détaillé : [GUIDE_ADMIN.md](./GUIDE_ADMIN.md)

Ce guide explique :
- Comment se connecter
- Comment gérer les projets
- Comment consulter les messages
- Comment configurer le système
- Comment lancer une synchronisation
- Dépannage

### Fonctionnalités

- **Dashboard** : Vue d'ensemble (stats, santé du système)
- **Projets** : Gérer les projets (éditer titre, lieu, activer/désactiver, supprimer, ajouter manuellement)
- **Messages** : Voir les messages du formulaire de contact
- **Configuration** : Modifier le mot-clé de filtrage, activer/désactiver les plateformes
- **Synchronisation** : Lancer une sync manuelle, voir l'historique

## 📡 API Endpoints

### Publics

- `GET /api/projects` - Liste des projets actifs
- `GET /api/projects/:id` - Détail d'un projet
- `POST /api/contact` - Envoyer un message de contact
- `GET /health` - Health check basique

### Admin (Basic Auth)

- `POST /api/admin/sync` - Lancer une synchronisation
- `GET /api/admin/projects` - Tous les projets
- `PATCH /api/admin/projects/:id` - Modifier un projet
- `DELETE /api/admin/projects/:id` - Supprimer un projet
- `POST /api/admin/projects` - Créer un projet manuel
- `GET /api/admin/config` - Récupérer la configuration
- `PATCH /api/admin/config` - Modifier la configuration
- `GET /api/admin/messages` - Messages de contact
- `GET /api/admin/sync-history` - Historique des synchronisations

## 🧪 Tests

Lancer les tests :

```bash
npm test
```

## 📊 Monitoring

### Health Check

```bash
curl https://batiment-renovation-electricite.fr/health
```

Réponse :
```json
{
  "status": "ok",
  "uptime": 123456,
  "database": "ok",
  "lastSyncAt": "2026-02-15T10:30:00.000Z"
}
```

### Health Check détaillé

```bash
curl https://batiment-renovation-electricite.fr/api/health/detailed
```

### Métriques Prometheus

```bash
curl https://batiment-renovation-electricite.fr/metrics
```

## 🔄 Synchronisation

### Automatique

Configurée via `SYNC_CRON_SCHEDULE` (par défaut toutes les 6h).

### Manuelle

Via l'admin panel ou via API :

```bash
curl -X POST https://batiment-renovation-electricite.fr/api/admin/sync \
  -u admin:votre_mot_de_passe
```

## 🛡️ Sécurité

- **Helmet** : Headers de sécurité (CSP, X-Frame-Options, etc.)
- **Rate Limiting** : Protection contre les abus
- **CORS** : Strict (même domaine uniquement)
- **Validation** : express-validator sur tous les inputs
- **Sanitization** : DOMPurify pour éviter XSS
- **Basic Auth** : Protection de l'admin panel
- **HTTPS** : Obligatoire en production

## 🐛 Dépannage

### Le serveur ne démarre pas

Vérifier les logs :
```bash
sudo journalctl -u bre-website -n 50
```

### Erreur de connexion à la base de données

Vérifier les permissions :
```bash
ls -la backend/data/
sudo chown -R www-data:www-data backend/data/
```

### Ollama non disponible

Vérifier le service :
```bash
sudo systemctl status ollama
curl http://localhost:11434/api/tags
```

Si Ollama ne fonctionne pas, le système utilisera un résumé fallback simple.

### Problème de synchronisation

1. Vérifier les tokens Meta dans `.env`
2. Vérifier les logs : `sudo journalctl -u bre-website -f`
3. Tester manuellement via l'admin panel
4. Vérifier l'historique des syncs dans l'admin

### Images des projets ne s'affichent pas

- Vérifier que les URLs des médias sont valides
- Vérifier la CSP dans Nginx (doit autoriser les images externes)

## 📝 Maintenance

### Rotation des logs

Les logs sont gérés par systemd (journald). Pour configurer la rotation :

```bash
sudo nano /etc/systemd/journald.conf
```

Ajouter :
```
SystemMaxUse=500M
MaxRetentionSec=7day
```

### Mise à jour

```bash
cd /var/www/bre-website
git pull
npm install
sudo systemctl restart bre-website
```

### Sauvegarde de la base de données

```bash
# Backup SQLite
cp backend/data/bre.db backend/data/bre.db.backup-$(date +%Y%m%d)

# Ou avec cron (tous les jours à 3h)
0 3 * * * cp /var/www/bre-website/backend/data/bre.db /var/backups/bra-$(date +\%Y\%m\%d).db
```

## 📄 Pages Légales

Le site inclut des pages légales professionnelles et conformes au RGPD :

- **Mentions Légales** : `/mentions-legales.html`
  - Informations sur l'éditeur
  - Hébergement
  - Propriété intellectuelle
  - Protection des données

- **Politique de Confidentialité** : `/politique-confidentialite.html`
  - Collecte et utilisation des données
  - Droits des utilisateurs (RGPD)
  - Sécurité des données
  - Conservation des données

- **Politique de Cookies** : `/cookies.html`
  - Types de cookies utilisés
  - Finalités
  - Gestion des cookies
  - Paramétrage navigateur

**À faire** : Personnaliser ces pages avec vos informations légales réelles (SIRET, forme juridique, etc.)

## 🎨 Personnalisation

### Couleurs

Les couleurs sont définies dans `frontend/public/css/main.css` :

```css
--color-primary: #0e176a;  /* Bleu BRA */
--color-accent: #b49f40;   /* Or BRA */
```

### Logo

Remplacer `/frontend/public/images/logo.png`

### Images

Ajouter vos images dans `/frontend/public/images/`

## 🚧 TODO / Améliorations futures

- [ ] Upload d'images pour projets manuels
- [ ] Gestion multi-langues (FR/EN)
- [ ] Newsletter
- [ ] Blog intégré
- [ ] Galerie photos avancée
- [ ] Espace client sécurisé

## 📄 Licence

Propriétaire - BRE (Bâtiment Rénovation Électricité)

## 👤 Contact

- **Email** : a.bomtemps@outlook.fr
- **Téléphone** : 06 69 09 71 59
- **Adresse** : 712 Chemin du Pont de Saint Claude, 13390 Auriol

---

**Développé avec ❤️ pour BRA**
