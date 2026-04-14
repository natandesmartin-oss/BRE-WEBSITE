/**
 * Routes d'authentification
 */

const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const authJWT = require('../middleware/authJWT');
const logger = require('../utils/logger');

// Rate limiter strict pour le login (max 5 tentatives / 15 minutes)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // max 5 requêtes
  message: {
    error: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Rate limit dépassé pour IP: ${req.ip}`);
    res.status(429).json({
      error: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.',
      retryAfter: 900 // secondes
    });
  }
});

// POST /api/auth/login - Connexion
router.post('/login',
  loginLimiter,
  [
    body('username')
      .trim()
      .notEmpty().withMessage('Username requis')
      .isLength({ min: 3, max: 50 }).withMessage('Username invalide'),
    body('password')
      .notEmpty().withMessage('Password requis')
      .isLength({ min: 6, max: 100 }).withMessage('Password invalide')
  ],
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Données invalides',
        details: errors.array()
      });
    }
    next();
  },
  authJWT.login
);

// POST /api/auth/refresh - Refresh token
router.post('/refresh',
  [
    body('refreshToken').notEmpty().withMessage('Refresh token requis')
  ],
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Refresh token requis'
      });
    }
    next();
  },
  authJWT.refreshAccessToken
);

// POST /api/auth/logout - Déconnexion
router.post('/logout', authJWT.verifyToken, authJWT.logout);

// GET /api/auth/me - Infos utilisateur connecté
router.get('/me', authJWT.verifyToken, (req, res) => {
  res.json({
    user: {
      username: req.user.username,
      role: req.user.role
    }
  });
});

module.exports = router;
