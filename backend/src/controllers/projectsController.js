/**
 * Controller pour les projets (publics)
 */

const db = require('../database');
const logger = require('../utils/logger');

/**
 * Liste tous les projets actifs
 * GET /api/projects
 */
async function getProjects(req, res) {
  try {
    const {
      limit = 50,
      offset = 0,
      platform,
      is_active = true
    } = req.query;

    let sql = `
      SELECT
        id,
        platform,
        url,
        created_at,
        title,
        location,
        summary,
        media,
        is_active
      FROM projects
      WHERE 1=1
    `;

    const params = [];

    // Filtre is_active
    if (is_active !== undefined) {
      sql += ` AND is_active = ?`;
      params.push(is_active === 'true' || is_active === true ? 1 : 0);
    }

    // Filtre platform
    if (platform) {
      sql += ` AND platform = ?`;
      params.push(platform);
    }

    // Tri par date décroissante
    sql += ` ORDER BY created_at DESC`;

    // Pagination
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(limit, 10), parseInt(offset, 10));

    const projects = await db.query(sql, params);

    // Parse JSON media
    const projectsFormatted = projects.map(p => ({
      ...p,
      media: p.media ? JSON.parse(p.media) : [],
      is_active: Boolean(p.is_active)
    }));

    // Compte total
    let countSql = `SELECT COUNT(*) as total FROM projects WHERE 1=1`;
    const countParams = [];

    if (is_active !== undefined) {
      countSql += ` AND is_active = ?`;
      countParams.push(is_active === 'true' || is_active === true ? 1 : 0);
    }

    if (platform) {
      countSql += ` AND platform = ?`;
      countParams.push(platform);
    }

    const countResult = await db.queryOne(countSql, countParams);
    const total = countResult?.total || 0;

    res.json({
      success: true,
      data: projectsFormatted,
      pagination: {
        total,
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
        hasMore: (parseInt(offset, 10) + projectsFormatted.length) < total
      }
    });

  } catch (error) {
    logger.error('Erreur getProjects:', error);
    res.status(500).json({
      error: 'Erreur serveur',
      message: error.message
    });
  }
}

/**
 * Récupère un projet par ID
 * GET /api/projects/:id
 */
async function getProjectById(req, res) {
  try {
    const { id } = req.params;

    const project = await db.queryOne(
      `SELECT * FROM projects WHERE id = ?`,
      [id]
    );

    if (!project) {
      return res.status(404).json({
        error: 'Projet non trouvé'
      });
    }

    // Parse JSON media
    const projectFormatted = {
      ...project,
      media: project.media ? JSON.parse(project.media) : [],
      is_active: Boolean(project.is_active)
    };

    res.json({
      success: true,
      data: projectFormatted
    });

  } catch (error) {
    logger.error('Erreur getProjectById:', error);
    res.status(500).json({
      error: 'Erreur serveur',
      message: error.message
    });
  }
}

module.exports = {
  getProjects,
  getProjectById
};
