/**
 * Controller pour le formulaire de contact
 */

const db = require('../database');
const logger = require('../utils/logger');
const emailService = require('../services/emailService');

/**
 * Traite une soumission de formulaire de contact
 * POST /api/contact
 */
async function submitContact(req, res) {
  try {
    logger.info('=== DEBUT submitContact ===');
    logger.info('Body reçu:', JSON.stringify(req.body));

    const { name, email, phone, message } = req.body;

    // Vérification champs obligatoires
    if (!name || !email || !message) {
      logger.warn('Champs manquants:', { name: !!name, email: !!email, message: !!message });
      return res.status(400).json({ error: 'Champs obligatoires manquants' });
    }

    logger.info('1. Sauvegarde en DB...');
    const result = await db.execute(
      `INSERT INTO contact_messages (name, email, phone, message)
       VALUES (?, ?, ?, ?)`,
      [name, email, phone || null, message]
    );
    logger.info('1. DB OK — id:', result.lastInsertRowid);

    logger.info('2. Envoi email Resend...');
    const emailResult = await emailService.sendContactNotification({
      name,
      email,
      phone,
      message
    });
    logger.info('2. Résultat email:', JSON.stringify(emailResult));

    if (!emailResult.success) {
      logger.warn('Email non envoyé mais message sauvegardé:', emailResult.error);
    }

    logger.info('=== FIN submitContact OK ===');
    res.status(201).json({
      success: true,
      message: 'Message envoyé avec succès',
      id: result.lastInsertRowid
    });

  } catch (error) {
    logger.error('=== ERREUR submitContact ===');
    logger.error('Message:', error.message);
    logger.error('Stack:', error.stack);
    res.status(500).json({
      error: 'Erreur lors de l\'envoi du message',
      message: error.message
    });
  }
}

module.exports = {
  submitContact
};
