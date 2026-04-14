/**
 * Service de synchronisation des projets
 * Orchestre la récupération, filtrage, résumé et stockage
 */

const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const config = require('../config');
const logger = require('../utils/logger');
const socialService = require('./socialService');
const aiService = require('./aiService');

/**
 * Synchronise les projets depuis les réseaux sociaux
 */
async function syncProjects(options = {}) {
  const syncId = Date.now();
  const startedAt = new Date().toISOString();

  logger.info(`[Sync ${syncId}] Début de la synchronisation`);

  // Récupère le mot-clé depuis la config ou DB
  const keyword = options.keyword || await getFilterKeyword();

  const stats = {
    platform: 'all',
    posts_fetched: 0,
    posts_filtered: 0,
    posts_inserted: 0,
    posts_updated: 0,
    errors: []
  };

  try {
    // Log début sync
    await logSyncStart(syncId, startedAt, 'all');

    // 1. Récupère les posts des réseaux sociaux
    const posts = await socialService.fetchAllPosts(keyword);
    stats.posts_fetched = posts.length;
    stats.posts_filtered = posts.length; // Déjà filtrés par socialService

    logger.info(`[Sync ${syncId}] ${posts.length} posts récupérés et filtrés`);

    // 2. Traite chaque post
    for (const post of posts) {
      try {
        await processPost(post, stats);
      } catch (error) {
        logger.error(`[Sync ${syncId}] Erreur traitement post ${post.platform_post_id}:`, error);
        stats.errors.push({
          post_id: post.platform_post_id,
          error: error.message
        });
      }
    }

    // 3. Met à jour last_sync_at dans config
    await db.execute(
      `UPDATE config SET value = ?, updated_at = datetime('now') WHERE key = 'last_sync_at'`,
      [startedAt]
    );

    const completedAt = new Date().toISOString();

    // Log fin sync
    await logSyncComplete(syncId, completedAt, 'all', 'success', stats);

    logger.info(`[Sync ${syncId}] Terminé:`, {
      fetched: stats.posts_fetched,
      inserted: stats.posts_inserted,
      updated: stats.posts_updated,
      errors: stats.errors.length
    });

    return {
      success: true,
      stats,
      startedAt,
      completedAt
    };

  } catch (error) {
    logger.error(`[Sync ${syncId}] Erreur critique:`, error);

    await logSyncComplete(syncId, new Date().toISOString(), 'all', 'error', stats, error.message);

    return {
      success: false,
      error: error.message,
      stats
    };
  }
}

/**
 * Traite un post individuel (insert ou update + résumé IA)
 */
async function processPost(post, stats) {
  // Vérifie si le post existe déjà
  const existing = await db.queryOne(
    `SELECT id, text_original, summary FROM projects WHERE platform = ? AND platform_post_id = ?`,
    [post.platform, post.platform_post_id]
  );

  if (existing) {
    // Post existe - vérifie si le texte a changé
    if (existing.text_original !== post.text_original) {
      logger.debug(`Mise à jour post ${post.platform_post_id}`);

      // Régénère le résumé si le texte a changé
      const summary = await aiService.generateSummary(post.text_original);

      await db.execute(
        `UPDATE projects SET
          title = ?,
          location = ?,
          text_original = ?,
          summary = ?,
          media = ?,
          last_synced_at = datetime('now'),
          updated_at = datetime('now')
        WHERE id = ?`,
        [post.title, post.location, post.text_original, summary, post.media, existing.id]
      );

      stats.posts_updated++;
    } else {
      // Juste mettre à jour last_synced_at
      await db.execute(
        `UPDATE projects SET last_synced_at = datetime('now') WHERE id = ?`,
        [existing.id]
      );
    }

  } else {
    // Nouveau post - insert
    logger.debug(`Insertion nouveau post ${post.platform_post_id}`);

    const id = uuidv4();

    // Génère le résumé IA
    const summary = await aiService.generateSummary(post.text_original);

    await db.execute(
      `INSERT INTO projects (
        id, platform, platform_post_id, url, created_at,
        title, location, text_original, summary, media,
        is_active, last_synced_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now'))`,
      [
        id,
        post.platform,
        post.platform_post_id,
        post.url,
        post.created_at,
        post.title,
        post.location,
        post.text_original,
        summary,
        post.media
      ]
    );

    stats.posts_inserted++;
  }
}

/**
 * Récupère le mot-clé de filtrage depuis la DB
 */
async function getFilterKeyword() {
  try {
    const result = await db.queryOne(
      `SELECT value FROM config WHERE key = 'filter_keyword'`
    );
    return result?.value || config.sync.keyword;
  } catch (error) {
    logger.warn('Erreur récupération filter_keyword, utilisation valeur par défaut');
    return config.sync.keyword;
  }
}

/**
 * Log début de sync
 */
async function logSyncStart(syncId, startedAt, platform) {
  try {
    await db.execute(
      `INSERT INTO sync_logs (id, started_at, platform, status) VALUES (?, ?, ?, 'running')`,
      [syncId, startedAt, platform]
    );
  } catch (error) {
    logger.error('Erreur log sync start:', error);
  }
}

/**
 * Log fin de sync
 */
async function logSyncComplete(syncId, completedAt, platform, status, stats, errorMessage = null) {
  try {
    await db.execute(
      `UPDATE sync_logs SET
        completed_at = ?,
        status = ?,
        posts_fetched = ?,
        posts_filtered = ?,
        posts_inserted = ?,
        posts_updated = ?,
        error_message = ?,
        metadata = ?
      WHERE id = ?`,
      [
        completedAt,
        status,
        stats.posts_fetched,
        stats.posts_filtered,
        stats.posts_inserted,
        stats.posts_updated,
        errorMessage,
        JSON.stringify({ errors: stats.errors }),
        syncId
      ]
    );
  } catch (error) {
    logger.error('Erreur log sync complete:', error);
  }
}

/**
 * Récupère l'historique des syncs
 */
async function getSyncHistory(limit = 20) {
  try {
    return await db.query(
      `SELECT * FROM sync_logs ORDER BY started_at DESC LIMIT ?`,
      [limit]
    );
  } catch (error) {
    logger.error('Erreur récupération sync history:', error);
    return [];
  }
}

/**
 * Récupère la dernière date de sync
 */
async function getLastSyncDate() {
  try {
    const result = await db.queryOne(
      `SELECT value FROM config WHERE key = 'last_sync_at'`
    );
    return result?.value || null;
  } catch (error) {
    logger.error('Erreur récupération last_sync_at:', error);
    return null;
  }
}

module.exports = {
  syncProjects,
  getSyncHistory,
  getLastSyncDate,
  getFilterKeyword
};
