/**
 * Middleware d'authentification pour l'admin panel
 * Utilise Basic Auth simple
 */

const config = require('../config');
const logger = require('../utils/logger');

/**
 * Vérifie l'authentification Basic Auth
 */
function basicAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Basic ')) {
    return unauthorized(res);
  }

  try {
    // Décode le header Basic Auth
    const base64Credentials = authHeader.split(' ')[1];
    const credentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
    const [username, password] = credentials.split(':');

    // Vérifie les credentials
    if (username === config.security.adminUser && password === config.security.adminPassword) {
      logger.debug('Authentification admin réussie');
      return next();
    }

    logger.warn('Tentative d\'authentification admin échouée', { username });
    return unauthorized(res);

  } catch (error) {
    logger.error('Erreur authentification:', error);
    return unauthorized(res);
  }
}

/**
 * Retourne une réponse 401 Unauthorized
 */
function unauthorized(res) {
  res.set('WWW-Authenticate', 'Basic realm="BRA Admin Panel"');
  return res.status(401).json({
    error: 'Authentification requise'
  });
}

module.exports = {
  basicAuth
};
