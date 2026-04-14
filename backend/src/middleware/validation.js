/**
 * Middleware de validation des inputs
 * Utilise express-validator
 */

const { body, param, query, validationResult } = require('express-validator');
const DOMPurify = require('isomorphic-dompurify');

/**
 * Sanitize HTML pour éviter XSS
 */
function sanitizeHtml(value) {
  if (typeof value !== 'string') return value;
  return DOMPurify.sanitize(value, { ALLOWED_TAGS: [] }); // Supprime tous les tags HTML
}

/**
 * Middleware pour vérifier les erreurs de validation
 */
function checkValidation(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Données invalides',
      details: errors.array()
    });
  }

  next();
}

/**
 * Validations pour le formulaire de contact
 */
const validateContact = [
  body('name')
    .trim()
    .notEmpty().withMessage('Le nom est requis')
    .isLength({ min: 2, max: 100 }).withMessage('Le nom doit contenir entre 2 et 100 caractères')
    .customSanitizer(sanitizeHtml),

  body('email')
    .trim()
    .notEmpty().withMessage('L\'email est requis')
    .isEmail().withMessage('Email invalide')
    .toLowerCase(),

  body('phone')
    .optional({ checkFalsy: true }) // ignore si vide, null, undefined ou "0"
    .trim()
    .matches(/^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/).withMessage('Numéro de téléphone français invalide')
    .customSanitizer(sanitizeHtml),

  body('message')
    .trim()
    .notEmpty().withMessage('Le message est requis')
    .isLength({ min: 10, max: 2000 }).withMessage('Le message doit contenir entre 10 et 2000 caractères')
    .customSanitizer(sanitizeHtml),

  checkValidation
];

/**
 * Validations pour la création/update de projet (admin)
 */
const validateProject = [
  body('title')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Le titre est trop long')
    .customSanitizer(sanitizeHtml),

  body('location')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Le lieu est trop long')
    .customSanitizer(sanitizeHtml),

  body('text_original')
    .optional()
    .trim()
    .isLength({ max: 5000 }).withMessage('Le texte est trop long')
    .customSanitizer(sanitizeHtml),

  body('url')
    .optional()
    .trim()
    .isURL().withMessage('URL invalide'),

  body('is_active')
    .optional()
    .isBoolean().withMessage('is_active doit être un booléen'),

  body('media')
    .optional()
    .custom((value) => {
      if (typeof value === 'string') {
        try {
          JSON.parse(value);
          return true;
        } catch {
          throw new Error('media doit être un JSON valide');
        }
      }
      if (Array.isArray(value)) {
        return true;
      }
      throw new Error('media doit être un array ou JSON string');
    }),

  checkValidation
];

/**
 * Validations pour la configuration (admin)
 */
const validateConfig = [
  body('filter_keyword')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 }).withMessage('Le mot-clé doit contenir entre 1 et 50 caractères')
    .customSanitizer(sanitizeHtml),

  body('sync_auto_enabled')
    .optional()
    .isBoolean().withMessage('sync_auto_enabled doit être un booléen'),

  body('instagram_enabled')
    .optional()
    .isBoolean().withMessage('instagram_enabled doit être un booléen'),

  body('facebook_enabled')
    .optional()
    .isBoolean().withMessage('facebook_enabled doit être un booléen'),

  body('linkedin_enabled')
    .optional()
    .isBoolean().withMessage('linkedin_enabled doit être un booléen'),

  checkValidation
];

/**
 * Validations pour les query params
 */
const validateProjectsQuery = [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('limit doit être entre 1 et 100'),

  query('offset')
    .optional()
    .isInt({ min: 0 }).withMessage('offset doit être >= 0'),

  query('platform')
    .optional()
    .isIn(['instagram', 'facebook', 'linkedin', 'manual']).withMessage('platform invalide'),

  query('is_active')
    .optional()
    .isBoolean().withMessage('is_active doit être un booléen'),

  checkValidation
];

/**
 * Validation pour les IDs (UUID)
 */
const validateProjectId = [
  param('id')
    .isUUID().withMessage('ID invalide'),

  checkValidation
];

module.exports = {
  sanitizeHtml,
  validateContact,
  validateProject,
  validateConfig,
  validateProjectsQuery,
  validateProjectId
};
