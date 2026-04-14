# Tutoriel : VM Debian Proxmox → Phase de Test → Déploiement VPS

---

## PARTIE 1 — Préparer la VM Debian (Phase de Test)

### Étape 1 — Prérequis système sur la VM

Connecte-toi en SSH à ta VM puis installe les dépendances :

```bash
# Mettre à jour le système
sudo apt update && sudo apt upgrade -y

# Installer Node.js 20 (LTS)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Vérifier les versions
node --version   # doit afficher v20.x.x
npm --version    # doit afficher 10.x.x

# Installer les outils nécessaires
sudo apt install -y git nginx sqlite3 curl wget ufw

# Installer PM2 (gestionnaire de processus Node)
sudo npm install -g pm2
```

---

### Étape 2 — Copier le projet sur la VM

**Option A — Depuis ton Mac via SCP** (le plus simple) :

```bash
# Depuis ton Mac (Terminal local)
scp -r /Users/lijge/Desktop/BRA/WebSite user@IP_VM:/var/www/bra-website
```

**Option B — Via Git** (recommandé pour la suite) :

```bash
# Sur la VM
sudo mkdir -p /var/www
sudo chown -R $USER:$USER /var/www
cd /var/www
git clone <url-de-ton-repo> bra-website
cd bra-website
```

---

### Étape 3 — Installer les dépendances Node.js

```bash
cd /var/www/bra-website
npm install
```

---

### Étape 4 — Configurer le fichier `.env`

```bash
cp .env.example .env
nano .env
```

**Variables minimales pour les tests** :

```env
NODE_ENV=development
PORT=3000
HOST=0.0.0.0

# Base de données SQLite (pas besoin de Postgres en test)
DB_TYPE=sqlite
DB_PATH=./backend/data/bra.db

# Admin panel
ADMIN_USER=admin
ADMIN_PASSWORD=TestPassword123!

# JWT (génère un secret)
JWT_SECRET=ton_secret_jwt_tres_long_minimum_32_caracteres

# IA - désactiver pour les tests si pas d'Ollama
AI_MODE=none

# Email - peut rester vide en test
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
CONTACT_EMAIL=ton@email.fr

# Meta API - mettre tes vraies valeurs si tu veux tester la sync
META_ACCESS_TOKEN=
INSTAGRAM_BUSINESS_ACCOUNT_ID=
FACEBOOK_PAGE_ID=

# Google Maps - optionnel en test
GOOGLE_MAPS_API_KEY=

# Filtrage
FILTER_KEYWORD=PROJET
SYNC_AUTO_ENABLED=false

# Logs
LOG_LEVEL=debug
```

> **Note** : `HOST=0.0.0.0` permet d'accéder au serveur depuis ton réseau local.

---

### Étape 5 — Initialiser la base de données

```bash
cd /var/www/bra-website

# Créer le dossier data si absent
mkdir -p backend/data backend/logs

# Initialiser la DB (migrations)
npm run db:migrate

# Créer l'utilisateur admin
node backend/src/database/setup-admin.js
```

---

### Étape 6 — Lancer le serveur en mode test

```bash
# Mode développement avec auto-reload
npm run dev

# OU avec PM2 (plus stable, gère les crashs)
pm2 start backend/src/server.js --name bra-website --env development
pm2 logs bra-website  # voir les logs en temps réel
pm2 save              # sauvegarder la config PM2
```

**Vérifier que ça tourne :**

```bash
curl http://localhost:3000/health
```

Réponse attendue :
```json
{"status":"ok","uptime":123,"database":"ok"}
```

---

### Étape 7 — Configurer Nginx comme reverse proxy (HTTP en local)

```bash
sudo nano /etc/nginx/sites-available/bra-website
```

Colle cette configuration **simplifiée pour les tests** (HTTP only, pas de SSL) :

```nginx
server {
    listen 80;
    server_name _;   # Accepte toutes les requêtes (IP de ta VM)

    access_log /var/log/nginx/bra_access.log;
    error_log /var/log/nginx/bra_error.log;

    gzip on;
    gzip_types text/plain text/css application/javascript application/json;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Activer le site
sudo ln -s /etc/nginx/sites-available/bra-website /etc/nginx/sites-enabled/

# Désactiver le site par défaut
sudo rm -f /etc/nginx/sites-enabled/default

# Tester la configuration
sudo nginx -t

# Démarrer Nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

---

### Étape 8 — Ouvrir le firewall

```bash
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
sudo ufw status
```

---

### Étape 9 — Accéder au site depuis ton réseau local

Trouve l'IP de ta VM :

```bash
ip addr show | grep "inet " | grep -v 127.0.0.1
```

Depuis ton navigateur (Mac ou autre PC sur le même réseau) :
- Site public : `http://IP_VM`
- Admin panel : `http://IP_VM/admin`
- Health check : `http://IP_VM/health`

---

### Étape 10 — (Optionnel) Installer Ollama pour l'IA locale

```bash
# Installer Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Démarrer le service
sudo systemctl enable ollama
sudo systemctl start ollama

# Télécharger un modèle léger
ollama pull mistral   # ou llama3.1:8b (plus lourd ~5GB)

# Vérifier
curl http://localhost:11434/api/tags
```

Mettre à jour `.env` :
```env
AI_MODE=local
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=mistral
```

---

### Étape 11 — Lancer les tests automatisés

```bash
cd /var/www/bra-website
npm test
```

---

## PARTIE 2 — Migration vers le VPS (Déploiement Définitif)

### Étape 1 — Choisir un VPS et se connecter

Pour ce type d'application Node.js :
- **Minimum** : 1 vCPU, 1GB RAM, 20GB SSD
- **Recommandé** : 2 vCPU, 2GB RAM (pour Ollama en option)
- Fournisseurs : OVH, Scaleway, Hetzner, DigitalOcean

```bash
# Depuis ton Mac
ssh root@IP_VPS
```

---

### Étape 2 — Préparer le VPS (mêmes étapes que la VM)

```bash
# Mettre à jour
apt update && apt upgrade -y

# Installer Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
apt install -y nodejs git nginx sqlite3 curl ufw

# PM2
npm install -g pm2

# Créer un utilisateur dédié (sécurité)
useradd -m -s /bin/bash bra
usermod -aG sudo bra
mkdir -p /var/www
chown bra:bra /var/www
```

---

### Étape 3 — Déployer le code via Git

```bash
# Sur le VPS, en tant qu'utilisateur bra
su - bra
cd /var/www
git clone <url-de-ton-repo> bra-website
cd bra-website
npm install --production
```

---

### Étape 4 — Configurer le `.env` de production

```bash
cp .env.example .env
nano .env
```

**Variables de production** :

```env
NODE_ENV=production
PORT=3000
HOST=localhost           # En prod, Nginx fait le proxy, pas besoin d'exposer

# DB SQLite
DB_TYPE=sqlite
DB_PATH=./backend/data/bra.db

# Admin - CHANGER LE MOT DE PASSE !
ADMIN_USER=admin
ADMIN_PASSWORD=MotDePasseTresSecurise456!

# JWT - NOUVEAU SECRET EN PROD
JWT_SECRET=nouveau_secret_production_different_du_test

# Meta API - tes vraies clés
META_ACCESS_TOKEN=...
INSTAGRAM_BUSINESS_ACCOUNT_ID=...
FACEBOOK_PAGE_ID=...

# IA
AI_MODE=none    # ou local si Ollama installé sur le VPS

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=a.bomtemps@outlook.fr
SMTP_PASSWORD=ton_mot_de_passe_app_gmail
CONTACT_EMAIL=pro.handdevil@gmail.com

# Domaine
SITE_URL=https://batiment-renovation-amenagement.fr

# Google Maps
GOOGLE_MAPS_API_KEY=ta_cle_api

# Sync automatique activée en production
SYNC_AUTO_ENABLED=true
SYNC_CRON_SCHEDULE=0 */6 * * *

# Logs
LOG_LEVEL=info
LOG_FILE=./backend/logs/app.log
```

---

### Étape 5 — Initialiser la base de données

```bash
mkdir -p backend/data backend/logs
npm run db:migrate
node backend/src/database/setup-admin.js
```

---

### Étape 6 — Démarrer avec PM2 (production)

```bash
cd /var/www/bra-website

# Démarrer en production
pm2 start backend/src/server.js --name bra-website --env production

# Activer le démarrage automatique au boot
pm2 startup
# Copier-coller la commande que PM2 affiche (sudo ...)
pm2 save

# Vérifier
pm2 status
pm2 logs bra-website
```

---

### Étape 7 — Configurer Nginx avec SSL (production)

```bash
# Copier le fichier de config du projet
sudo cp /var/www/bra-website/deployment/nginx.conf /etc/nginx/sites-available/bra-website

# Activer
sudo ln -s /etc/nginx/sites-available/bra-website /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Tester la config (avant SSL, les chemins Let's Encrypt n'existent pas encore)
sudo nginx -t
```

---

### Étape 8 — Pointer ton domaine vers le VPS

Chez ton registrar (OVH, Gandi, etc.) :

| Type | Nom | Valeur |
|------|-----|--------|
| A | `@` | `IP_VPS` |
| A | `www` | `IP_VPS` |

Attendre la propagation DNS (5-30 minutes) :

```bash
# Vérifier
dig batiment-renovation-amenagement.fr +short
# Doit afficher l'IP du VPS
```

---

### Étape 9 — Installer le SSL avec Let's Encrypt

```bash
# Installer Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtenir le certificat
sudo certbot --nginx -d batiment-renovation-amenagement.fr -d www.batiment-renovation-amenagement.fr

# Certbot modifie automatiquement la config Nginx
# Tester le renouvellement automatique
sudo certbot renew --dry-run
```

---

### Étape 10 — Vérifier le déploiement final

```bash
# Recharger Nginx
sudo systemctl reload nginx

# Vérifier les services
sudo systemctl status nginx
pm2 status

# Tester les endpoints
curl https://batiment-renovation-amenagement.fr/health
curl https://batiment-renovation-amenagement.fr/api/projects
```

Accéder depuis le navigateur :
- `https://batiment-renovation-amenagement.fr` — Site public
- `https://batiment-renovation-amenagement.fr/admin` — Panel admin

---

## RÉCAPITULATIF DES DIFFÉRENCES VM vs VPS

| Aspect | VM Proxmox (Test) | VPS (Production) |
|--------|-------------------|-----------------|
| `NODE_ENV` | `development` | `production` |
| `HOST` | `0.0.0.0` | `localhost` |
| Nginx | HTTP uniquement | HTTP + HTTPS (SSL) |
| SSL | Non | Oui (Let's Encrypt) |
| `SYNC_AUTO_ENABLED` | `false` | `true` |
| `LOG_LEVEL` | `debug` | `info` |
| `AI_MODE` | `none` | `none` ou `local` |
| Processus | `npm run dev` ou PM2 | PM2 uniquement |
| Domaine | IP locale | Domaine réel |

---

## Workflow de mise à jour (une fois en production)

```bash
# Sur le VPS
cd /var/www/bra-website
git pull                          # Récupérer les nouvelles versions
npm install                       # Mettre à jour les dépendances si besoin
pm2 restart bra-website           # Redémarrer l'application
pm2 logs bra-website --lines 50   # Vérifier qu'il n'y a pas d'erreurs
```

---

## Points d'attention importants

1. **Ne jamais committer le `.env`** — le `.gitignore` l'exclut déjà dans ce projet
2. **Sauvegarder la DB SQLite** régulièrement — mettre en place le cron de backup :
   ```bash
   # Cron tous les jours à 3h
   0 3 * * * cp /var/www/bra-website/backend/data/bra.db /var/backups/bra-$(date +\%Y\%m\%d).db
   ```
3. **Renouveler le token Meta** tous les 60 jours (token long-lived)
4. **Surveiller les logs** avec `pm2 logs` ou `journalctl -u nginx`
