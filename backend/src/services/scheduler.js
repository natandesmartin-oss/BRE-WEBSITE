/**
 * Scheduler pour la synchronisation automatique des projets
 * Utilise node-cron
 */

const cron = require('node-cron');
const config = require('../config');
const logger = require('../utils/logger');
const syncService = require('./syncService');
const { cleanExpiredSessions } = require('../middleware/authJWT');

let syncTask = null;
let cleanupTask = null;
let isRunning = false;

/**
 * Démarre le scheduler
 */
function start() {
  if (!config.sync.autoEnabled) {
    logger.info('Synchronisation automatique désactivée');
    return;
  }

  const schedule = config.sync.cronSchedule;

  // Valide le schedule cron
  if (!cron.validate(schedule)) {
    logger.error(`Schedule cron invalide: ${schedule}`);
    return;
  }

  logger.info(`Démarrage scheduler avec schedule: ${schedule}`);

  syncTask = cron.schedule(schedule, async () => {
    if (isRunning) {
      logger.warn('Synchronisation déjà en cours, skip');
      return;
    }

    try {
      isRunning = true;
      logger.info('Démarrage synchronisation automatique');

      await syncService.syncProjects();

      logger.info('Synchronisation automatique terminée');

    } catch (error) {
      logger.error('Erreur synchronisation automatique:', error);

    } finally {
      isRunning = false;
    }
  }, {
    scheduled: true,
    timezone: 'Europe/Paris'
  });

  logger.info('✓ Scheduler de synchronisation démarré');

  // Tâche de nettoyage des sessions expirées (toutes les heures)
  cleanupTask = cron.schedule('0 * * * *', async () => {
    try {
      logger.debug('Nettoyage des sessions expirées...');
      await cleanExpiredSessions();
    } catch (error) {
      logger.error('Erreur nettoyage sessions:', error);
    }
  }, {
    scheduled: true,
    timezone: 'Europe/Paris'
  });

  logger.info('✓ Scheduler de nettoyage démarré (toutes les heures)');

  // Optionnel: lancer une première sync au démarrage (après 10s)
  if (config.env === 'production') {
    setTimeout(async () => {
      logger.info('Synchronisation initiale au démarrage');
      try {
        await syncService.syncProjects();
      } catch (error) {
        logger.error('Erreur synchronisation initiale:', error);
      }
    }, 10000);
  }
}

/**
 * Arrête le scheduler
 */
function stop() {
  if (syncTask) {
    syncTask.stop();
    logger.info('✓ Scheduler de synchronisation arrêté');
  }
  if (cleanupTask) {
    cleanupTask.stop();
    logger.info('✓ Scheduler de nettoyage arrêté');
  }
}

/**
 * Statut du scheduler
 */
function status() {
  return {
    enabled: config.sync.autoEnabled,
    schedule: config.sync.cronSchedule,
    running: isRunning,
    active: syncTask !== null
  };
}

module.exports = {
  start,
  stop,
  status
};
