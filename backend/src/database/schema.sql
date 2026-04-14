-- ========================================
-- SCHÉMA BASE DE DONNÉES BRA WEBSITE
-- Compatible SQLite et PostgreSQL
-- ========================================

-- Table des projets (posts sociaux)
CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    platform TEXT NOT NULL CHECK(platform IN ('instagram', 'facebook', 'linkedin', 'manual')),
    platform_post_id TEXT,
    url TEXT,
    created_at TEXT NOT NULL,
    title TEXT,
    location TEXT DEFAULT 'Non renseigné',
    text_original TEXT,
    summary TEXT,
    media TEXT, -- JSON array stocké en texte
    is_active INTEGER DEFAULT 1 CHECK(is_active IN (0, 1)),
    last_synced_at TEXT,
    created_in_db_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(platform, platform_post_id)
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_projects_platform ON projects(platform);
CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_is_active ON projects(is_active);
CREATE INDEX IF NOT EXISTS idx_projects_platform_active ON projects(platform, is_active);

-- Table de configuration
CREATE TABLE IF NOT EXISTS config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Table des logs de synchronisation
CREATE TABLE IF NOT EXISTS sync_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at TEXT NOT NULL,
    completed_at TEXT,
    platform TEXT NOT NULL,
    status TEXT CHECK(status IN ('running', 'success', 'error')),
    posts_fetched INTEGER DEFAULT 0,
    posts_filtered INTEGER DEFAULT 0,
    posts_inserted INTEGER DEFAULT 0,
    posts_updated INTEGER DEFAULT 0,
    error_message TEXT,
    metadata TEXT -- JSON stocké en texte
);

CREATE INDEX IF NOT EXISTS idx_sync_logs_started_at ON sync_logs(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_sync_logs_platform ON sync_logs(platform);

-- Table des dossiers de messagerie
CREATE TABLE IF NOT EXISTS message_folders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    color TEXT DEFAULT '#0e176a',
    icon TEXT DEFAULT '📁',
    created_at TEXT DEFAULT (datetime('now'))
);

-- Table des messages de contact
CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    read INTEGER DEFAULT 0 CHECK(read IN (0, 1)),
    replied INTEGER DEFAULT 0 CHECK(replied IN (0, 1)),
    archived INTEGER DEFAULT 0 CHECK(archived IN (0, 1)),
    flagged INTEGER DEFAULT 0 CHECK(flagged IN (0, 1)),
    folder_id INTEGER REFERENCES message_folders(id) ON DELETE SET NULL,
    deleted INTEGER DEFAULT 0 CHECK(deleted IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_contact_created_at ON contact_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_read ON contact_messages(read);
CREATE INDEX IF NOT EXISTS idx_contact_archived ON contact_messages(archived);
CREATE INDEX IF NOT EXISTS idx_contact_flagged ON contact_messages(flagged);
CREATE INDEX IF NOT EXISTS idx_contact_deleted ON contact_messages(deleted);
CREATE INDEX IF NOT EXISTS idx_contact_folder ON contact_messages(folder_id);

-- Table des réponses envoyées (fil de conversation)
CREATE TABLE IF NOT EXISTS message_replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id INTEGER NOT NULL REFERENCES contact_messages(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    sent_at TEXT DEFAULT (datetime('now')),
    resend_id TEXT -- ID retourné par Resend pour référence
);

CREATE INDEX IF NOT EXISTS idx_replies_message_id ON message_replies(message_id);

-- Configuration initiale
INSERT OR IGNORE INTO config (key, value) VALUES
    ('filter_keyword', 'PROJET'),
    ('sync_auto_enabled', 'true'),
    ('instagram_enabled', 'true'),
    ('facebook_enabled', 'true'),
    ('linkedin_enabled', 'false'),
    ('last_sync_at', ''),
    ('site_maintenance_mode', 'false');
