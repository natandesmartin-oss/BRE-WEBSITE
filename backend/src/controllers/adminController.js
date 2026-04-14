/**
 * Controller pour l'admin panel
 */

const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const logger = require('../utils/logger');
const syncService = require('../services/syncService');
const aiService = require('../services/aiService');

/**
 * Lance une synchronisation manuelle
 * POST /api/admin/sync
 */
async function triggerSync(req, res) {
  try {
    logger.info('Synchronisation manuelle déclenchée par admin');

    const keyword = req.body.keyword || await syncService.getFilterKeyword();

    // Lance la sync (asynchrone mais on attend le résultat)
    const result = await syncService.syncProjects({ keyword });

    res.json({
      success: result.success,
      stats: result.stats,
      startedAt: result.startedAt,
      completedAt: result.completedAt,
      error: result.error
    });

  } catch (error) {
    logger.error('Erreur triggerSync:', error);
    res.status(500).json({
      error: 'Erreur lors de la synchronisation',
      message: error.message
    });
  }
}

/**
 * Récupère tous les projets (actifs et inactifs) pour l'admin
 * GET /api/admin/projects
 */
async function getAllProjects(req, res) {
  try {
    const projects = await db.query(
      `SELECT * FROM projects ORDER BY created_at DESC`
    );

    const projectsFormatted = projects.map(p => ({
      ...p,
      media: p.media ? JSON.parse(p.media) : [],
      is_active: Boolean(p.is_active)
    }));

    res.json({
      success: true,
      data: projectsFormatted
    });

  } catch (error) {
    logger.error('Erreur getAllProjects:', error);
    res.status(500).json({
      error: 'Erreur serveur',
      message: error.message
    });
  }
}

/**
 * Met à jour un projet
 * PATCH /api/admin/projects/:id
 */
async function updateProject(req, res) {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Vérifie que le projet existe
    const existing = await db.queryOne(
      `SELECT * FROM projects WHERE id = ?`,
      [id]
    );

    if (!existing) {
      return res.status(404).json({
        error: 'Projet non trouvé'
      });
    }

    // Construction dynamique de la requête UPDATE
    const allowedFields = ['title', 'location', 'text_original', 'summary', 'is_active', 'media'];
    const fieldsToUpdate = [];
    const values = [];

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        fieldsToUpdate.push(`${field} = ?`);

        // Traitement spécial pour media (doit être JSON string)
        if (field === 'media') {
          values.push(typeof updates[field] === 'string' ? updates[field] : JSON.stringify(updates[field]));
        }
        // Traitement spécial pour is_active (boolean -> int)
        else if (field === 'is_active') {
          values.push(updates[field] ? 1 : 0);
        }
        else {
          values.push(updates[field]);
        }
      }
    }

    if (fieldsToUpdate.length === 0) {
      return res.status(400).json({
        error: 'Aucun champ à mettre à jour'
      });
    }

    fieldsToUpdate.push('updated_at = datetime(\'now\')');

    const sql = `UPDATE projects SET ${fieldsToUpdate.join(', ')} WHERE id = ?`;
    values.push(id);

    await db.execute(sql, values);

    logger.info(`Projet ${id} mis à jour par admin`);

    // Retourne le projet mis à jour
    const updated = await db.queryOne(
      `SELECT * FROM projects WHERE id = ?`,
      [id]
    );

    res.json({
      success: true,
      data: {
        ...updated,
        media: updated.media ? JSON.parse(updated.media) : [],
        is_active: Boolean(updated.is_active)
      }
    });

  } catch (error) {
    logger.error('Erreur updateProject:', error);
    res.status(500).json({
      error: 'Erreur lors de la mise à jour',
      message: error.message
    });
  }
}

/**
 * Supprime un projet
 * DELETE /api/admin/projects/:id
 */
async function deleteProject(req, res) {
  try {
    const { id } = req.params;

    const result = await db.execute(
      `DELETE FROM projects WHERE id = ?`,
      [id]
    );

    if (result.changes === 0) {
      return res.status(404).json({
        error: 'Projet non trouvé'
      });
    }

    logger.info(`Projet ${id} supprimé par admin`);

    res.json({
      success: true,
      message: 'Projet supprimé'
    });

  } catch (error) {
    logger.error('Erreur deleteProject:', error);
    res.status(500).json({
      error: 'Erreur lors de la suppression',
      message: error.message
    });
  }
}

/**
 * Crée un projet manuel
 * POST /api/admin/projects
 */
async function createProject(req, res) {
  try {
    const { title, location, text_original, url, media } = req.body;

    const id = uuidv4();
    const created_at = new Date().toISOString();

    // Génère un résumé si text_original fourni
    let summary = '';
    if (text_original) {
      summary = await aiService.generateSummary(text_original);
    }

    const mediaJson = typeof media === 'string' ? media : JSON.stringify(media || []);

    await db.execute(
      `INSERT INTO projects (
        id, platform, platform_post_id, url, created_at,
        title, location, text_original, summary, media, is_active
      ) VALUES (?, 'manual', NULL, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        id,
        url || '',
        created_at,
        title || 'Projet manuel',
        location || 'Non renseigné',
        text_original || '',
        summary,
        mediaJson
      ]
    );

    logger.info(`Projet manuel ${id} créé par admin`);

    const created = await db.queryOne(
      `SELECT * FROM projects WHERE id = ?`,
      [id]
    );

    res.status(201).json({
      success: true,
      data: {
        ...created,
        media: created.media ? JSON.parse(created.media) : [],
        is_active: Boolean(created.is_active)
      }
    });

  } catch (error) {
    logger.error('Erreur createProject:', error);
    res.status(500).json({
      error: 'Erreur lors de la création',
      message: error.message
    });
  }
}

/**
 * Récupère la configuration
 * GET /api/admin/config
 */
async function getConfig(req, res) {
  try {
    const configs = await db.query(`SELECT key, value FROM config`);

    const configObj = {};
    configs.forEach(c => {
      configObj[c.key] = c.value;
    });

    res.json({
      success: true,
      data: configObj
    });

  } catch (error) {
    logger.error('Erreur getConfig:', error);
    res.status(500).json({
      error: 'Erreur serveur',
      message: error.message
    });
  }
}

/**
 * Met à jour la configuration
 * PATCH /api/admin/config
 */
async function updateConfig(req, res) {
  try {
    const updates = req.body;

    const allowedKeys = [
      'filter_keyword',
      'sync_auto_enabled',
      'instagram_enabled',
      'facebook_enabled',
      'linkedin_enabled'
    ];

    for (const key of Object.keys(updates)) {
      if (allowedKeys.includes(key)) {
        const value = typeof updates[key] === 'boolean' ? updates[key].toString() : updates[key];

        await db.execute(
          `INSERT INTO config (key, value) VALUES (?, ?)
           ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = datetime('now')`,
          [key, value, value]
        );
      }
    }

    logger.info('Configuration mise à jour par admin');

    // Retourne la config mise à jour
    const configs = await db.query(`SELECT key, value FROM config`);
    const configObj = {};
    configs.forEach(c => {
      configObj[c.key] = c.value;
    });

    res.json({
      success: true,
      data: configObj
    });

  } catch (error) {
    logger.error('Erreur updateConfig:', error);
    res.status(500).json({
      error: 'Erreur lors de la mise à jour',
      message: error.message
    });
  }
}

/**
 * Récupère l'historique des syncs
 * GET /api/admin/sync-history
 */
async function getSyncHistory(req, res) {
  try {
    const limit = parseInt(req.query.limit, 10) || 20;
    const history = await syncService.getSyncHistory(limit);

    res.json({
      success: true,
      data: history
    });

  } catch (error) {
    logger.error('Erreur getSyncHistory:', error);
    res.status(500).json({
      error: 'Erreur serveur',
      message: error.message
    });
  }
}

/**
 * Récupère les messages selon le filtre (boîte, dossier, archivés, flagués, corbeille)
 * GET /api/admin/messages?box=inbox|archive|flagged|trash&folder_id=X
 */
async function getMessages(req, res) {
  try {
    const { box = 'inbox', folder_id, offset = 0, limit = 50 } = req.query;
    const safeOffset = Math.max(0, parseInt(offset, 10) || 0);
    const safeLimit  = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));

    let where = 'deleted = 0';
    const whereParams = [];
    if (box === 'trash')    where = 'deleted = 1';
    else if (box === 'archive') where = 'deleted = 0 AND archived = 1';
    else if (box === 'flagged') where = 'deleted = 0 AND flagged = 1';
    else if (box === 'folder' && folder_id) {
      where = 'deleted = 0 AND cm.folder_id = ?';
      whereParams.push(parseInt(folder_id, 10));
    }
    else where = 'deleted = 0 AND archived = 0'; // inbox

    const messages = await db.query(
      `SELECT cm.*, mf.name as folder_name, mf.color as folder_color, mf.icon as folder_icon
       FROM contact_messages cm
       LEFT JOIN message_folders mf ON cm.folder_id = mf.id
       WHERE ${where}
       ORDER BY cm.created_at DESC LIMIT ? OFFSET ?`,
      [...whereParams, safeLimit, safeOffset]
    );

    // Comptes pour la sidebar
    const counts = await db.query(`
      SELECT
        SUM(CASE WHEN deleted=0 AND archived=0 THEN 1 ELSE 0 END) as inbox,
        SUM(CASE WHEN deleted=0 AND archived=0 AND read=0 THEN 1 ELSE 0 END) as unread,
        SUM(CASE WHEN deleted=0 AND archived=1 THEN 1 ELSE 0 END) as archived,
        SUM(CASE WHEN deleted=0 AND flagged=1 THEN 1 ELSE 0 END) as flagged,
        SUM(CASE WHEN deleted=1 THEN 1 ELSE 0 END) as trash
      FROM contact_messages
    `);

    res.json({
      success: true,
      data: messages.map(m => ({
        ...m,
        read:     Boolean(m.read),
        replied:  Boolean(m.replied),
        archived: Boolean(m.archived),
        flagged:  Boolean(m.flagged),
        deleted:  Boolean(m.deleted)
      })),
      counts: counts[0] || {},
      pagination: {
        offset: safeOffset,
        limit:  safeLimit,
        hasMore: messages.length === safeLimit
      }
    });

  } catch (error) {
    logger.error('Erreur getMessages:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Marque un message comme lu ou non lu
 * PATCH /api/admin/messages/:id/read
 * Body: { read: true|false }  (défaut: true pour rétro-compatibilité)
 */
async function markMessageRead(req, res) {
  try {
    const { id } = req.params;
    const { read = true } = req.body || {};
    await db.execute(`UPDATE contact_messages SET read = ? WHERE id = ?`, [read ? 1 : 0, id]);
    res.json({ success: true });
  } catch (error) {
    logger.error('Erreur markMessageRead:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Archive ou désarchive un message
 * PATCH /api/admin/messages/:id/archive
 */
async function archiveMessage(req, res) {
  try {
    const { id } = req.params;
    const { archived = true } = req.body;
    await db.execute(
      `UPDATE contact_messages SET archived = ?, read = 1 WHERE id = ?`,
      [archived ? 1 : 0, id]
    );
    res.json({ success: true });
  } catch (error) {
    logger.error('Erreur archiveMessage:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Marque / démarque un drapeau sur un message
 * PATCH /api/admin/messages/:id/flag
 */
async function flagMessage(req, res) {
  try {
    const { id } = req.params;
    const { flagged = true } = req.body;
    await db.execute(
      `UPDATE contact_messages SET flagged = ? WHERE id = ?`,
      [flagged ? 1 : 0, id]
    );
    res.json({ success: true });
  } catch (error) {
    logger.error('Erreur flagMessage:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Déplace dans la corbeille ou restaure
 * PATCH /api/admin/messages/:id/trash
 */
async function trashMessage(req, res) {
  try {
    const { id } = req.params;
    const { deleted = true } = req.body;
    await db.execute(
      `UPDATE contact_messages SET deleted = ? WHERE id = ?`,
      [deleted ? 1 : 0, id]
    );
    res.json({ success: true });
  } catch (error) {
    logger.error('Erreur trashMessage:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Supprime définitivement un message (corbeille uniquement)
 * DELETE /api/admin/messages/:id
 */
async function deleteMessage(req, res) {
  try {
    const { id } = req.params;
    await db.execute(`DELETE FROM contact_messages WHERE id = ? AND deleted = 1`, [id]);
    res.json({ success: true });
  } catch (error) {
    logger.error('Erreur deleteMessage:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Vide la corbeille entièrement
 * DELETE /api/admin/messages/trash/empty
 */
async function emptyTrash(req, res) {
  try {
    await db.execute(`DELETE FROM contact_messages WHERE deleted = 1`);
    res.json({ success: true });
  } catch (error) {
    logger.error('Erreur emptyTrash:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Déplace un message dans un dossier
 * PATCH /api/admin/messages/:id/folder
 */
async function moveToFolder(req, res) {
  try {
    const { id } = req.params;
    const { folder_id } = req.body; // null pour retirer du dossier
    await db.execute(
      `UPDATE contact_messages SET folder_id = ? WHERE id = ?`,
      [folder_id || null, id]
    );
    res.json({ success: true });
  } catch (error) {
    logger.error('Erreur moveToFolder:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Enregistre une note de réponse sans envoi d'email
 * (la réponse est envoyée via le client email de l'admin via mailto:)
 * POST /api/admin/messages/:id/reply-log
 */
async function replyLog(req, res) {
  try {
    const { id } = req.params;
    const { subject, body: replyBody } = req.body;

    if (!replyBody || !replyBody.trim()) {
      return res.status(400).json({ error: 'Le corps est requis' });
    }

    // Marquer comme répondu + lu
    await db.execute(
      `UPDATE contact_messages SET replied = 1, read = 1 WHERE id = ?`,
      [id]
    );

    // Enregistrer dans le fil de conversation
    await db.execute(
      `INSERT INTO message_replies (message_id, subject, body) VALUES (?, ?, ?)`,
      [id, subject || '', replyBody]
    );

    res.json({ success: true });

  } catch (error) {
    logger.error('Erreur replyLog:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

// ── FOLDERS ──────────────────────────────────────────────

/**
 * Liste les dossiers
 * GET /api/admin/messages/folders
 */
async function getFolders(req, res) {
  try {
    const folders = await db.query(
      `SELECT mf.*, COUNT(cm.id) as message_count
       FROM message_folders mf
       LEFT JOIN contact_messages cm ON cm.folder_id = mf.id AND cm.deleted = 0
       GROUP BY mf.id
       ORDER BY mf.name ASC`
    );
    res.json({ success: true, data: folders });
  } catch (error) {
    logger.error('Erreur getFolders:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Crée un dossier
 * POST /api/admin/messages/folders
 */
async function createFolder(req, res) {
  try {
    const { name, color = '#0e176a', icon = '📁' } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Nom requis' });

    const result = await db.execute(
      `INSERT INTO message_folders (name, color, icon) VALUES (?, ?, ?)`,
      [name.trim(), color, icon]
    );
    res.status(201).json({ success: true, id: result.lastInsertRowid });
  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Un dossier avec ce nom existe déjà' });
    }
    logger.error('Erreur createFolder:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Renomme / modifie un dossier
 * PATCH /api/admin/messages/folders/:id
 */
async function updateFolder(req, res) {
  try {
    const { id } = req.params;
    const { name, color, icon } = req.body;

    const sets = [];
    const vals = [];
    if (name)  { sets.push('name = ?');  vals.push(name.trim()); }
    if (color) { sets.push('color = ?'); vals.push(color); }
    if (icon)  { sets.push('icon = ?');  vals.push(icon); }
    if (!sets.length) return res.status(400).json({ error: 'Rien à mettre à jour' });

    vals.push(id);
    await db.execute(`UPDATE message_folders SET ${sets.join(', ')} WHERE id = ?`, vals);
    res.json({ success: true });
  } catch (error) {
    logger.error('Erreur updateFolder:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Supprime un dossier (les messages reviennent dans inbox)
 * DELETE /api/admin/messages/folders/:id
 */
async function deleteFolder(req, res) {
  try {
    const { id } = req.params;
    await db.execute(`UPDATE contact_messages SET folder_id = NULL WHERE folder_id = ?`, [id]);
    await db.execute(`DELETE FROM message_folders WHERE id = ?`, [id]);
    res.json({ success: true });
  } catch (error) {
    logger.error('Erreur deleteFolder:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

/**
 * Retourne le fil de réponses d'un message
 * GET /api/admin/messages/:id/replies
 */
async function getReplies(req, res) {
  try {
    const { id } = req.params;
    const replies = await db.query(
      `SELECT id, subject, body, sent_at, resend_id
       FROM message_replies
       WHERE message_id = ?
       ORDER BY sent_at ASC`,
      [id]
    );
    res.json({ success: true, data: replies });
  } catch (error) {
    logger.error('Erreur getReplies:', error);
    res.status(500).json({ error: 'Erreur serveur', message: error.message });
  }
}

module.exports = {
  triggerSync,
  getAllProjects,
  updateProject,
  deleteProject,
  createProject,
  getConfig,
  updateConfig,
  getSyncHistory,
  getMessages,
  markMessageRead,
  archiveMessage,
  flagMessage,
  trashMessage,
  deleteMessage,
  emptyTrash,
  moveToFolder,
  replyLog,
  getReplies,
  getFolders,
  createFolder,
  updateFolder,
  deleteFolder
};
