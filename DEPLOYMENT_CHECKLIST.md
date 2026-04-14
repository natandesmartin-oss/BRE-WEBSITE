# Checklist de Déploiement Production

Liste de vérification pour le déploiement du site BRA en production.

## 📋 Avant le déploiement

### Configuration

- [ ] Fichier `.env` configuré avec toutes les variables de production
- [ ] `NODE_ENV=production` dans `.env`
- [ ] Mot de passe admin fort et unique (`ADMIN_PASSWORD`)
- [ ] `JWT_SECRET` généré de manière sécurisée
- [ ] Tokens Meta (Instagram/Facebook) configurés et valides
- [ ] Configuration SMTP email fonctionnelle
- [ ] Ollama installé et modèle téléchargé (ou API externe configurée)
- [ ] Domaine `SITE_URL` correctement configuré

### Serveur VPS

- [ ] VPS provisionné (Ubuntu 22.04 LTS recommandé)
- [ ] Accès SSH configuré avec clés
- [ ] Firewall configuré (ports 22, 80, 443 ouverts)
- [ ] Nom de domaine pointé vers l'IP du VPS (A record)
- [ ] Serveur à jour : `sudo apt update && sudo apt upgrade`

### Logiciels

- [ ] Node.js >= 18.0.0 installé
- [ ] npm >= 9.0.0 installé
- [ ] Nginx installé
- [ ] Certbot installé (pour SSL)
- [ ] Ollama installé et démarré (si mode local)
- [ ] SQLite3 installé (ou PostgreSQL si utilisé)

## 🚀 Déploiement

### 1. Transfert du code

- [ ] Code transféré vers `/var/www/bra-website`
- [ ] Permissions correctes : `sudo chown -R www-data:www-data /var/www/bra-website`
- [ ] Fichier `.env` copié et configuré
- [ ] Dépendances installées : `npm install --production`

### 2. Base de données

- [ ] Dossier `backend/data` créé
- [ ] Migration exécutée : `npm run db:migrate`
- [ ] Base de données accessible et fonctionnelle
- [ ] Backup automatique configuré (cron)

### 3. SSL / HTTPS

- [ ] Certificat Let's Encrypt obtenu : `sudo ./deployment/ssl-setup.sh`
- [ ] Certificats dans `/etc/letsencrypt/live/`
- [ ] Renouvellement automatique configuré (cron)
- [ ] Test de renouvellement réussi : `sudo certbot renew --dry-run`

### 4. Nginx

- [ ] Configuration copiée dans `/etc/nginx/sites-available/`
- [ ] Lien symbolique créé dans `/etc/nginx/sites-enabled/`
- [ ] Configuration testée : `sudo nginx -t`
- [ ] Nginx rechargé : `sudo systemctl reload nginx`
- [ ] Reverse proxy fonctionnel

### 5. Systemd Service

- [ ] Service copié dans `/etc/systemd/system/bra-website.service`
- [ ] Daemon rechargé : `sudo systemctl daemon-reload`
- [ ] Service activé : `sudo systemctl enable bra-website`
- [ ] Service démarré : `sudo systemctl start bra-website`
- [ ] Statut vérifié : `sudo systemctl status bra-website`
- [ ] Logs propres : `sudo journalctl -u bra-website -n 50`

### 6. Ollama (IA locale)

- [ ] Service Ollama actif : `sudo systemctl status ollama`
- [ ] Modèle téléchargé : `ollama list`
- [ ] Accessible : `curl http://localhost:11434/api/tags`

## ✅ Tests Post-Déploiement

### Tests Fonctionnels

- [ ] Site accessible en HTTPS : https://batiment-renovation-amenagement.fr
- [ ] Redirection HTTP → HTTPS fonctionne
- [ ] Certificat SSL valide (cadenas vert)
- [ ] Toutes les sections s'affichent correctement
- [ ] Navigation mobile (burger menu) fonctionne
- [ ] Formulaire de contact fonctionne
- [ ] Email de contact reçu
- [ ] Modal projets s'ouvre
- [ ] Carousel d'images fonctionne
- [ ] Liens vers réseaux sociaux valides

### Tests Admin

- [ ] Admin accessible : https://batiment-renovation-amenagement.fr/admin
- [ ] Authentification fonctionne
- [ ] Dashboard affiche les bonnes stats
- [ ] Liste des projets affichée
- [ ] Édition d'un projet fonctionne
- [ ] Ajout d'un projet manuel fonctionne
- [ ] Synchronisation manuelle fonctionne
- [ ] Configuration modifiable
- [ ] Messages de contact visibles

### Tests API

- [ ] Health check : `curl https://batiment-renovation-amenagement.fr/health`
- [ ] Liste projets : `curl https://batiment-renovation-amenagement.fr/api/projects`
- [ ] Health détaillé : `curl https://batiment-renovation-amenagement.fr/api/health/detailed`
- [ ] Rate limiting actif (tester avec ab ou siege)

### Tests SEO

- [ ] Google Search Console configuré
- [ ] Sitemap soumis : https://batiment-renovation-amenagement.fr/sitemap.xml
- [ ] Robots.txt accessible : https://batiment-renovation-amenagement.fr/robots.txt
- [ ] Open Graph tags présents (tester sur https://www.opengraph.xyz/)
- [ ] Lighthouse score > 90 (Performance, SEO, Accessibility)
- [ ] JSON-LD valide (tester sur https://search.google.com/test/rich-results)

### Tests de Sécurité

- [ ] Headers de sécurité présents (tester sur https://securityheaders.com/)
  - [ ] Strict-Transport-Security
  - [ ] X-Frame-Options
  - [ ] X-Content-Type-Options
  - [ ] X-XSS-Protection
- [ ] CSP configuré correctement
- [ ] CORS restreint au domaine
- [ ] Rate limiting actif
- [ ] Admin protégé par Basic Auth
- [ ] Pas de secrets exposés dans le code source (view-source)
- [ ] SSL Labs grade A+ : https://www.ssllabs.com/ssltest/

### Tests de Performance

- [ ] Temps de chargement < 3s (PageSpeed Insights)
- [ ] Images optimisées et lazy loaded
- [ ] CSS/JS minifiés
- [ ] Gzip/Brotli activé
- [ ] Cache headers corrects
- [ ] Pas de ressources bloquantes

### Tests Mobile

- [ ] Responsive sur mobile (320px, 375px, 414px)
- [ ] Touch gestures fonctionnent
- [ ] Burger menu accessible
- [ ] Formulaire utilisable sur mobile
- [ ] Modals fonctionnent sur mobile
- [ ] Aucun scroll horizontal

## 🔄 Automatisation

### Cron Jobs

- [ ] Synchronisation automatique configurée (selon `SYNC_CRON_SCHEDULE`)
- [ ] Backup base de données automatique (quotidien à 3h)
- [ ] Renouvellement SSL automatique (quotidien à 2h)
- [ ] Rotation des logs (hebdomadaire)

### Monitoring

- [ ] Logs accessibles : `sudo journalctl -u bra-website -f`
- [ ] Espace disque surveillé
- [ ] Uptime monitoring configuré (optionnel : UptimeRobot)
- [ ] Alertes email configurées (optionnel)

## 📊 Post-Lancement

### Analytics

- [ ] Google Analytics configuré (optionnel)
- [ ] Google Search Console vérifié
- [ ] Suivi des conversions configuré (optionnel)

### SEO

- [ ] Sitemap soumis à Google
- [ ] Sitemap soumis à Bing
- [ ] Profil Google My Business créé et lié
- [ ] Inscription dans annuaires locaux (Pages Jaunes, etc.)

### Communication

- [ ] Client informé du lancement
- [ ] Documentation remise au client
- [ ] Formation admin panel effectuée
- [ ] Support post-lancement planifié

## 🛡️ Sécurité Continue

### Mises à jour

- [ ] Planifier mises à jour mensuelles : `npm update`
- [ ] Surveiller vulnérabilités : `npm audit`
- [ ] Mettre à jour Node.js tous les 6 mois
- [ ] Suivre les mises à jour de sécurité Ubuntu

### Backups

- [ ] Backup automatique quotidien de la DB
- [ ] Backup hebdomadaire du code source
- [ ] Tester la restauration des backups (mensuel)
- [ ] Backups stockés hors serveur (optionnel)

### Surveillance

- [ ] Vérifier les logs d'erreur hebdomadairement
- [ ] Surveiller l'espace disque
- [ ] Vérifier le renouvellement SSL mensuel
- [ ] Tester le formulaire de contact mensuel

## ✅ Validation Finale

- [ ] Tous les tests ci-dessus passent
- [ ] Client a validé le site
- [ ] Documentation complète remise
- [ ] Accès et credentials sécurisés transmis
- [ ] Plan de maintenance défini
- [ ] Contrat de support signé (si applicable)

---

**Date de déploiement** : _______________

**Déployé par** : _______________

**Validé par le client** : _______________

---

🎉 **Félicitations ! Le site BRA est en ligne !** 🎉
