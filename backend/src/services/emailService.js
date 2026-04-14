/**
 * Service d'envoi d'emails via Resend
 * https://resend.com
 */

'use strict';

const { Resend } = require('resend');
const config = require('../config');
const logger = require('../utils/logger');

let resend = null;

/**
 * Initialise le client Resend
 */
function initialize() {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    logger.warn('RESEND_API_KEY manquante - emails désactivés');
    return;
  }

  resend = new Resend(apiKey);
  logger.info('✓ Service email initialisé (Resend)');
}

/**
 * Envoie un email de notification de contact
 * @param {Object} contactData - { name, email, phone, message }
 * @returns {Promise<{success: boolean, id?: string, error?: string}>}
 */
async function sendContactNotification(contactData) {
  if (!resend) {
    logger.warn('Client Resend non initialisé, email non envoyé');
    return { success: false, error: 'Service email non configuré' };
  }

  try {
    const { name, phone, email, message } = contactData;

    const from = process.env.RESEND_FROM || 'onboarding@resend.dev';
    const to   = config.email.contactEmail;

    const receivedAt = new Date().toLocaleString('fr-FR', {
      weekday: 'long', year: 'numeric', month: 'long',
      day: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const { data, error } = await resend.emails.send({
      from,
      to,
      reply_to: `${name} <${email}>`,
      subject: `📩 Nouveau message de contact — ${name}`,
      html: buildEmailHtml({ name, email, phone, message, receivedAt }),
      text: buildEmailText({ name, email, phone, message, receivedAt })
    });

    if (error) {
      logger.error('Erreur Resend:', error);
      return { success: false, error: error.message };
    }

    logger.info('Email envoyé via Resend:', { id: data.id, to, from: email });
    return { success: true, id: data.id };

  } catch (err) {
    logger.error('Exception envoi email:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Vérifie que la clé API est configurée
 * @returns {{status: string, error?: string}}
 */
async function verifyConnection() {
  if (!resend) {
    return { status: 'not_configured' };
  }

  try {
    // Resend n'a pas de méthode verify() — on tente de lister les domaines
    // pour valider que la clé API est valide.
    // Les clés restreintes (sending-only) retournent une erreur 403 sur cette
    // route mais sont parfaitement valides pour envoyer des emails.
    const { error } = await resend.domains.list();
    if (error) {
      const isRestricted = /restricted|permission|forbidden|401|403/i.test(error.message || '');
      if (isRestricted) {
        // Clé valide mais restreinte à l'envoi uniquement — email fonctionnel
        return { status: 'ok', note: 'sending-only key' };
      }
      return { status: 'error', error: error.message };
    }
    return { status: 'ok' };
  } catch (err) {
    const isRestricted = /restricted|permission|forbidden/i.test(err.message || '');
    if (isRestricted) {
      return { status: 'ok', note: 'sending-only key' };
    }
    return { status: 'error', error: err.message };
  }
}

// ============================================================
// TEMPLATES EMAIL
// ============================================================

function buildEmailHtml({ name, email, phone, message, receivedAt }) {
  const siteUrl = (config.site && config.site.url) || 'https://batiment-renovation-amenagement.fr';
  const msgSafe = message
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Nouveau message de contact</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6fb;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(14,23,106,0.10);">

          <!-- HEADER -->
          <tr>
            <td style="background:linear-gradient(135deg,#0e176a 0%,#1a2580 100%);padding:36px 40px;text-align:center;">
              <div style="display:inline-block;background:rgba(180,159,64,0.15);border:1px solid rgba(180,159,64,0.4);border-radius:8px;padding:8px 18px;margin-bottom:16px;">
                <span style="color:#b49f40;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">Formulaire de contact</span>
              </div>
              <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:700;letter-spacing:-0.5px;">Nouveau message reçu</h1>
              <p style="margin:8px 0 0;color:rgba(255,255,255,0.65);font-size:14px;">BRA — Bâtiment Rénovation Aménagement</p>
            </td>
          </tr>

          <!-- EXPÉDITEUR -->
          <tr>
            <td style="padding:28px 40px 0;">
              <table width="100%" cellpadding="16" cellspacing="0" style="background:#f0f4ff;border-left:4px solid #0e176a;border-radius:0 8px 8px 0;">
                <tr>
                  <td>
                    <p style="margin:0 0 2px;font-size:11px;color:#8892b0;text-transform:uppercase;letter-spacing:1px;font-weight:600;">De la part de</p>
                    <p style="margin:0;font-size:18px;font-weight:700;color:#0e176a;">${name}</p>
                  </td>
                  <td align="right">
                    <a href="mailto:${email}" style="display:inline-block;background:#0e176a;color:#ffffff;padding:8px 16px;border-radius:6px;text-decoration:none;font-size:13px;font-weight:600;">Répondre</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- COORDONNÉES -->
          <tr>
            <td style="padding:24px 40px 0;">
              <h2 style="margin:0 0 16px;font-size:13px;font-weight:700;color:#8892b0;text-transform:uppercase;letter-spacing:1.5px;">Coordonnées</h2>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="50%" style="padding-bottom:12px;vertical-align:top;">
                    <p style="margin:0 0 3px;font-size:11px;color:#b49f40;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Email</p>
                    <a href="mailto:${email}" style="color:#0e176a;text-decoration:none;font-size:14px;font-weight:500;">${email}</a>
                  </td>
                  ${phone ? `
                  <td width="50%" style="padding-bottom:12px;vertical-align:top;">
                    <p style="margin:0 0 3px;font-size:11px;color:#b49f40;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Téléphone</p>
                    <a href="tel:${phone}" style="color:#0e176a;text-decoration:none;font-size:14px;font-weight:500;">${phone}</a>
                  </td>
                  ` : '<td width="50%"></td>'}
                </tr>
              </table>
            </td>
          </tr>

          <!-- MESSAGE -->
          <tr>
            <td style="padding:24px 40px;">
              <h2 style="margin:0 0 12px;font-size:13px;font-weight:700;color:#8892b0;text-transform:uppercase;letter-spacing:1.5px;">Message</h2>
              <div style="background:#f8f9fa;border-radius:8px;padding:20px 24px;border:1px solid #e8ecf0;">
                <p style="margin:0;color:#2d3748;font-size:15px;line-height:1.7;white-space:pre-wrap;">${msgSafe}</p>
              </div>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background:#f8f9fa;border-top:1px solid #e8ecf0;padding:20px 40px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <p style="margin:0;font-size:12px;color:#8892b0;">Reçu le <strong style="color:#64748b;">${receivedAt}</strong></p>
                    <p style="margin:4px 0 0;font-size:12px;color:#8892b0;">Via <a href="${siteUrl}" style="color:#0e176a;text-decoration:none;">${siteUrl}</a></p>
                  </td>
                  <td align="right">
                    <p style="margin:0;font-size:11px;color:#b0bec5;">BRA — Auriol, 13390</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildEmailText({ name, email, phone, message, receivedAt }) {
  const siteUrl = (config.site && config.site.url) || 'https://batiment-renovation-amenagement.fr';
  return `
NOUVEAU MESSAGE DE CONTACT — BRA Website
=========================================

De      : ${name}
Email   : ${email}
${phone ? `Tél     : ${phone}` : ''}

MESSAGE :
---------
${message}

-----------------------------------------
Reçu le ${receivedAt}
Via ${siteUrl}
`.trim();
}

/**
 * Envoie une réponse à un client depuis l'admin
 * @param {Object} opts - { to, toName, subject, body, originalMessage, originalDate }
 */
async function sendReply({ to, toName, subject, body, originalMessage, originalDate }) {
  if (!resend) return { success: false, error: 'Service email non configuré' };

  try {
    const from = process.env.RESEND_FROM || 'onboarding@resend.dev';
    const sentAt = new Date(originalDate).toLocaleString('fr-FR', {
      day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    const html = `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(14,23,106,.1);">
        <tr>
          <td style="background:linear-gradient(135deg,#0e176a,#1a2580);padding:32px 40px;text-align:center;">
            <h1 style="margin:0;color:#fff;font-size:22px;font-weight:700;">BRA — Bâtiment Rénovation Aménagement</h1>
            <p style="margin:8px 0 0;color:rgba(255,255,255,.65);font-size:13px;">Réponse à votre message</p>
          </td>
        </tr>
        <tr>
          <td style="padding:32px 40px;">
            <p style="margin:0 0 16px;color:#1f2937;font-size:15px;">Bonjour <strong>${toName}</strong>,</p>
            <div style="color:#374151;font-size:15px;line-height:1.7;white-space:pre-wrap;">${body.replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>')}</div>
          </td>
        </tr>
        <tr>
          <td style="padding:0 40px 32px;">
            <div style="background:#f8f9fa;border-left:3px solid #d1d5db;border-radius:0 6px 6px 0;padding:16px 20px;margin-top:24px;">
              <p style="margin:0 0 8px;font-size:11px;color:#9ca3af;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Votre message du ${sentAt}</p>
              <p style="margin:0;color:#6b7280;font-size:13px;line-height:1.6;white-space:pre-wrap;">${originalMessage.replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>')}</p>
            </div>
          </td>
        </tr>
        <tr>
          <td style="background:#f8f9fa;border-top:1px solid #e8ecf0;padding:16px 40px;text-align:center;">
            <p style="margin:0;font-size:12px;color:#9ca3af;">BRA — 712 Chemin du Pont de Saint Claude, Auriol 13390</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

    const { data, error } = await resend.emails.send({
      from,
      to,
      subject,
      html,
      text: `${body}\n\n---\nVotre message du ${sentAt} :\n${originalMessage}`
    });

    if (error) return { success: false, error: error.message };
    return { success: true, id: data.id };

  } catch (err) {
    logger.error('Erreur sendReply:', err);
    return { success: false, error: err.message };
  }
}

module.exports = {
  initialize,
  sendContactNotification,
  sendReply,
  verifyConnection
};
