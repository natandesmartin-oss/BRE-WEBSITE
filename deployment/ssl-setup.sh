#!/bin/bash

# ========================================
# Script de configuration SSL avec Let's Encrypt
# Pour BRE Website
# ========================================

set -e

DOMAIN="batiment-renovation-electricite.fr"
EMAIL="a.bomtemps@outlook.fr"

echo "========================================="
echo "Configuration SSL pour $DOMAIN"
echo "========================================="

# Vérifie que le script est exécuté en root
if [ "$EUID" -ne 0 ]; then
  echo "❌ Ce script doit être exécuté en tant que root"
  exit 1
fi

# Installe certbot si nécessaire
if ! command -v certbot &> /dev/null; then
  echo "📦 Installation de certbot..."
  apt-get update
  apt-get install -y certbot python3-certbot-nginx
else
  echo "✓ Certbot déjà installé"
fi

# Créer le dossier pour le challenge ACME
mkdir -p /var/www/certbot

# Obtenir le certificat
echo "🔐 Obtention du certificat SSL..."
certbot certonly \
  --webroot \
  --webroot-path=/var/www/certbot \
  --email "$EMAIL" \
  --agree-tos \
  --no-eff-email \
  -d "$DOMAIN" \
  -d "www.$DOMAIN"

# Configure le renouvellement automatique
echo "⏰ Configuration du renouvellement automatique..."

# Ajoute un cron job pour le renouvellement (tous les jours à 2h du matin)
CRON_CMD="0 2 * * * certbot renew --quiet --post-hook 'systemctl reload nginx'"

# Vérifie si le cron existe déjà
if ! crontab -l 2>/dev/null | grep -q "certbot renew"; then
  (crontab -l 2>/dev/null; echo "$CRON_CMD") | crontab -
  echo "✓ Cron job de renouvellement ajouté"
else
  echo "✓ Cron job de renouvellement déjà configuré"
fi

# Test de renouvellement
echo "🧪 Test du renouvellement..."
certbot renew --dry-run

echo ""
echo "========================================="
echo "✓ SSL configuré avec succès !"
echo "========================================="
echo ""
echo "Certificats installés pour:"
echo "  - $DOMAIN"
echo "  - www.$DOMAIN"
echo ""
echo "Renouvellement automatique configuré."
echo "Les certificats seront renouvelés automatiquement tous les jours à 2h."
echo ""
echo "Prochaine étape: Recharger Nginx"
echo "  sudo systemctl reload nginx"
echo ""
