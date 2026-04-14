# Changelog

Toutes les modifications notables de ce projet seront documentées dans ce fichier.

Le format est basé sur [Keep a Changelog](https://keepachangelog.com/fr/1.0.0/),
et ce projet adhère au [Semantic Versioning](https://semver.org/lang/fr/).

## [1.0.0] - 2026-02-15

### Ajouté

#### Frontend
- Site vitrine one-page premium avec design moderne
- Navigation sticky avec burger menu mobile accessible
- Section Hero avec CTA
- Section Services (6 services)
- Section Réalisations avec preview des projets
- Section Processus de travail (4 étapes)
- Section Zone d'intervention avec carte Google Maps
- Section À propos
- Section Contact avec formulaire
- Footer complet
- Modal liste des projets avec grille scrollable
- Modal détail projet avec carousel d'images
- Animations au scroll
- Lazy loading des images
- Design responsive mobile-first
- Accessibilité (ARIA, focus trap, navigation clavier)

#### Backend
- Serveur Node.js avec Express
- Base de données SQLite (support Postgres)
- API REST complète (projets, contact, admin)
- Synchronisation automatique des posts Instagram/Facebook
- Support LinkedIn (optionnel)
- Filtrage par mot-clé configurable
- Extraction automatique du titre et du lieu
- Génération de résumés IA via Ollama (local)
- Support OpenAI et Anthropic (optionnel)
- Scheduler cron pour synchronisation automatique
- Service email (formulaire de contact)
- Admin panel complet
- Authentification Basic Auth
- Rate limiting
- Validation et sanitization des inputs
- Logger avec Pino
- Health checks et métriques Prometheus

#### Admin Panel
- Dashboard avec statistiques
- Gestion des projets (CRUD complet)
- Gestion des messages de contact
- Configuration (mot-clé, plateformes, sync auto)
- Synchronisation manuelle
- Historique des synchronisations
- Interface responsive

#### Sécurité
- Helmet avec CSP
- CORS strict
- Validation avec express-validator
- Sanitization avec DOMPurify
- Rate limiting par endpoint
- Logs de toutes les actions critiques

#### SEO
- Meta tags optimisés
- Open Graph et Twitter Cards
- JSON-LD LocalBusiness
- Sitemap.xml
- Robots.txt
- URLs propres

#### Déploiement
- Configuration Nginx avec SSL
- Service systemd
- Script de setup SSL (Let's Encrypt)
- Documentation complète

#### Tests
- Tests unitaires pour textParser
- Configuration Jest

### Documentation
- README complet avec toutes les instructions
- Commentaires dans le code
- Variables d'environnement documentées
- Guide de déploiement VPS

---

## [À venir]

### Prévisions v1.1.0
- Upload d'images pour projets manuels
- Éditeur de texte riche pour projets
- Génération automatique de thumbnails
- Cache côté serveur pour les médias externes

### Prévisions v1.2.0
- Gestion multi-langues (FR/EN)
- Newsletter avec export CSV
- Statistiques de visites

### Prévisions v2.0.0
- Blog intégré avec CMS
- Espace client sécurisé
- Galerie photos avancée avec catégories
- Système de devis en ligne

---

**Note** : Les versions suivantes dépendront des besoins et retours clients.
