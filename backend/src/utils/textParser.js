/**
 * Utilitaires pour parser et extraire les informations des posts
 */

/**
 * Normalise le texte (accents, casse) pour la recherche
 */
function normalizeText(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ''); // Supprime les accents
}

/**
 * Vérifie si le texte contient le mot-clé (case-insensitive, sans accents)
 */
function containsKeyword(text, keyword) {
  if (!text || !keyword) return false;
  const normalizedText = normalizeText(text);
  const normalizedKeyword = normalizeText(keyword);

  // Cherche le mot-clé seul ou avec # devant
  const patterns = [
    normalizedKeyword,
    `#${normalizedKeyword}`,
    ` ${normalizedKeyword}`,
    `\n${normalizedKeyword}`
  ];

  return patterns.some(pattern => normalizedText.includes(pattern));
}

/**
 * Extrait le titre du post
 * - Si une ligne commence par "PROJET", utilise cette ligne
 * - Sinon retourne null (sera généré par IA ou fallback)
 */
function extractTitle(text, keyword = 'PROJET') {
  if (!text) return null;

  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

  for (const line of lines) {
    const normalized = normalizeText(line);
    const normalizedKeyword = normalizeText(keyword);

    // Cherche une ligne qui commence par le keyword (avec ou sans #)
    if (normalized.startsWith(normalizedKeyword) ||
        normalized.startsWith(`#${normalizedKeyword}`)) {
      // Nettoie la ligne
      return line
        .replace(/^#/g, '')
        .replace(new RegExp(`^${keyword}\\s*:?\\s*`, 'i'), '')
        .trim();
    }
  }

  return null;
}

/**
 * Extrait le lieu du texte
 * Patterns recherchés: "Lieu:", "Ville:", "Chantier:", "@Ville"
 */
function extractLocation(text) {
  if (!text) return null;

  const patterns = [
    /(?:lieu|ville|chantier)\s*:\s*([^\n]+)/i,
    /@([A-Za-zÀ-ÿ\s\-]+)/,
    /\b(?:à|a)\s+([A-Z][a-zà-ÿ]+(?:\s+[A-Z][a-zà-ÿ]+)?)\b/
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const location = match[1].trim();
      // Valide que c'est bien un lieu (pas trop long, pas de caractères bizarres)
      if (location.length > 2 && location.length < 50 && !/[0-9]/.test(location)) {
        return location;
      }
    }
  }

  return null;
}

/**
 * Génère un titre fallback depuis le début du texte
 */
function generateFallbackTitle(text, maxWords = 8) {
  if (!text) return 'Projet BRA';

  const cleaned = text
    .replace(/[#@]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const words = cleaned.split(' ').slice(0, maxWords);
  let title = words.join(' ');

  if (cleaned.split(' ').length > maxWords) {
    title += '...';
  }

  return title || 'Projet BRA';
}

/**
 * Nettoie le texte (supprime URLs, hashtags excessifs, emojis si demandé)
 */
function cleanText(text, options = {}) {
  if (!text) return '';

  let cleaned = text;

  // Supprime les URLs si demandé
  if (options.removeUrls) {
    cleaned = cleaned.replace(/https?:\/\/[^\s]+/g, '');
  }

  // Normalise les espaces
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  return cleaned;
}

/**
 * Tronque le texte intelligemment
 */
function truncateText(text, maxLength = 150) {
  if (!text || text.length <= maxLength) return text;

  const truncated = text.substring(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');

  if (lastSpace > maxLength * 0.8) {
    return truncated.substring(0, lastSpace) + '...';
  }

  return truncated + '...';
}

module.exports = {
  normalizeText,
  containsKeyword,
  extractTitle,
  extractLocation,
  generateFallbackTitle,
  cleanText,
  truncateText
};
