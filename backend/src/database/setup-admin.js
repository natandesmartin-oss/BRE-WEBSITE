/**
 * Script d'initialisation de l'utilisateur admin
 * Crée un compte admin avec mot de passe hashé avec bcrypt
 */

const bcrypt = require('bcrypt');
const db = require('./index');
const config = require('../config');
const logger = require('../utils/logger');

const SALT_ROUNDS = 12; // Très sécurisé

/**
 * Crée ou met à jour l'utilisateur admin
 */
async function setupAdmin() {
  try {
    // Hash le mot de passe depuis .env
    const passwordHash = await bcrypt.hash(config.security.adminPassword, SALT_ROUNDS);

    // Crée la table users si elle n'existe pas
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'admin',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_login DATETIME,
        login_attempts INTEGER DEFAULT 0,
        locked_until DATETIME
      )
    `);

    // Crée la table sessions pour les tokens
    db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token TEXT UNIQUE NOT NULL,
        refresh_token TEXT UNIQUE NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        ip_address TEXT,
        user_agent TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Crée la table security_logs pour tracer les connexions
    db.exec(`
      CREATE TABLE IF NOT EXISTS security_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT NOT NULL,
        username TEXT,
        ip_address TEXT,
        user_agent TEXT,
        success BOOLEAN,
        details TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Vérifie si l'admin existe déjà
    const existingAdmin = db.prepare('SELECT id FROM users WHERE username = ?')
      .get(config.security.adminUser);

    if (existingAdmin) {
      // Met à jour le mot de passe de l'admin existant
      db.prepare('UPDATE users SET password_hash = ? WHERE username = ?')
        .run(passwordHash, config.security.adminUser);

      logger.info(`✓ Mot de passe admin mis à jour`);
    } else {
      // Crée le compte admin
      db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
        .run(config.security.adminUser, passwordHash, 'admin');

      logger.info(`✓ Compte admin créé: ${config.security.adminUser}`);
    }

    logger.info('✓ Tables de sécurité initialisées');

  } catch (error) {
    logger.error('Erreur initialisation admin:', error);
    throw error;
  }
}

module.exports = { setupAdmin };
