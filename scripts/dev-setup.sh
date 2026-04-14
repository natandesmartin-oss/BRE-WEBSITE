#!/bin/bash

# ========================================
# Script de setup développement local
# BRA Website
# ========================================

set -e

echo "========================================="
echo "Configuration développement BRA Website"
echo "========================================="

# Couleurs
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Vérification Node.js
echo -e "\n${YELLOW}1. Vérification Node.js...${NC}"
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé. Installez Node.js >= 18.0.0"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2)
echo -e "${GREEN}✓ Node.js ${NODE_VERSION} détecté${NC}"

# Installation des dépendances
echo -e "\n${YELLOW}2. Installation des dépendances...${NC}"
npm install
echo -e "${GREEN}✓ Dépendances installées${NC}"

# Configuration .env
echo -e "\n${YELLOW}3. Configuration environnement...${NC}"
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo -e "${GREEN}✓ Fichier .env créé depuis .env.example${NC}"
    echo -e "${YELLOW}⚠️  Pensez à configurer vos variables dans .env${NC}"
else
    echo -e "${GREEN}✓ Fichier .env déjà présent${NC}"
fi

# Création des dossiers
echo -e "\n${YELLOW}4. Création des dossiers...${NC}"
mkdir -p backend/data
mkdir -p backend/logs
mkdir -p frontend/public/images
echo -e "${GREEN}✓ Dossiers créés${NC}"

# Vérification Ollama (optionnel)
echo -e "\n${YELLOW}5. Vérification Ollama (optionnel)...${NC}"
if command -v ollama &> /dev/null; then
    echo -e "${GREEN}✓ Ollama installé${NC}"

    # Vérifier si le modèle est téléchargé
    if ollama list | grep -q "llama3.1:8b"; then
        echo -e "${GREEN}✓ Modèle llama3.1:8b disponible${NC}"
    else
        echo -e "${YELLOW}⚠️  Modèle llama3.1:8b non téléchargé${NC}"
        read -p "Voulez-vous le télécharger maintenant ? (y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            ollama pull llama3.1:8b
            echo -e "${GREEN}✓ Modèle téléchargé${NC}"
        fi
    fi

    # Démarrer Ollama si pas actif
    if ! curl -s http://localhost:11434/api/tags &> /dev/null; then
        echo -e "${YELLOW}⚠️  Ollama n'est pas actif${NC}"
        echo "Démarrez Ollama avec: ollama serve"
    else
        echo -e "${GREEN}✓ Ollama actif${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  Ollama non installé (IA locale désactivée)${NC}"
    echo "Installation: https://ollama.com/download"
fi

# Initialisation base de données
echo -e "\n${YELLOW}6. Initialisation base de données...${NC}"
npm run db:migrate 2>/dev/null || echo -e "${YELLOW}⚠️  Migration manuelle nécessaire au premier démarrage${NC}"

echo ""
echo "========================================="
echo -e "${GREEN}✓ Configuration terminée !${NC}"
echo "========================================="
echo ""
echo "Prochaines étapes:"
echo "  1. Configurer .env avec vos tokens Meta (Instagram/Facebook)"
echo "  2. Lancer le serveur: npm run dev"
echo "  3. Accéder à http://localhost:3000"
echo "  4. Admin panel: http://localhost:3000/admin"
echo ""
echo "Documentation complète: README.md"
echo ""
