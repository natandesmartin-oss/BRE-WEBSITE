/**
 * Serveur principal BRE Website
 * Express + services + scheduler
 */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const logger = require('./utils/logger');
const db = require('./database');
const routes = require('./routes');
const scheduler = require('./services/scheduler');
const emailService = require('./services/emailService');

const app = express();

// ===========================================
// MIDDLEWARE DE SÉCURITÉ
// ===========================================

// Helmet pour headers de sécurité
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "http:", "*.googleapis.com", "*.gstatic.com"], // Permet images Google Maps + posts sociaux
      scriptSrc: ["'self'", "'unsafe-inline'", "https://maps.googleapis.com", "https://maps.gstatic.com"], // Permet scripts Google Maps
      connectSrc: ["'self'", "https://maps.googleapis.com"], // Permet connexions API Google Maps
      frameSrc: ["'self'", "https://maps.google.com"], // Permet iframes Google Maps (si nécessaire)
      objectSrc: ["'none'"],
      workerSrc: ["blob:"] // Permet Web Workers pour Google Maps
    }
  },
  crossOriginEmbedderPolicy: false // Permet embed images externes
}));

// CORS — origines autorisées selon l'environnement
const allowedOrigins = config.env === 'development'
  ? true // Autorise tout en développement local
  : [
      config.site.url,                          // https://batiment-renovation-electricite.fr
      'https://www.batiment-renovation-electricite.fr'
    ];

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  optionsSuccessStatus: 200
}));

// Parse JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ===========================================
// LOGGING DES REQUÊTES (dev seulement)
// ===========================================

if (config.env === 'development') {
  app.use((req, res, next) => {
    logger.debug(`${req.method} ${req.path}`);
    next();
  });
}

// ===========================================
// FICHIERS STATIQUES (Frontend)
// ===========================================

const frontendPath = path.join(__dirname, '../../frontend/public');
const adminPath = path.join(__dirname, '../../frontend/admin');

// Serve frontend
app.use(express.static(frontendPath));

// Serve admin panel
// Note: La protection se fait côté client (auth-guard.js) et côté API (verifyToken)
// Les fichiers HTML sont accessibles mais inutilisables sans token JWT valide
app.use('/admin', express.static(adminPath));

// ===========================================
// ROUTES API
// ===========================================

app.use(routes);

// ===========================================
// SPA FALLBACK (pour routing client-side si besoin)
// ===========================================

app.get('*', (req, res) => {
  // Si c'est une route admin, serve admin/index.html
  if (req.path.startsWith('/admin')) {
    res.sendFile(path.join(adminPath, 'index.html'));
  }
  // Sinon serve le frontend principal
  else if (!req.path.startsWith('/api') && !req.path.startsWith('/health') && !req.path.startsWith('/metrics')) {
    res.sendFile(path.join(frontendPath, 'index.html'));
  }
  else {
    res.status(404).json({ error: 'Not found' });
  }
});

// ===========================================
// GESTION DES ERREURS
// ===========================================

app.use((err, req, res, next) => {
  logger.error('Erreur serveur:', err);

  res.status(err.status || 500).json({
    error: config.env === 'production' ? 'Erreur serveur' : err.message,
    ...(config.env === 'development' && { stack: err.stack })
  });
});

// ===========================================
// INITIALISATION ET DÉMARRAGE
// ===========================================

async function start() {
  try {
    logger.info('='.repeat(50));
    logger.info('Démarrage BRA Website Server');
    logger.info('='.repeat(50));

    // 1. Initialise la base de données
    logger.info('Initialisation base de données...');
    await db.initialize();

    // 2. Initialise le service email
    logger.info('Initialisation service email...');
    emailService.initialize();

    // 3. Démarre le scheduler de synchronisation
    logger.info('Démarrage scheduler...');
    scheduler.start();

    // 4. Démarre le serveur HTTP
    const server = app.listen(config.port, config.host, () => {
      logger.info('='.repeat(50));
      logger.info(`✓ Serveur démarré avec succès`);
      logger.info(`  Environnement: ${config.env}`);
      logger.info(`  URL: http://${config.host}:${config.port}`);
      logger.info(`  Admin: http://${config.host}:${config.port}/admin`);
      logger.info(`  Health: http://${config.host}:${config.port}/health`);
      logger.info(`  Database: ${config.database.type}`);
      logger.info(`  AI Mode: ${config.ai.mode}`);
      logger.info('='.repeat(50));
    });

    // Gestion arrêt gracieux
    const shutdown = async (signal) => {
      logger.info(`\nSignal ${signal} reçu, arrêt gracieux...`);

      // Arrête le scheduler
      scheduler.stop();

      // Ferme le serveur HTTP
      server.close(async () => {
        logger.info('Serveur HTTP fermé');

        // Ferme la DB
        await db.close();

        logger.info('Arrêt terminé');
        process.exit(0);
      });

      // Force l'arrêt après 10s
      setTimeout(() => {
        logger.error('Arrêt forcé après timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    logger.error('Erreur fatale au démarrage:', error);
    process.exit(1);
  }
}

// Démarre le serveur
if (require.main === module) {
  start();
}

module.exports = app;
