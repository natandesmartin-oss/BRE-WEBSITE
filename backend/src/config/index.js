/**
 * Configuration centralisée de l'application
 * Charge et valide toutes les variables d'environnement
 */

require('dotenv').config();

const config = {
  // Serveur
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  host: process.env.HOST || 'localhost',

  // Base de données
  database: {
    type: process.env.DB_TYPE || 'sqlite',
    sqlite: {
      path: process.env.DB_PATH || './backend/data/bre.db'
    },
    postgres: {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT, 10) || 5432,
      database: process.env.DB_NAME || 'bre_website',
      user: process.env.DB_USER || 'bre_user',
      password: process.env.DB_PASSWORD || ''
    }
  },

  // Sécurité
  security: {
    adminUser: process.env.ADMIN_USER || 'admin',
    adminPassword: process.env.ADMIN_PASSWORD || 'changeme',
    jwtSecret: process.env.JWT_SECRET || 'default_jwt_secret_change_in_production',
    bcryptRounds: 10
  },

  // APIs sociales
  social: {
    meta: {
      appId: process.env.META_APP_ID || '',
      appSecret: process.env.META_APP_SECRET || '',
      accessToken: process.env.META_ACCESS_TOKEN || '',
      instagramAccountId: process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || '',
      facebookPageId: process.env.FACEBOOK_PAGE_ID || ''
    },
    linkedin: {
      enabled: process.env.LINKEDIN_ENABLED === 'true',
      clientId: process.env.LINKEDIN_CLIENT_ID || '',
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET || '',
      accessToken: process.env.LINKEDIN_ACCESS_TOKEN || '',
      orgId: process.env.LINKEDIN_ORG_ID || ''
    }
  },

  // IA pour résumés
  ai: {
    mode: process.env.AI_MODE || 'local', // 'local', 'openai', 'anthropic'
    ollama: {
      host: process.env.OLLAMA_HOST || 'http://localhost:11434',
      model: process.env.OLLAMA_MODEL || 'llama3.1:8b'
    },
    openai: {
      apiKey: process.env.OPENAI_API_KEY || ''
    },
    anthropic: {
      apiKey: process.env.ANTHROPIC_API_KEY || ''
    }
  },

  // Synchronisation
  sync: {
    keyword: process.env.FILTER_KEYWORD || 'PROJET',
    cronSchedule: process.env.SYNC_CRON_SCHEDULE || '0 */6 * * *',
    autoEnabled: process.env.SYNC_AUTO_ENABLED !== 'false'
  },

  // Email
  email: {
    smtp: {
      // Outlook/Hotmail: smtp.office365.com:587 | Gmail: smtp.gmail.com:587
      host: process.env.SMTP_HOST || 'smtp.office365.com',
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER || '',
      password: process.env.SMTP_PASSWORD || ''
    },
    contactEmail: process.env.CONTACT_EMAIL || 'a.bomtemps@outlook.fr'
  },

  // Site
  site: {
    url: process.env.SITE_URL || 'https://batiment-renovation-electricite.fr',
    name: process.env.SITE_NAME || 'BRE - Bâtiment Rénovation Électricité'
  },

  // Rate limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000, // 15 min
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || './backend/logs/app.log'
  }
};

// Validation basique
if (config.env === 'production') {
  const warnings = [];

  if (config.security.adminPassword === 'changeme') {
    warnings.push('ADMIN_PASSWORD doit être changé en production');
  }

  if (config.security.jwtSecret === 'default_jwt_secret_change_in_production') {
    warnings.push('JWT_SECRET doit être changé en production');
  }

  if (!config.social.meta.accessToken && !config.social.linkedin.enabled) {
    warnings.push('Aucune API sociale configurée - les projets devront être ajoutés manuellement');
  }

  if (warnings.length > 0) {
    console.warn('⚠️  AVERTISSEMENTS DE CONFIGURATION :');
    warnings.forEach(w => console.warn(`   - ${w}`));
  }
}

module.exports = config;
