/**
 * Service IA pour générer des résumés professionnels
 * Support: Ollama (local), OpenAI, Anthropic
 */

const axios = require('axios');
const config = require('../config');
const logger = require('../utils/logger');

/**
 * Prompt système pour la génération de résumés
 */
const SYSTEM_PROMPT = `Tu es un assistant qui reformule des posts de réseaux sociaux pour une entreprise de bâtiment professionnelle.

Consignes strictes:
- Corrige l'orthographe et la grammaire
- Reformule de manière professionnelle et claire
- Résume en 2 à 5 lignes maximum
- Utilise un ton professionnel mais accessible
- Ne révèle JAMAIS de données sensibles (numéros de téléphone, emails personnels)
- N'invente RIEN - reste fidèle au contenu original
- Si le texte est déjà court et bien écrit, améliore légèrement sans trop changer

Retourne uniquement le résumé, sans introduction ni conclusion.`;

/**
 * Génère un résumé avec Ollama (local)
 */
async function generateWithOllama(text) {
  try {
    const response = await axios.post(
      `${config.ai.ollama.host}/api/generate`,
      {
        model: config.ai.ollama.model,
        prompt: `${SYSTEM_PROMPT}\n\nTexte à résumer:\n${text}\n\nRésumé:`,
        stream: false,
        options: {
          temperature: 0.7,
          top_p: 0.9,
          max_tokens: 200
        }
      },
      {
        timeout: 30000,
        headers: { 'Content-Type': 'application/json' }
      }
    );

    const summary = response.data.response?.trim();

    if (!summary) {
      throw new Error('Réponse vide de Ollama');
    }

    return summary;

  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      logger.warn('Ollama non disponible - vérifiez que le service est démarré');
    } else {
      logger.error('Erreur Ollama:', error.message);
    }
    throw error;
  }
}

/**
 * Génère un résumé avec OpenAI
 */
async function generateWithOpenAI(text) {
  try {
    if (!config.ai.openai.apiKey) {
      throw new Error('OPENAI_API_KEY non configurée');
    }

    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `Texte à résumer:\n${text}` }
        ],
        max_tokens: 200,
        temperature: 0.7
      },
      {
        headers: {
          'Authorization': `Bearer ${config.ai.openai.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    );

    const summary = response.data.choices?.[0]?.message?.content?.trim();

    if (!summary) {
      throw new Error('Réponse vide d\'OpenAI');
    }

    return summary;

  } catch (error) {
    logger.error('Erreur OpenAI:', error.message);
    throw error;
  }
}

/**
 * Génère un résumé avec Anthropic Claude
 */
async function generateWithAnthropic(text) {
  try {
    if (!config.ai.anthropic.apiKey) {
      throw new Error('ANTHROPIC_API_KEY non configurée');
    }

    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-3-haiku-20240307',
        max_tokens: 200,
        messages: [
          {
            role: 'user',
            content: `${SYSTEM_PROMPT}\n\nTexte à résumer:\n${text}`
          }
        ]
      },
      {
        headers: {
          'x-api-key': config.ai.anthropic.apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    );

    const summary = response.data.content?.[0]?.text?.trim();

    if (!summary) {
      throw new Error('Réponse vide d\'Anthropic');
    }

    return summary;

  } catch (error) {
    logger.error('Erreur Anthropic:', error.message);
    throw error;
  }
}

/**
 * Génère un résumé fallback simple (sans IA)
 * Utilisé si toutes les APIs échouent
 */
function generateFallbackSummary(text) {
  if (!text) return '';

  // Nettoie le texte
  let cleaned = text
    .replace(/https?:\/\/[^\s]+/g, '') // Supprime URLs
    .replace(/[#@]/g, '') // Supprime # et @
    .replace(/\s+/g, ' ') // Normalise espaces
    .trim();

  // Prend les 3 premières phrases ou 150 caractères
  const sentences = cleaned.match(/[^.!?]+[.!?]+/g);

  if (sentences && sentences.length > 0) {
    const summary = sentences.slice(0, 3).join(' ').trim();
    return summary.length > 200 ? summary.substring(0, 197) + '...' : summary;
  }

  // Fallback: tronque à 150 caractères
  return cleaned.length > 150 ? cleaned.substring(0, 147) + '...' : cleaned;
}

/**
 * Génère un résumé selon le mode configuré
 * @param {string} text - Texte à résumer
 * @param {object} options - Options { force: boolean, mode: 'local'|'openai'|'anthropic' }
 */
async function generateSummary(text, options = {}) {
  if (!text || text.trim().length === 0) {
    return '';
  }

  // Si le texte est déjà court (< 100 caractères), le retourner tel quel
  if (text.length < 100 && !options.force) {
    return text.trim();
  }

  const mode = options.mode || config.ai.mode;

  try {
    logger.debug(`Génération résumé (mode: ${mode})`);

    switch (mode) {
      case 'openai':
        return await generateWithOpenAI(text);

      case 'anthropic':
        return await generateWithAnthropic(text);

      case 'local':
      default:
        return await generateWithOllama(text);
    }

  } catch (error) {
    logger.warn(`Échec génération IA (${mode}), utilisation fallback:`, error.message);

    // En cas d'échec, utilise le fallback simple
    return generateFallbackSummary(text);
  }
}

/**
 * Vérifie la disponibilité du service IA
 */
async function healthCheck() {
  try {
    if (config.ai.mode === 'local') {
      const response = await axios.get(`${config.ai.ollama.host}/api/tags`, { timeout: 5000 });
      return {
        status: 'ok',
        mode: 'local',
        model: config.ai.ollama.model,
        available: response.data.models?.some(m => m.name === config.ai.ollama.model)
      };
    } else if (config.ai.mode === 'openai') {
      return {
        status: config.ai.openai.apiKey ? 'ok' : 'missing_key',
        mode: 'openai'
      };
    } else if (config.ai.mode === 'anthropic') {
      return {
        status: config.ai.anthropic.apiKey ? 'ok' : 'missing_key',
        mode: 'anthropic'
      };
    }

    return { status: 'unknown', mode: config.ai.mode };

  } catch (error) {
    return {
      status: 'error',
      mode: config.ai.mode,
      error: error.message
    };
  }
}

module.exports = {
  generateSummary,
  healthCheck
};
