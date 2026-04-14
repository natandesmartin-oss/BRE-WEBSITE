/**
 * Logger configuré avec Pino
 * Supporte console et fichiers avec rotation
 */

const pino = require('pino');
const fs = require('fs');
const path = require('path');
const config = require('../config');

// Créer le dossier de logs si nécessaire
const logDir = path.dirname(config.logging.file);
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Configuration du logger
const logger = pino({
  level: config.logging.level,
  transport: config.env === 'development' ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'yyyy-mm-dd HH:MM:ss',
      ignore: 'pid,hostname'
    }
  } : undefined,
  formatters: {
    level: (label) => {
      return { level: label };
    }
  }
}, config.env === 'production' ? pino.destination(config.logging.file) : undefined);

module.exports = logger;
