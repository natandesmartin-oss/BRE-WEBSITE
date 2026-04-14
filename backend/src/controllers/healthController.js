/**
 * Controller pour le monitoring et health checks
 */

const db = require('../database');
const logger = require('../utils/logger');
const socialService = require('../services/socialService');
const aiService = require('../services/aiService');
const emailService = require('../services/emailService');
const scheduler = require('../services/scheduler');
const syncService = require('../services/syncService');

const startTime = Date.now();

/**
 * Health check basique
 * GET /health
 */
async function healthCheck(req, res) {
  try {
    const dbHealth = await db.healthCheck();
    const lastSync = await syncService.getLastSyncDate();

    const health = {
      status: 'ok',
      uptime: Math.floor((Date.now() - startTime) / 1000), // secondes
      timestamp: new Date().toISOString(),
      database: dbHealth.status === 'ok' ? 'ok' : 'error',
      lastSyncAt: lastSync
    };

    const statusCode = health.database === 'ok' ? 200 : 503;

    res.status(statusCode).json(health);

  } catch (error) {
    logger.error('Erreur healthCheck:', error);
    res.status(503).json({
      status: 'error',
      error: error.message
    });
  }
}

/**
 * Health check détaillé (tous les services)
 * GET /api/health/detailed
 */
async function detailedHealthCheck(req, res) {
  try {
    const [dbHealth, socialHealth, aiHealth, emailHealth] = await Promise.allSettled([
      db.healthCheck(),
      socialService.healthCheck(),
      aiService.healthCheck(),
      emailService.verifyConnection()
    ]);

    const lastSync = await syncService.getLastSyncDate();
    const schedulerStatus = scheduler.status();

    const health = {
      status: 'ok',
      uptime: Math.floor((Date.now() - startTime) / 1000),
      timestamp: new Date().toISOString(),
      services: {
        database: dbHealth.status === 'fulfilled' ? dbHealth.value : { status: 'error', error: dbHealth.reason?.message },
        social: socialHealth.status === 'fulfilled' ? socialHealth.value : { status: 'error', error: socialHealth.reason?.message },
        ai: aiHealth.status === 'fulfilled' ? aiHealth.value : { status: 'error', error: aiHealth.reason?.message },
        email: emailHealth.status === 'fulfilled' ? emailHealth.value : { status: 'error', error: emailHealth.reason?.message },
        scheduler: schedulerStatus
      },
      sync: {
        lastSyncAt: lastSync,
        autoEnabled: schedulerStatus.enabled
      }
    };

    // Détermine le status global
    const hasError = Object.values(health.services).some(s =>
      s.status === 'error' || (typeof s === 'object' && s.status === 'error')
    );

    health.status = hasError ? 'degraded' : 'ok';

    res.json(health);

  } catch (error) {
    logger.error('Erreur detailedHealthCheck:', error);
    res.status(500).json({
      status: 'error',
      error: error.message
    });
  }
}

/**
 * Métriques Prometheus (optionnel)
 * GET /metrics
 */
async function metrics(req, res) {
  try {
    const uptime = Math.floor((Date.now() - startTime) / 1000);
    const projectsCount = await db.queryOne(`SELECT COUNT(*) as count FROM projects WHERE is_active = 1`);
    const messagesCount = await db.queryOne(`SELECT COUNT(*) as count FROM contact_messages WHERE read = 0`);

    const metricsText = `
# HELP bra_uptime_seconds Uptime du serveur en secondes
# TYPE bra_uptime_seconds gauge
bra_uptime_seconds ${uptime}

# HELP bra_projects_total Nombre total de projets actifs
# TYPE bra_projects_total gauge
bra_projects_total ${projectsCount?.count || 0}

# HELP bra_messages_unread Nombre de messages non lus
# TYPE bra_messages_unread gauge
bra_messages_unread ${messagesCount?.count || 0}
    `.trim();

    res.set('Content-Type', 'text/plain; version=0.0.4');
    res.send(metricsText);

  } catch (error) {
    logger.error('Erreur metrics:', error);
    res.status(500).send('# Error generating metrics');
  }
}

module.exports = {
  healthCheck,
  detailedHealthCheck,
  metrics
};
