/**
 * Module de gestion de la base de données
 * Support SQLite (par défaut) et PostgreSQL
 */

const fs = require('fs');
const path = require('path');
const config = require('../config');
const logger = require('../utils/logger');

let db = null;

/**
 * Initialise la connexion à la base de données
 */
async function initialize() {
  try {
    if (config.database.type === 'postgres') {
      // PostgreSQL
      const { Pool } = require('pg');
      db = new Pool({
        host: config.database.postgres.host,
        port: config.database.postgres.port,
        database: config.database.postgres.database,
        user: config.database.postgres.user,
        password: config.database.postgres.password
      });

      // Test de connexion
      await db.query('SELECT NOW()');
      logger.info('✓ Connexion PostgreSQL établie');

    } else {
      // SQLite (par défaut)
      const Database = require('better-sqlite3');

      // Créer le dossier data si nécessaire
      const dbDir = path.dirname(config.database.sqlite.path);
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      db = new Database(config.database.sqlite.path, {
        verbose: config.env === 'development' ? logger.debug.bind(logger) : null
      });

      // Activer les foreign keys et optimisations
      db.pragma('foreign_keys = ON');
      db.pragma('journal_mode = WAL');

      logger.info('✓ Connexion SQLite établie');
    }

    // Exécuter le schéma
    await runSchema();

    // Initialiser l'utilisateur admin
    await setupAdmin();

    return db;

  } catch (error) {
    logger.error('Erreur initialisation base de données:', error);
    throw error;
  }
}

/**
 * Exécute le schéma SQL
 */
async function runSchema() {
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    if (config.database.type === 'postgres') {
      await db.query(schema);
    } else {
      db.exec(schema);
    }

    logger.info('✓ Schéma base de données initialisé');
  } catch (error) {
    logger.error('Erreur exécution schéma:', error);
    throw error;
  }
}

/**
 * Initialise l'utilisateur admin avec mot de passe hashé
 */
async function setupAdmin() {
  try {
    const bcrypt = require('bcrypt');
    const SALT_ROUNDS = 12;

    // Hash le mot de passe
    const passwordHash = await bcrypt.hash(config.security.adminPassword, SALT_ROUNDS);

    // Crée les tables de sécurité si elles n'existent pas
    if (config.database.type === 'postgres') {
      await db.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          username VARCHAR(50) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          role VARCHAR(20) DEFAULT 'admin',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          last_login TIMESTAMP,
          login_attempts INTEGER DEFAULT 0,
          locked_until TIMESTAMP
        )
      `);

      await db.query(`
        CREATE TABLE IF NOT EXISTS sessions (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token TEXT UNIQUE NOT NULL,
          refresh_token TEXT UNIQUE NOT NULL,
          expires_at TIMESTAMP NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          ip_address VARCHAR(45),
          user_agent TEXT
        )
      `);

      await db.query(`
        CREATE TABLE IF NOT EXISTS security_logs (
          id SERIAL PRIMARY KEY,
          event_type VARCHAR(50) NOT NULL,
          username VARCHAR(50),
          ip_address VARCHAR(45),
          user_agent TEXT,
          success BOOLEAN,
          details TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } else {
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
    }

    // Vérifie si l'admin existe
    const existingAdmin = await queryOne('SELECT id FROM users WHERE username = ?', [config.security.adminUser]);

    if (existingAdmin) {
      // Met à jour le mot de passe
      await execute('UPDATE users SET password_hash = ? WHERE username = ?', [passwordHash, config.security.adminUser]);
      logger.info(`✓ Mot de passe admin mis à jour`);
    } else {
      // Crée le compte admin
      await execute('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
        [config.security.adminUser, passwordHash, 'admin']);
      logger.info(`✓ Compte admin créé: ${config.security.adminUser}`);
    }

    logger.info('✓ Tables de sécurité initialisées');

  } catch (error) {
    logger.error('Erreur initialisation admin:', error);
    throw error;
  }
}

/**
 * Exécute une requête (adapté selon le type de DB)
 */
async function query(sql, params = []) {
  try {
    if (config.database.type === 'postgres') {
      const result = await db.query(sql, params);
      return result.rows;
    } else {
      const stmt = db.prepare(sql);
      if (sql.trim().toUpperCase().startsWith('SELECT')) {
        return stmt.all(...params);
      } else {
        return stmt.run(...params);
      }
    }
  } catch (error) {
    logger.error('Erreur requête SQL:', { sql, params, error: error.message });
    throw error;
  }
}

/**
 * Exécute une requête et retourne une seule ligne
 */
async function queryOne(sql, params = []) {
  try {
    if (config.database.type === 'postgres') {
      const result = await db.query(sql, params);
      return result.rows[0] || null;
    } else {
      const stmt = db.prepare(sql);
      return stmt.get(...params) || null;
    }
  } catch (error) {
    logger.error('Erreur requête SQL (queryOne):', { sql, params, error: error.message });
    throw error;
  }
}

/**
 * Exécute une requête INSERT/UPDATE/DELETE et retourne les infos
 */
async function execute(sql, params = []) {
  try {
    if (config.database.type === 'postgres') {
      const result = await db.query(sql, params);
      return {
        changes: result.rowCount,
        lastInsertRowid: result.rows[0]?.id || null
      };
    } else {
      const stmt = db.prepare(sql);
      return stmt.run(...params);
    }
  } catch (error) {
    logger.error('Erreur exécution SQL:', { sql, params, error: error.message });
    throw error;
  }
}

/**
 * Démarre une transaction
 */
function beginTransaction() {
  if (config.database.type === 'postgres') {
    return db.query('BEGIN');
  } else {
    return db.prepare('BEGIN').run();
  }
}

/**
 * Commit une transaction
 */
function commit() {
  if (config.database.type === 'postgres') {
    return db.query('COMMIT');
  } else {
    return db.prepare('COMMIT').run();
  }
}

/**
 * Rollback une transaction
 */
function rollback() {
  if (config.database.type === 'postgres') {
    return db.query('ROLLBACK');
  } else {
    return db.prepare('ROLLBACK').run();
  }
}

/**
 * Ferme la connexion
 */
async function close() {
  if (db) {
    if (config.database.type === 'postgres') {
      await db.end();
    } else {
      db.close();
    }
    logger.info('✓ Connexion base de données fermée');
  }
}

/**
 * Vérifie la santé de la DB
 */
async function healthCheck() {
  try {
    if (config.database.type === 'postgres') {
      await db.query('SELECT 1');
    } else {
      db.prepare('SELECT 1').get();
    }
    return { status: 'ok' };
  } catch (error) {
    return { status: 'error', message: error.message };
  }
}

module.exports = {
  initialize,
  query,
  queryOne,
  execute,
  beginTransaction,
  commit,
  rollback,
  close,
  healthCheck,
  get instance() { return db; }
};
