/**
 * Tests unitaires pour textParser
 */

const {
  normalizeText,
  containsKeyword,
  extractTitle,
  extractLocation,
  generateFallbackTitle,
  truncateText
} = require('../src/utils/textParser');

describe('textParser', () => {
  describe('normalizeText', () => {
    test('normalise les accents', () => {
      expect(normalizeText('Café')).toBe('cafe');
      expect(normalizeText('Éléphant')).toBe('elephant');
    });

    test('met en minuscules', () => {
      expect(normalizeText('PROJET')).toBe('projet');
    });
  });

  describe('containsKeyword', () => {
    test('trouve le mot-clé simple', () => {
      expect(containsKeyword('PROJET rénovation maison', 'PROJET')).toBe(true);
      expect(containsKeyword('Rénovation projet maison', 'PROJET')).toBe(true);
    });

    test('trouve le mot-clé avec hashtag', () => {
      expect(containsKeyword('#PROJET rénovation', 'PROJET')).toBe(true);
    });

    test('insensible à la casse et accents', () => {
      expect(containsKeyword('projet rénovation', 'PROJET')).toBe(true);
      expect(containsKeyword('Projet rénovation', 'projet')).toBe(true);
    });

    test('ne trouve pas si absent', () => {
      expect(containsKeyword('Rénovation maison', 'PROJET')).toBe(false);
    });
  });

  describe('extractTitle', () => {
    test('extrait le titre commençant par PROJET', () => {
      const text = 'PROJET: Rénovation complète\nAutres détails...';
      expect(extractTitle(text, 'PROJET')).toBe('Rénovation complète');
    });

    test('extrait le titre avec #PROJET', () => {
      const text = '#PROJET Maison Auriol\nDétails du projet...';
      const result = extractTitle(text, 'PROJET');
      expect(result).toContain('Maison Auriol');
    });

    test('retourne null si pas de ligne PROJET', () => {
      const text = 'Rénovation d\'une maison\nDétails...';
      expect(extractTitle(text, 'PROJET')).toBe(null);
    });
  });

  describe('extractLocation', () => {
    test('extrait le lieu avec "Lieu:"', () => {
      const text = 'Rénovation\nLieu: Auriol\nAutres infos';
      expect(extractLocation(text)).toBe('Auriol');
    });

    test('extrait le lieu avec "Ville:"', () => {
      const text = 'Projet\nVille: Marseille';
      expect(extractLocation(text)).toBe('Marseille');
    });

    test('extrait le lieu avec pattern "à"', () => {
      const text = 'Rénovation à Aubagne';
      const result = extractLocation(text);
      expect(result).toBeTruthy();
    });

    test('retourne null si pas de lieu', () => {
      const text = 'Rénovation d\'une maison';
      expect(extractLocation(text)).toBe(null);
    });
  });

  describe('generateFallbackTitle', () => {
    test('génère un titre depuis le début du texte', () => {
      const text = 'Rénovation complète d\'une maison à Auriol';
      const result = generateFallbackTitle(text, 5);
      expect(result).toBe('Rénovation complète d\'une maison à...');
    });

    test('retourne le texte complet si court', () => {
      const text = 'Petit projet';
      const result = generateFallbackTitle(text, 8);
      expect(result).toBe('Petit projet');
    });

    test('retourne fallback si texte vide', () => {
      expect(generateFallbackTitle('')).toBe('Projet BRA');
      expect(generateFallbackTitle(null)).toBe('Projet BRA');
    });
  });

  describe('truncateText', () => {
    test('tronque le texte long', () => {
      const text = 'A'.repeat(200);
      const result = truncateText(text, 100);
      expect(result.length).toBeLessThanOrEqual(103); // 100 + '...'
      expect(result).toContain('...');
    });

    test('ne tronque pas si déjà court', () => {
      const text = 'Court texte';
      expect(truncateText(text, 100)).toBe(text);
    });
  });
});
