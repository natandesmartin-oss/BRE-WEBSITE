/**
 * Routes principales de l'application
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const config = require('../config');

// Controllers
const projectsController = require('../controllers/projectsController');
const contactController = require('../controllers/contactController');
const adminController = require('../controllers/adminController');
const healthController = require('../controllers/healthController');

// Routes d'authentification
const authRoutes = require('./auth');

// Middleware
const { basicAuth } = require('../middleware/auth');
const { verifyToken } = require('../middleware/authJWT');
const { uploadSingle, handleUpload } = require('../middleware/uploadMiddleware');
const {
  validateContact,
  validateProject,
  validateConfig,
  validateProjectsQuery,
  validateProjectId
} = require('../middleware/validation');

const router = express.Router();

// ===========================================
// RATE LIMITING
// ===========================================

// Rate limiter général (API publique)
const generalLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: { error: 'Trop de requêtes, réessayez plus tard' },
  standardHeaders: true,
  legacyHeaders: false
});

// Rate limiter strict pour contact (anti-spam)
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 heure
  max: 5, // 5 messages max par heure
  message: { error: 'Trop de messages envoyés, réessayez dans une heure' },
  skipSuccessfulRequests: false
});

// ===========================================
// AUTHENTIFICATION
// ===========================================

router.use('/api/auth', authRoutes);

// ===========================================
// HEALTH & MONITORING
// ===========================================

router.get('/health', healthController.healthCheck);
router.get('/metrics', healthController.metrics);

// ===========================================
// API PUBLIQUE
// ===========================================

// Projets
router.get('/api/projects', generalLimiter, validateProjectsQuery, projectsController.getProjects);
router.get('/api/projects/:id', generalLimiter, validateProjectId, projectsController.getProjectById);

// Contact
router.post('/api/contact', contactLimiter, validateContact, contactController.submitContact);

// Health détaillé (public mais avec rate limit)
router.get('/api/health/detailed', generalLimiter, healthController.detailedHealthCheck);

// ===========================================
// API ADMIN (protégée par JWT)
// ===========================================

// Synchronisation
router.post('/api/admin/sync', verifyToken, adminController.triggerSync);
router.get('/api/admin/sync-history', verifyToken, adminController.getSyncHistory);

// Upload d'images (compressées par sharp)
router.post('/api/admin/upload', verifyToken, uploadSingle, handleUpload);

// Projets (CRUD complet)
router.get('/api/admin/projects', verifyToken, adminController.getAllProjects);
router.post('/api/admin/projects', verifyToken, validateProject, adminController.createProject);
router.patch('/api/admin/projects/:id', verifyToken, validateProjectId, validateProject, adminController.updateProject);
router.delete('/api/admin/projects/:id', verifyToken, validateProjectId, adminController.deleteProject);

// Configuration
router.get('/api/admin/config', verifyToken, adminController.getConfig);
router.patch('/api/admin/config', verifyToken, validateConfig, adminController.updateConfig);

// Messages de contact — boîte mail complète
router.get('/api/admin/messages',                    verifyToken, adminController.getMessages);
router.patch('/api/admin/messages/:id/read',         verifyToken, adminController.markMessageRead);
router.patch('/api/admin/messages/:id/archive',      verifyToken, adminController.archiveMessage);
router.patch('/api/admin/messages/:id/flag',         verifyToken, adminController.flagMessage);
router.patch('/api/admin/messages/:id/trash',        verifyToken, adminController.trashMessage);
router.patch('/api/admin/messages/:id/folder',       verifyToken, adminController.moveToFolder);
router.post('/api/admin/messages/:id/reply-log',     verifyToken, adminController.replyLog);
router.get('/api/admin/messages/:id/replies',        verifyToken, adminController.getReplies);
router.delete('/api/admin/messages/trash/empty',     verifyToken, adminController.emptyTrash);
router.delete('/api/admin/messages/:id',             verifyToken, adminController.deleteMessage);

// Dossiers
router.get('/api/admin/messages/folders',            verifyToken, adminController.getFolders);
router.post('/api/admin/messages/folders',           verifyToken, adminController.createFolder);
router.patch('/api/admin/messages/folders/:id',      verifyToken, adminController.updateFolder);
router.delete('/api/admin/messages/folders/:id',     verifyToken, adminController.deleteFolder);

// ===========================================
// 404 pour API
// ===========================================

router.use('/api/*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint non trouvé'
  });
});

module.exports = router;
