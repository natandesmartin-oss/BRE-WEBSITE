/**
 * Middleware d'authentification JWT ultra-sécurisé
 * - Tokens JWT avec expiration
 * - Rate limiting sur login
 * - Logs de sécurité
 * - Protection contre brute force
 */

const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const db = require('../database');
const config = require('../config');
const logger = require('../utils/logger');

const JWT_SECRET = process.env.JWT_SECRET || 'changez_ce_secret_en_production_12345678';
const TOKEN_EXPIRY = '30m'; // 30 minutes
const REFRESH_TOKEN_EXPIRY = '7d'; // 7 jours
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000; // 15 minutes

/**
 * Authentifie un utilisateur et génère des tokens JWT
 */
async function login(req, res) {
  const { username, password } = req.body;
  const ipAddress = req.ip;
  const userAgent = req.headers['user-agent'];

  try {
    // Vérifie que les champs sont présents
    if (!username || !password) {
      logSecurityEvent('LOGIN_ATTEMPT', username, ipAddress, userAgent, false, 'Champs manquants');
      return res.status(400).json({ error: 'Username et password requis' });
    }

    // Récupère l'utilisateur
    const user = await db.queryOne('SELECT * FROM users WHERE username = ?', [username]);

    if (!user) {
      logSecurityEvent('LOGIN_ATTEMPT', username, ipAddress, userAgent, false, 'Utilisateur introuvable');
      return res.status(401).json({ error: 'Identifiants invalides' });
    }

    // Vérifie si le compte est verrouillé
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      const remainingTime = Math.ceil((new Date(user.locked_until) - new Date()) / 60000);
      logSecurityEvent('LOGIN_BLOCKED', username, ipAddress, userAgent, false, `Compte verrouillé (${remainingTime}min restantes)`);
      return res.status(429).json({
        error: `Compte temporairement verrouillé. Réessayez dans ${remainingTime} minutes.`,
        lockedUntil: user.locked_until
      });
    }

    // Vérifie le mot de passe avec bcrypt
    const passwordValid = await bcrypt.compare(password, user.password_hash);

    if (!passwordValid) {
      // Incrémente les tentatives échouées
      const newAttempts = user.login_attempts + 1;

      if (newAttempts >= MAX_LOGIN_ATTEMPTS) {
        // Verrouille le compte
        const lockedUntil = new Date(Date.now() + LOCK_TIME).toISOString();
        await db.execute('UPDATE users SET login_attempts = ?, locked_until = ? WHERE id = ?',
          [newAttempts, lockedUntil, user.id]);

        logSecurityEvent('ACCOUNT_LOCKED', username, ipAddress, userAgent, false,
          `${MAX_LOGIN_ATTEMPTS} tentatives échouées`);

        return res.status(429).json({
          error: `Trop de tentatives échouées. Compte verrouillé pendant 15 minutes.`,
          lockedUntil
        });
      } else {
        await db.execute('UPDATE users SET login_attempts = ? WHERE id = ?',
          [newAttempts, user.id]);

        logSecurityEvent('LOGIN_ATTEMPT', username, ipAddress, userAgent, false,
          `Mot de passe invalide (tentative ${newAttempts}/${MAX_LOGIN_ATTEMPTS})`);

        return res.status(401).json({
          error: 'Identifiants invalides',
          attemptsRemaining: MAX_LOGIN_ATTEMPTS - newAttempts
        });
      }
    }

    // ✅ Authentification réussie !

    // Réinitialise les tentatives et déverrouille
    await db.execute('UPDATE users SET login_attempts = 0, locked_until = NULL, last_login = CURRENT_TIMESTAMP WHERE id = ?',
      [user.id]);

    // Génère les tokens JWT
    const accessToken = jwt.sign(
      { userId: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: TOKEN_EXPIRY }
    );

    const refreshToken = jwt.sign(
      { userId: user.id, type: 'refresh' },
      JWT_SECRET,
      { expiresIn: REFRESH_TOKEN_EXPIRY }
    );

    // Enregistre la session
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 minutes
    await db.execute(`
      INSERT INTO sessions (user_id, token, refresh_token, expires_at, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [user.id, accessToken, refreshToken, expiresAt, ipAddress, userAgent]);

    logSecurityEvent('LOGIN_SUCCESS', username, ipAddress, userAgent, true, 'Connexion réussie');

    logger.info(`✓ Login réussi: ${username} depuis ${ipAddress}`);

    res.json({
      success: true,
      accessToken,
      refreshToken,
      expiresIn: 1800, // 30 minutes en secondes
      user: {
        username: user.username,
        role: user.role
      }
    });

  } catch (error) {
    logger.error('Erreur login:', error);
    logSecurityEvent('LOGIN_ERROR', username, ipAddress, userAgent, false, error.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

/**
 * Middleware de vérification du token JWT
 */
async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token manquant' });
  }

  const token = authHeader.substring(7);

  try {
    // Vérifie le token JWT
    const decoded = jwt.verify(token, JWT_SECRET);

    // Vérifie que la session existe et n'est pas expirée
    const session = await db.queryOne("SELECT * FROM sessions WHERE token = ? AND datetime(expires_at) > datetime('now')",
      [token]);

    if (!session) {
      return res.status(401).json({ error: 'Session expirée ou invalide' });
    }

    // Ajoute les infos utilisateur à la requête
    req.user = decoded;
    next();

  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expiré', expired: true });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Token invalide' });
    }

    logger.error('Erreur vérification token:', error);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
}

/**
 * Refresh un access token expiré avec le refresh token
 */
async function refreshAccessToken(req, res) {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token requis' });
  }

  try {
    // Vérifie le refresh token
    const decoded = jwt.verify(refreshToken, JWT_SECRET);

    if (decoded.type !== 'refresh') {
      return res.status(401).json({ error: 'Token invalide' });
    }

    // Vérifie que la session existe
    const session = await db.queryOne('SELECT * FROM sessions WHERE refresh_token = ?',
      [refreshToken]);

    if (!session) {
      return res.status(401).json({ error: 'Session invalide' });
    }

    // Récupère l'utilisateur
    const user = await db.queryOne('SELECT * FROM users WHERE id = ?', [decoded.userId]);

    if (!user) {
      return res.status(401).json({ error: 'Utilisateur introuvable' });
    }

    // Génère un nouveau access token
    const newAccessToken = jwt.sign(
      { userId: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: TOKEN_EXPIRY }
    );

    // Met à jour la session
    const newExpiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    await db.execute('UPDATE sessions SET token = ?, expires_at = ? WHERE refresh_token = ?',
      [newAccessToken, newExpiresAt, refreshToken]);

    logger.info(`✓ Token refreshé: ${user.username}`);

    res.json({
      success: true,
      accessToken: newAccessToken,
      expiresIn: 1800
    });

  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Refresh token expiré, reconnectez-vous' });
    }

    logger.error('Erreur refresh token:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

/**
 * Déconnexion - Révoque la session
 */
async function logout(req, res) {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);

    // Supprime la session
    await db.execute('DELETE FROM sessions WHERE token = ?', [token]);

    logger.info(`✓ Déconnexion: ${req.user?.username || 'unknown'}`);
  }

  res.json({ success: true, message: 'Déconnecté' });
}

/**
 * Log un événement de sécurité
 */
async function logSecurityEvent(eventType, username, ipAddress, userAgent, success, details) {
  try {
    await db.execute(`
      INSERT INTO security_logs (event_type, username, ip_address, user_agent, success, details)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [eventType, username, ipAddress, userAgent, success ? 1 : 0, details]);
  } catch (error) {
    logger.error('Erreur log sécurité:', error);
  }
}

/**
 * Nettoie les sessions expirées (à appeler régulièrement)
 */
async function cleanExpiredSessions() {
  try {
    const result = await db.execute("DELETE FROM sessions WHERE datetime(expires_at) < datetime('now')");
    if (result.changes > 0) {
      logger.info(`✓ ${result.changes} session(s) expirée(s) nettoyée(s)`);
    }
  } catch (error) {
    logger.error('Erreur nettoyage sessions:', error);
  }
}

module.exports = {
  login,
  verifyToken,
  refreshAccessToken,
  logout,
  cleanExpiredSessions
};
