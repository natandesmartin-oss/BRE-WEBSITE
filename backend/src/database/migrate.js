/**
 * Script de migration de la base de données
 * Exécute le schéma SQL et initialise la configuration
 */

const db = require('./index');
const logger = require('../utils/logger');

async function migrate() {
  try {
    logger.info('Début de la migration...');

    await db.initialize();

    logger.info('✓ Migration terminée avec succès');
    process.exit(0);

  } catch (error) {
    logger.error('Erreur lors de la migration:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  migrate();
}

module.exports = migrate;
