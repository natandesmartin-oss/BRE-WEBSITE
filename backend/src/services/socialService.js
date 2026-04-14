/**
 * Service pour récupérer les posts depuis les réseaux sociaux
 * Support: Instagram Business, Facebook Page, (LinkedIn optionnel)
 */

const axios = require('axios');
const config = require('../config');
const logger = require('../utils/logger');
const { containsKeyword, extractTitle, extractLocation, generateFallbackTitle } = require('../utils/textParser');

const META_GRAPH_API = 'https://graph.facebook.com/v18.0';

/**
 * Retry avec exponential backoff
 */
async function retryWithBackoff(fn, maxRetries = 3, baseDelay = 1000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;

      const delay = baseDelay * Math.pow(2, i);
      logger.warn(`Tentative ${i + 1}/${maxRetries} échouée, retry dans ${delay}ms:`, error.message);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

/**
 * Récupère les posts Instagram Business
 */
async function fetchInstagramPosts(keyword) {
  const { instagramAccountId, accessToken } = config.social.meta;

  if (!instagramAccountId || !accessToken) {
    logger.warn('Instagram: Configuration manquante (INSTAGRAM_BUSINESS_ACCOUNT_ID ou META_ACCESS_TOKEN)');
    return [];
  }

  try {
    logger.info('Récupération posts Instagram...');

    const response = await retryWithBackoff(async () => {
      return await axios.get(`${META_GRAPH_API}/${instagramAccountId}/media`, {
        params: {
          fields: 'id,caption,media_type,media_url,permalink,timestamp,children{media_url,media_type}',
          access_token: accessToken,
          limit: 50
        },
        timeout: 15000
      });
    });

    const posts = response.data.data || [];
    logger.info(`Instagram: ${posts.length} posts récupérés`);

    // Filtre et traite les posts
    const filtered = posts
      .filter(post => post.caption && containsKeyword(post.caption, keyword))
      .map(post => processInstagramPost(post, keyword));

    logger.info(`Instagram: ${filtered.length} posts filtrés avec le mot-clé "${keyword}"`);

    return filtered;

  } catch (error) {
    logger.error('Erreur récupération Instagram:', {
      message: error.message,
      response: error.response?.data
    });
    return [];
  }
}

/**
 * Traite un post Instagram
 */
function processInstagramPost(post, keyword) {
  const caption = post.caption || '';

  // Extraction du titre
  let title = extractTitle(caption, keyword);
  if (!title) {
    title = generateFallbackTitle(caption);
  }

  // Extraction du lieu
  const location = extractLocation(caption) || 'Non renseigné';

  // Médias
  const media = [];

  // Post simple avec image/vidéo
  if (post.media_url) {
    media.push({
      type: post.media_type?.toLowerCase() || 'image',
      url: post.media_url
    });
  }

  // Carousel (album)
  if (post.children?.data) {
    post.children.data.forEach(child => {
      if (child.media_url) {
        media.push({
          type: child.media_type?.toLowerCase() || 'image',
          url: child.media_url
        });
      }
    });
  }

  return {
    platform: 'instagram',
    platform_post_id: post.id,
    url: post.permalink || '',
    created_at: post.timestamp || new Date().toISOString(),
    title,
    location,
    text_original: caption,
    media: JSON.stringify(media)
  };
}

/**
 * Récupère les posts Facebook Page
 */
async function fetchFacebookPosts(keyword) {
  const { facebookPageId, accessToken } = config.social.meta;

  if (!facebookPageId || !accessToken) {
    logger.warn('Facebook: Configuration manquante (FACEBOOK_PAGE_ID ou META_ACCESS_TOKEN)');
    return [];
  }

  try {
    logger.info('Récupération posts Facebook...');

    const response = await retryWithBackoff(async () => {
      return await axios.get(`${META_GRAPH_API}/${facebookPageId}/posts`, {
        params: {
          fields: 'id,message,created_time,permalink_url,attachments{media,type,subattachments},full_picture',
          access_token: accessToken,
          limit: 50
        },
        timeout: 15000
      });
    });

    const posts = response.data.data || [];
    logger.info(`Facebook: ${posts.length} posts récupérés`);

    // Filtre et traite les posts
    const filtered = posts
      .filter(post => post.message && containsKeyword(post.message, keyword))
      .map(post => processFacebookPost(post, keyword));

    logger.info(`Facebook: ${filtered.length} posts filtrés avec le mot-clé "${keyword}"`);

    return filtered;

  } catch (error) {
    logger.error('Erreur récupération Facebook:', {
      message: error.message,
      response: error.response?.data
    });
    return [];
  }
}

/**
 * Traite un post Facebook
 */
function processFacebookPost(post, keyword) {
  const message = post.message || '';

  // Extraction du titre
  let title = extractTitle(message, keyword);
  if (!title) {
    title = generateFallbackTitle(message);
  }

  // Extraction du lieu
  const location = extractLocation(message) || 'Non renseigné';

  // Médias
  const media = [];

  // Image principale
  if (post.full_picture) {
    media.push({
      type: 'image',
      url: post.full_picture
    });
  }

  // Attachments
  if (post.attachments?.data) {
    post.attachments.data.forEach(attachment => {
      // Image/vidéo unique
      if (attachment.media?.image?.src) {
        media.push({
          type: attachment.type === 'video_inline' ? 'video' : 'image',
          url: attachment.media.image.src
        });
      }

      // Album (subattachments)
      if (attachment.subattachments?.data) {
        attachment.subattachments.data.forEach(sub => {
          if (sub.media?.image?.src) {
            media.push({
              type: sub.type === 'video_inline' ? 'video' : 'image',
              url: sub.media.image.src
            });
          }
        });
      }
    });
  }

  return {
    platform: 'facebook',
    platform_post_id: post.id,
    url: post.permalink_url || '',
    created_at: post.created_time || new Date().toISOString(),
    title,
    location,
    text_original: message,
    media: JSON.stringify(media)
  };
}

/**
 * Récupère les posts LinkedIn (optionnel, souvent indisponible)
 */
async function fetchLinkedInPosts(keyword) {
  if (!config.social.linkedin.enabled) {
    logger.info('LinkedIn: Désactivé dans la configuration');
    return [];
  }

  const { accessToken, orgId } = config.social.linkedin;

  if (!accessToken || !orgId) {
    logger.warn('LinkedIn: Configuration manquante');
    return [];
  }

  try {
    logger.info('Récupération posts LinkedIn...');

    // Note: L'API LinkedIn est très restrictive et nécessite une validation spéciale
    // Cette implémentation est un exemple - adaptez selon vos autorisations réelles

    const response = await retryWithBackoff(async () => {
      return await axios.get('https://api.linkedin.com/v2/shares', {
        params: {
          q: 'owners',
          owners: `urn:li:organization:${orgId}`,
          count: 50
        },
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'X-Restli-Protocol-Version': '2.0.0'
        },
        timeout: 15000
      });
    });

    const posts = response.data.elements || [];
    logger.info(`LinkedIn: ${posts.length} posts récupérés`);

    // Filtre et traite (simplifié, adaptez selon la structure réelle)
    const filtered = posts
      .filter(post => {
        const text = post.text?.text || '';
        return containsKeyword(text, keyword);
      })
      .map(post => ({
        platform: 'linkedin',
        platform_post_id: post.id,
        url: `https://www.linkedin.com/feed/update/${post.id}`,
        created_at: new Date(post.created?.time || Date.now()).toISOString(),
        title: extractTitle(post.text?.text, keyword) || generateFallbackTitle(post.text?.text),
        location: extractLocation(post.text?.text) || 'Non renseigné',
        text_original: post.text?.text || '',
        media: JSON.stringify([]) // Adaptez selon structure
      }));

    logger.info(`LinkedIn: ${filtered.length} posts filtrés`);

    return filtered;

  } catch (error) {
    logger.error('Erreur récupération LinkedIn:', {
      message: error.message,
      response: error.response?.data
    });
    return [];
  }
}

/**
 * Récupère tous les posts de toutes les plateformes
 */
async function fetchAllPosts(keyword) {
  logger.info(`Début synchronisation avec mot-clé: "${keyword}"`);

  const results = await Promise.allSettled([
    fetchInstagramPosts(keyword),
    fetchFacebookPosts(keyword),
    fetchLinkedInPosts(keyword)
  ]);

  const allPosts = [];

  results.forEach((result, index) => {
    const platform = ['Instagram', 'Facebook', 'LinkedIn'][index];

    if (result.status === 'fulfilled') {
      allPosts.push(...result.value);
      logger.info(`${platform}: ${result.value.length} posts valides`);
    } else {
      logger.error(`${platform}: Échec -`, result.reason?.message);
    }
  });

  logger.info(`Total: ${allPosts.length} posts récupérés de toutes les plateformes`);

  return allPosts;
}

/**
 * Vérifie la santé des APIs
 */
async function healthCheck() {
  const status = {
    instagram: 'not_configured',
    facebook: 'not_configured',
    linkedin: 'not_configured'
  };

  // Instagram
  if (config.social.meta.instagramAccountId && config.social.meta.accessToken) {
    try {
      await axios.get(`${META_GRAPH_API}/${config.social.meta.instagramAccountId}`, {
        params: { access_token: config.social.meta.accessToken },
        timeout: 5000
      });
      status.instagram = 'ok';
    } catch (error) {
      status.instagram = 'error';
    }
  }

  // Facebook
  if (config.social.meta.facebookPageId && config.social.meta.accessToken) {
    try {
      await axios.get(`${META_GRAPH_API}/${config.social.meta.facebookPageId}`, {
        params: { access_token: config.social.meta.accessToken },
        timeout: 5000
      });
      status.facebook = 'ok';
    } catch (error) {
      status.facebook = 'error';
    }
  }

  // LinkedIn
  if (config.social.linkedin.enabled && config.social.linkedin.accessToken) {
    status.linkedin = 'configured';
  }

  return status;
}

module.exports = {
  fetchAllPosts,
  fetchInstagramPosts,
  fetchFacebookPosts,
  fetchLinkedInPosts,
  healthCheck
};
