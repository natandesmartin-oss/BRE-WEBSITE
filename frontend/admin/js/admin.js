/**
 * BRA — Administration Panel
 * fetchAPI (via AuthGuard) now returns parsed JSON directly.
 */

(function() {
  'use strict';

  // AuthGuard.fetchAPI returns parsed JSON, no manual .json() calls needed
  const fetchAPI = window.AuthGuard.fetchAPI;

  let currentView = 'dashboard';

  // ============================================================
  // NAVIGATION
  // ============================================================

  function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');

    navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const view = link.dataset.view;
        if (!view || view === currentView) return;

        navLinks.forEach(l => {
          l.classList.remove('active');
          l.removeAttribute('aria-current');
        });
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');

        switchView(view);
      });
    });
  }

  function switchView(view) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));

    const target = document.getElementById(`view-${view}`);
    if (target) target.classList.add('active');

    const titles = {
      dashboard: 'Tableau de bord',
      projects:  'Projets',
      messages:  'Messages',
      config:    'Configuration',
      sync:      'Synchronisation'
    };
    const titleEl = document.getElementById('view-title');
    if (titleEl) titleEl.textContent = titles[view] || view;

    // Show sync button only on relevant views
    const syncBtn = document.getElementById('btn-sync-now');
    if (syncBtn) {
      syncBtn.style.display = (view === 'dashboard' || view === 'projects') ? 'inline-flex' : 'none';
    }

    currentView = view;
    loadViewData(view);
  }

  function loadViewData(view) {
    switch (view) {
      case 'dashboard': loadDashboard();    break;
      case 'projects':  loadProjects();     break;
      case 'messages':  loadMessages();     break;
      case 'config':    loadConfig();       break;
      case 'sync':      loadSyncHistory();  break;
    }
  }

  // ============================================================
  // CLOCK
  // ============================================================

  function startClock() {
    const el = document.getElementById('topbar-time');
    if (!el) return;

    const tick = () => {
      el.textContent = new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    };
    tick();
    setInterval(tick, 1000);
  }

  // ============================================================
  // MOBILE SIDEBAR
  // ============================================================

  function initMobileSidebar() {
    const toggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    const closeBtn = document.getElementById('sidebar-close');

    function openSidebar() {
      sidebar.classList.add('open');
      overlay.classList.add('active');
      toggle && toggle.setAttribute('aria-expanded', 'true');
    }

    function closeSidebar() {
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
      toggle && toggle.setAttribute('aria-expanded', 'false');
    }

    toggle && toggle.addEventListener('click', openSidebar);
    overlay && overlay.addEventListener('click', closeSidebar);
    closeBtn && closeBtn.addEventListener('click', closeSidebar);

    // Close on nav link click (mobile)
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth <= 768) closeSidebar();
      });
    });
  }

  // ============================================================
  // DASHBOARD
  // ============================================================

  async function loadDashboard() {
    setKpiLoading();

    try {
      const [healthData] = await Promise.all([
        fetchAPI('/api/health/detailed'),
        loadDashboardMessages()
      ]);
      displayHealth(healthData);
      updateKpis(healthData);
    } catch (error) {
      console.error('Dashboard load error:', error);
      const container = document.getElementById('health-status');
      if (container) container.innerHTML = '<p class="text-muted">Impossible de charger les données.</p>';
    }
  }

  async function loadDashboardMessages() {
    const container = document.getElementById('dashboard-messages-list');
    if (!container) return;

    try {
      const data = await fetchAPI('/api/admin/messages');
      const messages = (data.data || []).slice(0, 5); // Show last 5 on dashboard

      const unreadCount = (data.data || []).filter(m => !m.read).length;
      setKpi('stat-messages', String(unreadCount));
      updateBadge('messages-badge', unreadCount);

      if (messages.length === 0) {
        container.innerHTML = `
          <div class="empty-state" style="padding:2rem;text-align:center;">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="margin:0 auto 12px;display:block;">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
            <p style="color:var(--text-muted);font-size:0.875rem;margin:0;">Aucun message pour le moment</p>
          </div>
        `;
        return;
      }

      container.innerHTML = messages.map((msg, index) => {
        const date = new Date(msg.created_at).toLocaleDateString('fr-FR', {
          day: '2-digit', month: 'short', year: 'numeric'
        });
        const timeAgo = getRelativeTime(new Date(msg.created_at));
        const preview = (msg.message || '').slice(0, 100) + (msg.message?.length > 100 ? '…' : '');
        const isUnread = !msg.read;

        return `
          <div class="dashboard-message-row ${isUnread ? 'unread' : ''}" style="animation-delay:${index * 60}ms">
            <div class="dm-avatar" aria-hidden="true">
              ${escapeHtml(msg.name.charAt(0).toUpperCase())}
            </div>
            <div class="dm-body">
              <div class="dm-header">
                <span class="dm-name">${escapeHtml(msg.name)}</span>
                ${isUnread ? '<span class="dm-unread-dot" aria-label="Non lu"></span>' : ''}
                <span class="dm-time">${timeAgo}</span>
              </div>
              <div class="dm-contact">
                <a href="mailto:${escapeHtml(msg.email)}" class="dm-email">${escapeHtml(msg.email)}</a>
                ${msg.phone ? `<span class="dm-sep">·</span><a href="tel:${escapeHtml(msg.phone)}" class="dm-phone">${escapeHtml(msg.phone)}</a>` : ''}
              </div>
              <p class="dm-preview">${escapeHtml(preview)}</p>
            </div>
            <div class="dm-actions">
              <a href="mailto:${escapeHtml(msg.email)}" class="btn btn-ghost btn-sm" title="Répondre">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="9 17 4 12 9 7"></polyline>
                  <path d="M20 18v-2a4 4 0 0 0-4-4H4"></path>
                </svg>
              </a>
              ${isUnread ? `<button class="btn btn-primary btn-sm" onclick="window.adminPanel.markAsRead(${msg.id})" title="Marquer lu">✓</button>` : ''}
            </div>
          </div>
        `;
      }).join('');

      // Wire up the "Voir tout" button
      const seeAllBtn = document.getElementById('btn-see-all-messages');
      if (seeAllBtn) {
        seeAllBtn.addEventListener('click', (e) => {
          e.preventDefault();
          const navLink = document.querySelector('.nav-link[data-view="messages"]');
          if (navLink) navLink.click();
        });
      }

    } catch (error) {
      console.error('Dashboard messages error:', error);
      if (container) container.innerHTML = '<p class="text-muted" style="padding:1rem">Impossible de charger les messages.</p>';
    }
  }

  function setKpiLoading() {
    ['stat-projects', 'stat-messages', 'stat-last-sync', 'stat-uptime'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = '—';
    });
  }

  function displayHealth(health) {
    const container = document.getElementById('health-status');
    if (!container) return;

    const services = health.services || {};
    const sync = health.sync || {};

    const items = [
      { label: 'Base de données', status: services.database?.status === 'ok' ? 'ok' : 'error', value: services.database?.status || 'unknown' },
      { label: 'Instagram',       status: services.social?.instagram === 'ok' ? 'ok' : 'warning', value: services.social?.instagram || 'non configuré' },
      { label: 'Facebook',        status: services.social?.facebook  === 'ok' ? 'ok' : 'warning', value: services.social?.facebook  || 'non configuré' },
      { label: `IA (${services.ai?.mode || '?'})`, status: services.ai?.status === 'ok' ? 'ok' : 'warning', value: services.ai?.status || 'unknown' },
      { label: 'Email',
        status: services.email?.status === 'ok' ? 'ok'
              : services.email?.status === 'not_configured' ? 'warning'
              : 'error',
        value: services.email?.status === 'ok' ? 'ok'
             : services.email?.status === 'not_configured' ? 'non configuré'
             : services.email?.error || services.email?.status || 'unknown' },
      { label: 'Scheduler',       status: services.scheduler?.active ? 'ok' : 'warning', value: services.scheduler?.active ? 'Actif' : 'Inactif' }
    ];

    const grid = items.map(item => `
      <div class="health-item ${item.status}">
        <h4>${escapeHtml(item.label)}</h4>
        <div class="health-value">${escapeHtml(item.value)}</div>
      </div>
    `).join('');

    const meta = `
      <div class="mt-4 text-muted" style="font-size:0.8125rem;display:flex;gap:1.5rem;flex-wrap:wrap;">
        <span><strong style="color:var(--text-primary)">Dernière sync :</strong> ${sync.lastSyncAt ? escapeHtml(new Date(sync.lastSyncAt).toLocaleString('fr-FR')) : 'Jamais'}</span>
        <span><strong style="color:var(--text-primary)">Sync auto :</strong> ${sync.autoEnabled ? 'Activée' : 'Désactivée'}</span>
      </div>
    `;

    container.innerHTML = `<div class="health-grid">${grid}</div>${meta}`;
  }

  function updateKpis(health) {
    // Uptime
    const uptime = health.uptime || 0;
    const h = Math.floor(uptime / 3600);
    const m = Math.floor((uptime % 3600) / 60);
    setKpi('stat-uptime', `${h}h ${m}m`);

    // Last sync
    const lastSync = health.sync?.lastSyncAt;
    setKpi('stat-last-sync', lastSync ? getRelativeTime(new Date(lastSync)) : 'Jamais');
  }

  function setKpi(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  // ============================================================
  // PROJECTS
  // ============================================================

  async function loadProjects() {
    const tbody = document.getElementById('projects-tbody');
    if (!tbody) return;
    tbody.innerHTML = `<tr><td colspan="7" class="table-placeholder"><div class="spinner"></div></td></tr>`;

    try {
      const data = await fetchAPI('/api/admin/projects');
      const projects = data.data || [];

      const activeCount = projects.filter(p => p.is_active).length;
      setKpi('stat-projects', String(activeCount));
      updateCount('projects-count', projects.length);

      if (projects.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="table-placeholder text-muted">Aucun projet trouvé</td></tr>`;
        return;
      }

      const platformMap = {
        instagram: { label: 'Instagram', icon: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>', color: '#e1306c' },
        facebook:  { label: 'Facebook',  icon: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>', color: '#1877f2' },
        linkedin:  { label: 'LinkedIn',  icon: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>', color: '#0a66c2' },
        manual:    { label: 'Manuel',    icon: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>', color: '#6b7280' }
      };

      tbody.innerHTML = projects.map(project => {
        const date = new Date(project.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        const p = platformMap[project.platform] || platformMap.manual;
        const statusClass = project.is_active ? 'badge-active' : 'badge-inactive';
        const statusLabel = project.is_active ? 'Actif' : 'Inactif';

        // Thumbnail from media array
        const mediaArr = Array.isArray(project.media) ? project.media : [];
        const firstImg = mediaArr.find(m => m.url);
        const thumbHtml = firstImg
          ? `<img src="${escapeHtml(firstImg.url)}" alt="" class="project-thumb">`
          : `<div class="project-thumb-placeholder" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(14,23,106,0.3)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>`;

        return `
          <tr>
            <td style="width:48px;">${thumbHtml}</td>
            <td>
              <span class="font-medium truncate" style="max-width:220px;display:block;" title="${escapeHtml(project.title)}">
                ${escapeHtml(project.title)}
              </span>
            </td>
            <td>
              <span class="platform-chip" style="color:${p.color}">
                ${p.icon} ${p.label}
              </span>
            </td>
            <td class="text-muted">${escapeHtml(project.location || '—')}</td>
            <td class="text-muted" style="font-variant-numeric:tabular-nums;">${date}</td>
            <td><span class="badge ${statusClass}">${statusLabel}</span></td>
            <td>
              <div class="row-actions">
                <button class="btn btn-secondary btn-sm js-edit-project" data-project-id="${escapeHtml(String(project.id))}">
                  Modifier
                </button>
                <button class="btn btn-danger btn-sm js-delete-project" data-project-id="${escapeHtml(String(project.id))}">
                  Supprimer
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');

      // Wire edit/delete buttons via event delegation (avoids onclick inline encoding issues)
      tbody.querySelectorAll('.js-edit-project').forEach(btn => {
        btn.addEventListener('click', () => window.adminPanel.editProject(btn.dataset.projectId));
      });
      tbody.querySelectorAll('.js-delete-project').forEach(btn => {
        btn.addEventListener('click', () => window.adminPanel.deleteProject(btn.dataset.projectId));
      });

    } catch (error) {
      console.error('Projects load error:', error);
      tbody.innerHTML = `<tr><td colspan="7" class="table-placeholder text-muted">Erreur de chargement</td></tr>`;
    }
  }

  window.adminPanel = window.adminPanel || {};

  window.adminPanel.editProject = async function(projectId) {
    try {
      const data = await fetchAPI('/api/admin/projects');
      const project = (data.data || []).find(p => String(p.id) === String(projectId));
      if (!project) return;

      document.getElementById('edit-project-id').value   = project.id;
      document.getElementById('edit-title').value         = project.title;
      document.getElementById('edit-location').value      = project.location || '';
      document.getElementById('edit-text_original').value = project.text_original || '';
      document.getElementById('edit-summary').value       = project.summary || '';
      document.getElementById('edit-is_active').checked   = Boolean(project.is_active);

      // Populate media section
      const mediaArr = Array.isArray(project.media) ? project.media : [];
      const firstImg = mediaArr.find(m => m.type === 'image' || m.url);
      const imgUrl   = firstImg ? firstImg.url : '';
      const valueInput  = document.getElementById('edit-media-value');
      const urlInput    = document.getElementById('edit-media-url');
      const previewWrap = document.getElementById('edit-media-preview');
      const previewImg  = document.getElementById('edit-media-img');
      const filename    = document.getElementById('edit-media-filename');
      const statusEl    = document.getElementById('edit-media-status');
      if (valueInput) valueInput.value = imgUrl;
      if (urlInput)   urlInput.value   = imgUrl;
      if (previewWrap) previewWrap.style.display = imgUrl ? 'inline-block' : 'none';
      if (previewImg && imgUrl) previewImg.src = imgUrl;
      if (filename) filename.textContent = 'Aucun fichier sélectionné';
      if (statusEl) { statusEl.textContent = ''; statusEl.style.display = 'none'; }

      openModal('modal-edit-project');

    } catch (error) {
      console.error('Edit project error:', error);
    }
  };

  window.adminPanel.deleteProject = async function(projectId) {
    if (!confirm('Supprimer définitivement ce projet ?')) return;

    try {
      await fetchAPI(`/api/admin/projects/${projectId}`, { method: 'DELETE' });
      loadProjects();
    } catch (error) {
      alert('Erreur lors de la suppression.');
    }
  };

  // ============================================================
  // MAILBOX
  // ============================================================

  // State
  const mailbox = {
    currentBox: 'inbox',
    currentFolderId: null,
    currentMsg: null,
    selectedIds: new Set(),
    messages: [],
    folders: [],
    // Pagination
    offset: 0,
    hasMore: false,
    // Search
    searchQuery: '',
    // Last visited box (persisted in sessionStorage)
    get lastBox()      { return sessionStorage.getItem('bra_mailbox_box') || 'inbox'; },
    get lastFolderId() { const v = sessionStorage.getItem('bra_mailbox_folder'); return v ? parseInt(v, 10) : null; },
    saveLastView(box, folderId) {
      sessionStorage.setItem('bra_mailbox_box', box);
      if (folderId) sessionStorage.setItem('bra_mailbox_folder', String(folderId));
      else sessionStorage.removeItem('bra_mailbox_folder');
    }
  };

  /**
   * Entry point — called when switching to the messages view.
   * Restores last visited box instead of always going to inbox.
   */
  async function loadMessages() {
    await Promise.all([
      loadMailboxFolders(),
      loadMailbox(mailbox.lastBox, mailbox.lastFolderId)
    ]);
  }

  /**
   * Load and render the message list for a given box/folder.
   * @param {string} box  - 'inbox' | 'flagged' | 'archive' | 'trash' | 'folder'
   * @param {number|null} folderId
   */
  async function loadMailbox(box, folderId, appendMode = false) {
    mailbox.currentBox = box;
    mailbox.currentFolderId = folderId;
    mailbox.saveLastView(box, folderId);
    if (!appendMode) {
      mailbox.selectedIds.clear();
      mailbox.currentMsg = null;
      mailbox.offset = 0;
      mailbox.searchQuery = '';
      // Reset search input
      const searchInput = document.getElementById('mailbox-search');
      if (searchInput) searchInput.value = '';
      const clearBtn = document.getElementById('btn-mailbox-search-clear');
      if (clearBtn) clearBtn.style.display = 'none';
    }

    // Reset detail pane
    showDetailEmpty();

    // Update active nav item
    document.querySelectorAll('.mailbox-nav-item, .mailbox-folder-item').forEach(el => el.classList.remove('active'));
    if (folderId) {
      const folderEl = document.querySelector(`.mailbox-folder-item[data-folder-id="${folderId}"]`);
      if (folderEl) folderEl.classList.add('active');
    } else {
      const navEl = document.querySelector(`.mailbox-nav-item[data-box="${box}"]`);
      if (navEl) navEl.classList.add('active');
    }

    // Title
    const boxTitles = {
      inbox:   'Boîte de réception',
      flagged: 'Marqués',
      archive: 'Archives',
      trash:   'Corbeille'
    };
    let title = boxTitles[box] || 'Messages';
    if (folderId) {
      const folder = mailbox.folders.find(f => f.id === folderId);
      if (folder) title = folder.name;
    }
    const titleEl = document.getElementById('mailbox-box-title');
    if (titleEl) titleEl.textContent = title;

    // ── Visibilité des boutons bulk selon le contexte ──────────
    // Matrice :
    //   inbox / flagged / folder : Lu · Archiver · | · Corbeille
    //   archive                  : Lu · Désarchiver · | · Corbeille
    //   trash                    : Lu · Restaurer · | · Supprimer
    const emptyBtn          = document.getElementById('btn-empty-trash');
    const bulkArchiveBtn    = document.getElementById('btn-bulk-archive');
    const bulkUnarchiveBtn  = document.getElementById('btn-bulk-unarchive');
    const bulkTrashBtn      = document.getElementById('btn-bulk-trash');
    const bulkRestoreBtn    = document.getElementById('btn-bulk-restore');
    const bulkDeleteBtn     = document.getElementById('btn-bulk-delete');

    const isTrash   = box === 'trash';
    const isArchive = box === 'archive';

    const show = el => { if (el) el.style.display = ''; };
    const hide = el => { if (el) el.style.display = 'none'; };

    // "Vider" toolbar — corbeille uniquement
    isTrash ? show(emptyBtn) : hide(emptyBtn);

    // Archiver : toutes les box sauf archive et corbeille
    (!isTrash && !isArchive) ? show(bulkArchiveBtn) : hide(bulkArchiveBtn);

    // Désarchiver : archives uniquement
    isArchive ? show(bulkUnarchiveBtn) : hide(bulkUnarchiveBtn);

    // Corbeille : toutes sauf corbeille
    !isTrash ? show(bulkTrashBtn) : hide(bulkTrashBtn);

    // Restaurer : corbeille uniquement
    isTrash ? show(bulkRestoreBtn) : hide(bulkRestoreBtn);

    // Supprimer définitivement : corbeille uniquement
    isTrash ? show(bulkDeleteBtn) : hide(bulkDeleteBtn);

    // Show spinner in list
    const listEl = document.getElementById('mailbox-list');
    if (listEl) listEl.innerHTML = '<div class="loader-center" style="padding:3rem;"><div class="spinner"></div></div>';

    try {
      let params = box === 'folder' && folderId
        ? `?box=folder&folder_id=${folderId}`
        : `?box=${box}`;
      params += `&offset=${mailbox.offset}&limit=50`;
      const data = await fetchAPI(`/api/admin/messages${params}`);
      const newMessages = data.data || [];

      if (appendMode) {
        mailbox.messages = [...mailbox.messages, ...newMessages];
      } else {
        mailbox.messages = newMessages;
      }

      mailbox.hasMore = data.pagination?.hasMore || false;
      mailbox.offset  = mailbox.offset + newMessages.length;

      // Update global counts from response
      const counts = data.counts || {};
      updateMailboxCounts(counts);

      if (appendMode) {
        renderMessageListAppend(newMessages);
      } else {
        renderMessageList(mailbox.messages);
      }

      // Show/hide "Charger plus"
      const loadMoreEl = document.getElementById('mailbox-load-more');
      if (loadMoreEl) loadMoreEl.style.display = mailbox.hasMore ? 'flex' : 'none';

    } catch (error) {
      console.error('Mailbox load error:', error);
      if (listEl) listEl.innerHTML = '<div class="loader-center"><p class="text-muted">Erreur de chargement</p></div>';
    }
  }

  /**
   * Update the count badges in the sidebar nav.
   */
  function updateMailboxCounts(counts) {
    const unread = counts.unread || 0;
    const inbox  = counts.inbox  || 0;
    setKpi('stat-messages', String(unread));
    updateBadge('messages-badge', unread);

    // Sidebar counts
    const inboxBadge   = document.getElementById('mbn-count-inbox');
    const flaggedBadge = document.getElementById('mbn-count-flagged');
    const archiveBadge = document.getElementById('mbn-count-archive');
    const trashBadge   = document.getElementById('mbn-count-trash');

    // Inbox: affiche total + non-lus entre parenthèses si différents
    if (inboxBadge) {
      if (inbox === 0) {
        inboxBadge.textContent = '';
      } else if (unread > 0 && unread < inbox) {
        inboxBadge.textContent = `${inbox} (${unread})`;
      } else {
        inboxBadge.textContent = String(inbox);
      }
    }
    if (flaggedBadge) flaggedBadge.textContent  = counts.flagged > 0  ? String(counts.flagged)  : '';
    if (archiveBadge) archiveBadge.textContent  = counts.archived > 0 ? String(counts.archived) : '';
    if (trashBadge)   trashBadge.textContent    = counts.trash > 0    ? String(counts.trash)    : '';

    // Total count badge in list toolbar
    updateCount('messages-count', mailbox.messages.length);
  }

  /**
   * Render the list of messages in the middle pane.
   */
  function renderMessageList(messages) {
    const listEl = document.getElementById('mailbox-list');
    if (!listEl) return;

    if (messages.length === 0) {
      listEl.innerHTML = `
        <div class="mailbox-detail-empty" style="height:100%;min-height:200px;">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="rgba(14,23,106,.15)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline>
            <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path>
          </svg>
          <p>Aucun message</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = messages.map(msg => {
      const initials = escapeHtml(msg.name.charAt(0).toUpperCase());
      const isUnread = !msg.read;
      const timeStr  = getRelativeTime(new Date(msg.created_at));
      const preview  = (msg.message || '').replace(/\n/g, ' ').slice(0, 80);

      return `
        <div class="mailbox-list-item${isUnread ? ' unread' : ''}"
             data-msg-id="${msg.id}"
             role="button"
             tabindex="0"
             draggable="true"
             aria-label="Message de ${escapeHtml(msg.name)}">
          <input type="checkbox" class="mli-checkbox" data-id="${msg.id}" aria-label="Sélectionner">
          <div class="mli-avatar" aria-hidden="true">${initials}</div>
          <div class="mli-body">
            <div class="mli-row1">
              <span class="mli-sender">${escapeHtml(msg.name)}</span>
              <span class="mli-time">${timeStr}</span>
            </div>
            <div class="mli-subject">${escapeHtml(msg.email)}</div>
            <div class="mli-preview">${escapeHtml(preview)}</div>
            <div class="mli-flags">
              ${isUnread ? '<span class="mli-unread-dot" aria-label="Non lu"></span>' : ''}
              ${msg.flagged  ? '<span class="mli-flag-icon" aria-label="Marqué"><svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/></svg></span>' : ''}
              ${msg.replied  ? '<span class="mli-replied-icon" aria-label="Répondu"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 17 4 12 9 7"></polyline><path d="M20 18v-2a4 4 0 0 0-4-4H4"></path></svg></span>' : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Wire click handlers
    listEl.querySelectorAll('.mailbox-list-item').forEach(item => wireListItem(item));
  }

  /**
   * Attach all event listeners to a single list item.
   * Extracted so both full-render and append-render can reuse it.
   */
  function wireListItem(item) {
    // Row click → open message
    item.addEventListener('click', (e) => {
      if (e.target.classList.contains('mli-checkbox')) return;
      const msgId = parseInt(item.dataset.msgId, 10);
      const msg = mailbox.messages.find(m => m.id === msgId);
      if (msg) openMessage(msg, item);
    });

    // Keyboard
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        item.click();
      }
    });

    // Checkbox → selection
    const cb = item.querySelector('.mli-checkbox');
    if (cb) {
      cb.addEventListener('change', () => {
        const id = parseInt(cb.dataset.id, 10);
        if (cb.checked) {
          mailbox.selectedIds.add(id);
          item.classList.add('selected');
        } else {
          mailbox.selectedIds.delete(id);
          item.classList.remove('selected');
        }
        updateBulkActionsBar();
      });
    }

    // Drag-and-drop → move message to sidebar target
    item.addEventListener('dragstart', (e) => {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', item.dataset.msgId);
      item.classList.add('dragging');
      initDropTargets();
    });
    item.addEventListener('dragend', () => {
      item.classList.remove('dragging');
      cleanupDropTargets();
    });
  }

  /**
   * Append additional messages to the existing list (pagination).
   */
  function renderMessageListAppend(messages) {
    const listEl = document.getElementById('mailbox-list');
    if (!listEl || messages.length === 0) return;

    const fragment = document.createDocumentFragment();
    const tmp = document.createElement('div');
    tmp.innerHTML = messages.map(msg => {
      const initials = escapeHtml(msg.name.charAt(0).toUpperCase());
      const isUnread = !msg.read;
      const timeStr  = getRelativeTime(new Date(msg.created_at));
      const preview  = (msg.message || '').replace(/\n/g, ' ').slice(0, 80);
      return `
        <div class="mailbox-list-item${isUnread ? ' unread' : ''}"
             data-msg-id="${msg.id}"
             role="button" tabindex="0"
             draggable="true"
             aria-label="Message de ${escapeHtml(msg.name)}">
          <input type="checkbox" class="mli-checkbox" data-id="${msg.id}" aria-label="Sélectionner">
          <div class="mli-avatar" aria-hidden="true">${initials}</div>
          <div class="mli-body">
            <div class="mli-row1">
              <span class="mli-sender">${escapeHtml(msg.name)}</span>
              <span class="mli-time">${timeStr}</span>
            </div>
            <div class="mli-subject">${escapeHtml(msg.email)}</div>
            <div class="mli-preview">${escapeHtml(preview)}</div>
            <div class="mli-flags">
              ${isUnread ? '<span class="mli-unread-dot" aria-label="Non lu"></span>' : ''}
              ${msg.flagged ? '<span class="mli-flag-icon" aria-label="Marqué"><svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/></svg></span>' : ''}
              ${msg.replied ? '<span class="mli-replied-icon" aria-label="Répondu"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg></span>' : ''}
            </div>
          </div>
        </div>`;
    }).join('');

    // Wire the new items
    tmp.querySelectorAll('.mailbox-list-item').forEach(item => wireListItem(item));
    while (tmp.firstChild) fragment.appendChild(tmp.firstChild);
    listEl.appendChild(fragment);
  }

  /**
   * Open and display a message in the detail pane.
   */
  function openMessage(msg, listItem) {
    mailbox.currentMsg = msg;

    // Close reply panel if open from a previous message
    closeReplyPanel();

    // Highlight in list
    document.querySelectorAll('.mailbox-list-item').forEach(el => el.classList.remove('selected'));
    if (listItem) listItem.classList.add('selected');

    // Mark as read locally + server
    if (!msg.read) {
      msg.read = true;
      if (listItem) listItem.classList.remove('unread');
      const dot = listItem && listItem.querySelector('.mli-unread-dot');
      if (dot) dot.remove();
      fetchAPI(`/api/admin/messages/${msg.id}/read`, { method: 'PATCH' }).catch(() => {});
      loadDashboardMessages();
    }

    // Show content area
    document.getElementById('mailbox-detail-empty').style.display = 'none';
    const contentEl = document.getElementById('mailbox-detail-content');
    contentEl.style.display = 'flex';

    // Avatar
    const avatarEl = document.getElementById('msg-detail-avatar');
    if (avatarEl) avatarEl.textContent = msg.name.charAt(0).toUpperCase();

    // From name + email
    const nameEl = document.getElementById('msg-from-name');
    if (nameEl) nameEl.textContent = msg.name;

    const emailLinkEl = document.getElementById('msg-from-email-link');
    if (emailLinkEl) {
      emailLinkEl.textContent = msg.email;
      emailLinkEl.href = `mailto:${msg.email}`;
    }

    const phoneEl = document.getElementById('msg-from-phone');
    if (phoneEl) {
      if (msg.phone) {
        phoneEl.textContent = `· ${msg.phone}`;
        phoneEl.style.display = '';
      } else {
        phoneEl.style.display = 'none';
      }
    }

    // Date
    const dateEl = document.getElementById('msg-detail-date');
    if (dateEl) {
      dateEl.textContent = new Date(msg.created_at).toLocaleString('fr-FR', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    }

    // Badges
    const badgesEl = document.getElementById('msg-detail-badges');
    if (badgesEl) {
      const badges = [];
      if (msg.flagged)  badges.push('<span class="badge badge-warning">Marqué</span>');
      if (msg.replied)  badges.push('<span class="badge badge-success">Répondu</span>');
      if (msg.archived) badges.push('<span class="badge badge-info">Archivé</span>');
      badgesEl.innerHTML = badges.join('');
    }

    // Flag button label
    const flagLabel = document.getElementById('btn-msg-flag-label');
    if (flagLabel) flagLabel.textContent = msg.flagged ? 'Retirer drapeau' : 'Marquer';

    // Archive button label
    const archiveLabel = document.getElementById('btn-msg-archive-label');
    if (archiveLabel) archiveLabel.textContent = msg.archived ? 'Désarchiver' : 'Archiver';

    // Update trash button label + show restore button only in trash
    const trashLabel = document.getElementById('btn-msg-trash-label');
    if (trashLabel) trashLabel.textContent = mailbox.currentBox === 'trash' ? 'Supprimer' : 'Corbeille';
    const restoreBtn = document.getElementById('btn-msg-restore');
    if (restoreBtn) restoreBtn.style.display = mailbox.currentBox === 'trash' ? '' : 'none';

    // On tablet/mobile: slide detail pane in
    const pane = document.getElementById('mailbox-detail-pane');
    if (window.innerWidth <= 1024 && pane) pane.classList.add('panel-open');

    // Render the conversation thread (incoming + logged replies)
    renderThread(msg);
  }

  /**
   * Render the conversation thread: incoming message + sent replies.
   * Fetches replies from the server asynchronously.
   * @param {Object} msg
   */
  async function renderThread(msg) {
    const threadEl = document.getElementById('msg-thread');
    if (!threadEl) return;

    // Show the incoming message immediately
    const incomingDate = new Date(msg.created_at).toLocaleString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    threadEl.innerHTML = `
      <div class="msg-bubble incoming">
        <div class="msg-bubble-label">
          <span class="msg-bubble-label-dot"></span>
          Message reçu de ${escapeHtml(msg.name)}
          <span class="msg-bubble-date">${incomingDate}</span>
        </div>
        <div class="msg-bubble-body">${escapeHtml(msg.message || '')}</div>
      </div>
      ${msg.replied ? `
        <div class="msg-replies-loader">
          <span class="spinner" style="width:14px;height:14px;border-width:2px;"></span>
          Chargement des réponses…
        </div>
      ` : ''}
    `;

    // If there are replies, fetch and append them
    if (!msg.replied) return;

    try {
      const data = await fetchAPI(`/api/admin/messages/${msg.id}/replies`);
      const replies = data.data || [];

      // Remove loader
      const loader = threadEl.querySelector('.msg-replies-loader');
      if (loader) loader.remove();

      if (replies.length === 0) return;

      const repliesHtml = replies.map(reply => {
        const sentDate = new Date(reply.sent_at).toLocaleString('fr-FR', {
          day: '2-digit', month: 'short', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        });
        return `
          <div class="msg-bubble outgoing">
            <div class="msg-bubble-label">
              <span class="msg-bubble-label-dot"></span>
              Votre réponse
              <span class="msg-bubble-date">${sentDate}</span>
            </div>
            ${reply.subject ? `<div class="msg-bubble-subject">${escapeHtml(reply.subject)}</div>` : ''}
            <div class="msg-bubble-body">${escapeHtml(reply.body)}</div>
          </div>
        `;
      }).join('');

      threadEl.insertAdjacentHTML('beforeend', repliesHtml);

      // Scroll to latest reply
      threadEl.scrollTop = threadEl.scrollHeight;

    } catch (err) {
      console.error('Replies load error:', err);
      const loader = threadEl.querySelector('.msg-replies-loader');
      if (loader) loader.textContent = 'Impossible de charger les réponses.';
    }
  }

  /**
   * Append a newly sent reply to the thread without reloading.
   * @param {string} subject
   * @param {string} body
   */
  function appendReplyToThread(subject, body) {
    const threadEl = document.getElementById('msg-thread');
    if (!threadEl) return;

    const now = new Date().toLocaleString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    const html = `
      <div class="msg-bubble outgoing" style="animation:viewEnter 0.25s var(--ease) both;">
        <div class="msg-bubble-label">
          <span class="msg-bubble-label-dot"></span>
          Votre réponse
          <span class="msg-bubble-date">${now}</span>
        </div>
        ${subject ? `<div class="msg-bubble-subject">${escapeHtml(subject)}</div>` : ''}
        <div class="msg-bubble-body">${escapeHtml(body)}</div>
      </div>
    `;

    threadEl.insertAdjacentHTML('beforeend', html);
    threadEl.scrollTop = threadEl.scrollHeight;
  }

  function showDetailEmpty() {
    const emptyEl = document.getElementById('mailbox-detail-empty');
    const contentEl = document.getElementById('mailbox-detail-content');
    if (emptyEl) emptyEl.style.display = '';
    if (contentEl) contentEl.style.display = 'none';
    mailbox.currentMsg = null;
  }

  /**
   * Show/hide the bulk actions bar and update the selection count label.
   */
  function updateBulkActionsBar() {
    const bar = document.getElementById('mlt-bulk-actions');
    if (!bar) return;
    const count = mailbox.selectedIds.size;
    bar.style.display = count > 0 ? 'flex' : 'none';

    const countEl = document.getElementById('mlt-sel-count');
    if (countEl) countEl.textContent = count === 1 ? '1 sélectionné' : `${count} sélectionnés`;

    // Sync the "select all" checkbox state
    const chkAll = document.getElementById('chk-select-all');
    if (chkAll) {
      const total = mailbox.messages.length;
      chkAll.checked       = count > 0 && count === total;
      chkAll.indeterminate = count > 0 && count < total;
    }
  }

  // ── Folder management ────────────────────────────────────

  async function loadMailboxFolders() {
    try {
      const data = await fetchAPI('/api/admin/messages/folders');
      mailbox.folders = data.data || [];
      renderFolderList();
    } catch (error) {
      console.error('Folders load error:', error);
    }
  }

  function renderFolderList() {
    const container = document.getElementById('mailbox-folders-list');
    const sep = document.getElementById('mailbox-folders-sep');
    if (!container) return;

    if (mailbox.folders.length === 0) {
      container.innerHTML = '';
      if (sep) sep.style.display = 'none';
      return;
    }

    if (sep) sep.style.display = '';

    container.innerHTML = mailbox.folders.map(folder => {
      const color = folder.color || '#6b7280';
      return `
        <div class="mailbox-folder-item" data-folder-id="${folder.id}" role="button" tabindex="0">
          <span class="folder-dot" style="background:${escapeHtml(color)};"></span>
          <span class="mbn-label">${escapeHtml(folder.name)}</span>
          ${folder.message_count > 0 ? `<span class="mbn-count">${folder.message_count}</span>` : ''}
          <div class="folder-item-actions" style="margin-left:auto;display:flex;gap:2px;">
            <button class="btn-icon-close" data-folder-edit="${folder.id}" title="Renommer / couleur" style="font-size:0.7rem;opacity:0.6;" aria-label="Modifier le dossier">✎</button>
            <button class="btn-icon-close" data-folder-delete="${folder.id}" title="Supprimer ce dossier" style="font-size:0.75rem;" aria-label="Supprimer le dossier">✕</button>
          </div>
        </div>
      `;
    }).join('');

    // Wire clicks
    container.querySelectorAll('.mailbox-folder-item').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-folder-delete]')) return;
        if (e.target.closest('[data-folder-edit]')) return;
        const fid = parseInt(el.dataset.folderId, 10);
        loadMailbox('folder', fid);
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') el.click();
      });
    });

    // Wire edit folder buttons
    container.querySelectorAll('[data-folder-edit]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const fid = parseInt(btn.dataset.folderEdit, 10);
        openFolderEditModal(fid);
      });
    });

    // Wire delete folder buttons
    container.querySelectorAll('[data-folder-delete]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const fid = btn.dataset.folderDelete;
        if (!confirm('Supprimer ce dossier ? Les messages ne seront pas supprimés.')) return;
        try {
          await fetchAPI(`/api/admin/messages/folders/${fid}`, { method: 'DELETE' });
          await loadMailboxFolders();
          if (mailbox.currentBox === 'folder' && mailbox.currentFolderId === parseInt(fid, 10)) {
            loadMailbox('inbox', null);
          }
        } catch (err) {
          alert('Erreur lors de la suppression du dossier.');
        }
      });
    });
  }

  // ── Drag-and-drop: move messages to sidebar targets ──────

  /**
   * Activate drop zones on all sidebar nav items and folder items.
   * Called on dragstart of a list item.
   */
  function initDropTargets() {
    const targets = [
      ...document.querySelectorAll('.mailbox-nav-item[data-box]'),
      ...document.querySelectorAll('.mailbox-folder-item[data-folder-id]')
    ];

    targets.forEach(target => {
      target._dragover = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        target.classList.add('drop-target-hover');
      };
      target._dragleave = () => {
        target.classList.remove('drop-target-hover');
      };
      target._drop = async (e) => {
        e.preventDefault();
        target.classList.remove('drop-target-hover');
        const msgId = parseInt(e.dataTransfer.getData('text/plain'), 10);
        if (!msgId) return;

        const box      = target.dataset.box || null;
        const folderId = target.dataset.folderId ? parseInt(target.dataset.folderId, 10) : null;

        try {
          if (box === 'trash') {
            await fetchAPI(`/api/admin/messages/${msgId}/trash`, {
              method: 'PATCH',
              body: JSON.stringify({ deleted: true })
            });
          } else if (box === 'flagged') {
            // Flag the message (and ensure it's not trashed)
            await fetchAPI(`/api/admin/messages/${msgId}/trash`, {
              method: 'PATCH',
              body: JSON.stringify({ deleted: false })
            });
            await fetchAPI(`/api/admin/messages/${msgId}/flag`, {
              method: 'PATCH',
              body: JSON.stringify({ flagged: true })
            });
          } else if (box === 'archive') {
            // Ensure not trashed, set archived
            await fetchAPI(`/api/admin/messages/${msgId}/trash`, {
              method: 'PATCH',
              body: JSON.stringify({ deleted: false })
            });
            await fetchAPI(`/api/admin/messages/${msgId}/archive`, {
              method: 'PATCH',
              body: JSON.stringify({ archived: true })
            });
          } else if (box === 'inbox') {
            // Restore: un-trash, un-archive, un-folder
            await fetchAPI(`/api/admin/messages/${msgId}/trash`, {
              method: 'PATCH',
              body: JSON.stringify({ deleted: false })
            });
            await fetchAPI(`/api/admin/messages/${msgId}/archive`, {
              method: 'PATCH',
              body: JSON.stringify({ archived: false })
            });
            await fetchAPI(`/api/admin/messages/${msgId}/folder`, {
              method: 'PATCH',
              body: JSON.stringify({ folder_id: null })
            });
          } else if (folderId) {
            // Ensure not trashed, move to folder
            await fetchAPI(`/api/admin/messages/${msgId}/trash`, {
              method: 'PATCH',
              body: JSON.stringify({ deleted: false })
            });
            await fetchAPI(`/api/admin/messages/${msgId}/folder`, {
              method: 'PATCH',
              body: JSON.stringify({ folder_id: folderId })
            });
          }
          // Refresh current view; if dragged msg was open, clear detail
          if (mailbox.currentMsg && mailbox.currentMsg.id === msgId) {
            showDetailEmpty();
          }
          await loadMailbox(mailbox.currentBox, mailbox.currentFolderId);
        } catch (err) {
          console.error('Drop move error:', err);
        }
      };

      target.addEventListener('dragover',  target._dragover);
      target.addEventListener('dragleave', target._dragleave);
      target.addEventListener('drop',      target._drop);
    });
  }

  /**
   * Remove drop zone listeners from all sidebar targets.
   * Called on dragend.
   */
  function cleanupDropTargets() {
    const targets = [
      ...document.querySelectorAll('.mailbox-nav-item[data-box]'),
      ...document.querySelectorAll('.mailbox-folder-item[data-folder-id]')
    ];
    targets.forEach(target => {
      if (target._dragover)  { target.removeEventListener('dragover',  target._dragover);  delete target._dragover; }
      if (target._dragleave) { target.removeEventListener('dragleave', target._dragleave); delete target._dragleave; }
      if (target._drop)      { target.removeEventListener('drop',      target._drop);      delete target._drop; }
      target.classList.remove('drop-target-hover');
    });
  }

  // ── Message actions (detail pane) ───────────────────────

  /**
   * Disable a button, run an async fn, re-enable it — even on error.
   */
  async function withBtnLoading(btn, fn) {
    if (!btn) return fn();
    btn.disabled = true;
    btn.style.opacity = '0.6';
    try {
      await fn();
    } catch (err) {
      console.error(err);
    } finally {
      btn.disabled = false;
      btn.style.opacity = '';
    }
  }

  function initMailboxActions() {

    // ── Restaurer depuis la corbeille ──
    const btnRestore = document.getElementById('btn-msg-restore');
    btnRestore && btnRestore.addEventListener('click', async () => {
      if (!mailbox.currentMsg) return;
      const msg = mailbox.currentMsg;
      try {
        await fetchAPI(`/api/admin/messages/${msg.id}/trash`, {
          method: 'PATCH',
          body: JSON.stringify({ deleted: false })
        });
        showDetailEmpty();
        await loadMailbox('trash', null);
      } catch (err) {
        console.error('Restore error:', err);
      }
    });

    // ── Marquer comme non lu ──
    const btnUnread = document.getElementById('btn-msg-unread');
    btnUnread && btnUnread.addEventListener('click', async () => {
      if (!mailbox.currentMsg) return;
      const msg = mailbox.currentMsg;
      try {
        btnUnread.disabled = true;
        await fetchAPI(`/api/admin/messages/${msg.id}/read`, {
          method: 'PATCH',
          body: JSON.stringify({ read: false })
        });
        msg.read = false;
        // Restore unread state in list item
        const listItem = document.querySelector(`.mailbox-list-item[data-msg-id="${msg.id}"]`);
        if (listItem) {
          listItem.classList.add('unread');
          const flagsEl = listItem.querySelector('.mli-flags');
          if (flagsEl && !flagsEl.querySelector('.mli-unread-dot')) {
            flagsEl.insertAdjacentHTML('afterbegin', '<span class="mli-unread-dot" aria-label="Non lu"></span>');
          }
        }
        showDetailEmpty();
        loadDashboardMessages();
      } catch (err) {
        console.error('Mark unread error:', err);
      } finally {
        btnUnread.disabled = false;
      }
    });

    // ── Répondre : ouvre le panneau de réponse ──
    const btnReply = document.getElementById('btn-msg-reply');
    btnReply && btnReply.addEventListener('click', (e) => {
      e.preventDefault();
      if (!mailbox.currentMsg) return;
      openReplyPanel(mailbox.currentMsg);
    });

    // ── Fermer le panneau de réponse ──
    document.getElementById('btn-mrp-close') && document.getElementById('btn-mrp-close').addEventListener('click', closeReplyPanel);
    document.getElementById('btn-mrp-cancel') && document.getElementById('btn-mrp-cancel').addEventListener('click', closeReplyPanel);

    // ── Envoyer via mailto (ouvre client email) ──
    const btnSend = document.getElementById('btn-mrp-send');
    btnSend && btnSend.addEventListener('click', () => {
      // Le href a été construit dans openReplyPanel — on laisse le lien agir
      // On marque comme répondu après le clic
      if (!mailbox.currentMsg) return;
      markReplied(mailbox.currentMsg, 'mailto');
    });

    // ── Marquer comme répondu manuellement (sans ouvrir le client mail) ──
    const btnMarkReplied = document.getElementById('btn-mrp-mark-replied');
    btnMarkReplied && btnMarkReplied.addEventListener('click', () => {
      if (!mailbox.currentMsg) return;
      const body = document.getElementById('mrp-body')?.value || '';
      markReplied(mailbox.currentMsg, 'manual', body);
    });

    // ── Flag toggle ──
    const btnFlag = document.getElementById('btn-msg-flag');
    btnFlag && btnFlag.addEventListener('click', async () => {
      if (!mailbox.currentMsg) return;
      const msg = mailbox.currentMsg;
      const newFlagged = !msg.flagged;
      await withBtnLoading(btnFlag, async () => {
        await fetchAPI(`/api/admin/messages/${msg.id}/flag`, {
          method: 'PATCH',
          body: JSON.stringify({ flagged: newFlagged })
        });
        msg.flagged = newFlagged;
        btnFlag.classList.toggle('is-active', newFlagged);
        const label = document.getElementById('btn-msg-flag-label');
        if (label) label.textContent = newFlagged ? 'Retirer drapeau' : 'Marquer';
        refreshDetailBadges(msg);
        updateListItemIcons(msg);
      });
    });

    // ── Archive toggle ──
    const btnArchive = document.getElementById('btn-msg-archive');
    btnArchive && btnArchive.addEventListener('click', async () => {
      if (!mailbox.currentMsg) return;
      const msg = mailbox.currentMsg;
      const newArchived = !msg.archived;
      await withBtnLoading(btnArchive, async () => {
        await fetchAPI(`/api/admin/messages/${msg.id}/archive`, {
          method: 'PATCH',
          body: JSON.stringify({ archived: newArchived })
        });
        showDetailEmpty();
        await loadMailbox(mailbox.currentBox, mailbox.currentFolderId);
      });
    });

    // ── Déplacer dans un dossier ──
    const btnMove = document.getElementById('btn-msg-move');
    btnMove && btnMove.addEventListener('click', () => {
      if (!mailbox.currentMsg) return;
      showFolderPickerForMessage(mailbox.currentMsg.id);
    });

    // ── Corbeille / Supprimer définitivement ──
    const btnTrash = document.getElementById('btn-msg-trash');
    btnTrash && btnTrash.addEventListener('click', () => {
      if (!mailbox.currentMsg) return;
      if (mailbox.currentBox === 'trash') {
        // Déjà dans la corbeille → proposition de suppression définitive
        showDeleteConfirm(mailbox.currentMsg.id);
      } else {
        // Déplace à la corbeille sans confirmation
        fetchAPI(`/api/admin/messages/${mailbox.currentMsg.id}/trash`, {
          method: 'PATCH',
          body: JSON.stringify({ deleted: true })
        }).then(() => {
          showDetailEmpty();
          loadMailbox(mailbox.currentBox, mailbox.currentFolderId);
        }).catch(err => console.error(err));
      }
    });

    // ── Modal confirmation suppression définitive ──
    document.getElementById('btn-confirm-cancel') && document.getElementById('btn-confirm-cancel').addEventListener('click', () => {
      document.getElementById('msg-confirm-delete').style.display = 'none';
    });
    document.getElementById('msg-confirm-delete')?.querySelector('.msg-confirm-backdrop')?.addEventListener('click', () => {
      document.getElementById('msg-confirm-delete').style.display = 'none';
    });
    document.getElementById('btn-confirm-delete') && document.getElementById('btn-confirm-delete').addEventListener('click', async () => {
      const modal = document.getElementById('msg-confirm-delete');
      const id = modal.dataset.targetId;
      modal.style.display = 'none';
      try {
        if (id === '__empty_trash__') {
          await fetchAPI('/api/admin/messages/trash/empty', { method: 'DELETE' });
          showDetailEmpty();
          await loadMailbox('trash', null);
        } else if (id === '__bulk_delete__') {
          const ids = JSON.parse(modal.dataset.bulkIds || '[]');
          await runBulkOp(ids,
            bulkId => fetchAPI(`/api/admin/messages/${bulkId}`, { method: 'DELETE' }),
            'Supprimer définitivement'
          );
          mailbox.selectedIds.clear();
          updateBulkActionsBar();
          showDetailEmpty();
          await loadMailbox('trash', null);
        } else {
          await fetchAPI(`/api/admin/messages/${id}`, { method: 'DELETE' });
          showDetailEmpty();
          await loadMailbox(mailbox.currentBox, mailbox.currentFolderId);
        }
      } catch (err) { console.error(err); }
    });
  }

  function showDeleteConfirm(msgId) {
    const modal = document.getElementById('msg-confirm-delete');
    if (!modal) return;
    modal.dataset.targetId = msgId;
    // Always reset to single-delete text (empty-trash path mutates these)
    const title = modal.querySelector('.msg-confirm-title');
    const desc  = modal.querySelector('.msg-confirm-desc');
    if (title) title.textContent = 'Supprimer définitivement ?';
    if (desc)  desc.textContent  = 'Ce message sera supprimé définitivement. Cette action est irréversible.';
    modal.style.display = 'flex';
  }

  // ── Reply panel ──────────────────────────────────────────

  // AbortController for reply panel dynamic listeners — avoids listener accumulation
  let _replyPanelAbort = null;

  function openReplyPanel(msg) {
    const panel = document.getElementById('msg-reply-panel');
    if (!panel) return;

    // Abort any previously attached dynamic listeners
    if (_replyPanelAbort) { _replyPanelAbort.abort(); }
    _replyPanelAbort = new AbortController();
    const { signal } = _replyPanelAbort;

    // Pré-remplir le nom
    const toName = document.getElementById('mrp-to-name');
    if (toName) toName.textContent = msg.name;

    // Charger le brouillon depuis localStorage si disponible
    const draftKey = `bra_draft_${msg.id}`;
    const textarea = document.getElementById('mrp-body');
    if (textarea) {
      textarea.value = localStorage.getItem(draftKey) || '';
    }

    // Cocher "Inclure le message original" par défaut
    const quote = document.getElementById('mrp-include-quote');
    if (quote) quote.checked = true;

    // Vider feedback
    const fb = document.getElementById('mrp-feedback');
    if (fb) { fb.textContent = ''; fb.className = 'mrp-feedback'; }

    panel.style.display = 'flex';
    if (textarea) textarea.focus();

    // Mettre à jour le href du bouton "Ouvrir dans mon client email" dynamiquement
    updateMailtoHref(msg);

    // Re-calculer à chaque frappe, auto-sauvegarder brouillon, signal évite l'accumulation
    textarea && textarea.addEventListener('input', () => {
      updateMailtoHref(msg);
      localStorage.setItem(draftKey, textarea.value);
    }, { signal });
    quote && quote.addEventListener('change', () => updateMailtoHref(msg), { signal });
  }

  function closeReplyPanel() {
    const panel = document.getElementById('msg-reply-panel');
    if (panel) panel.style.display = 'none';
  }

  function updateMailtoHref(msg) {
    const btn = document.getElementById('btn-mrp-send');
    if (!btn) return;

    const textarea = document.getElementById('mrp-body');
    const quoteCheckbox = document.getElementById('mrp-include-quote');
    const userText = textarea ? textarea.value : '';
    const includeQuote = quoteCheckbox ? quoteCheckbox.checked : true;

    const subject = encodeURIComponent(`Re: Message de contact — ${msg.name}`);

    const sentDate = new Date(msg.created_at).toLocaleString('fr-FR', {
      day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    let bodyText = userText;
    if (includeQuote) {
      bodyText += `\n\n---\nMessage original du ${sentDate} :\n${msg.message}`;
    }

    btn.href = `mailto:${msg.email}?subject=${subject}&body=${encodeURIComponent(bodyText)}`;
  }

  function markReplied(msg, source, bodyText) {
    if (msg.replied) {
      // Déjà répondu — ferme juste le panneau sans dupliquer l'entrée
      closeReplyPanel();
      return;
    }

    const textarea = document.getElementById('mrp-body');
    const quoteCheckbox = document.getElementById('mrp-include-quote');
    const text = bodyText || (textarea ? textarea.value : '');
    const includeQuote = quoteCheckbox ? quoteCheckbox.checked : false;

    const fullBody = includeQuote
      ? `${text}\n\n[Message original :\n${msg.message}]`
      : text;

    const subject = `Re: Message de contact — ${msg.name}`;

    // Effacer le brouillon sauvegardé
    localStorage.removeItem(`bra_draft_${msg.id}`);

    // Sauvegarder en DB (note de suivi)
    fetchAPI(`/api/admin/messages/${msg.id}/reply-log`, {
      method: 'POST',
      body: JSON.stringify({ subject, body: fullBody || `(Réponse envoyée via client email)` })
    }).catch(() => {});

    msg.replied = true;
    refreshDetailBadges(msg);
    updateListItemIcons(msg);

    // Ajouter la bulle dans le fil
    appendReplyToThread(subject, fullBody || '(Réponse envoyée via client email)');

    const fb = document.getElementById('mrp-feedback');
    if (fb) { fb.textContent = 'Marqué comme répondu.'; fb.className = 'mrp-feedback success'; }

    setTimeout(closeReplyPanel, 1200);
  }

  // ── Helpers badges + icônes ──────────────────────────────

  function refreshDetailBadges(msg) {
    const badgesEl = document.getElementById('msg-detail-badges');
    if (!badgesEl) return;
    const badges = [];
    if (msg.flagged)  badges.push('<span class="badge badge-warning">Marqué</span>');
    if (msg.replied)  badges.push('<span class="badge badge-success">Répondu</span>');
    if (msg.archived) badges.push('<span class="badge badge-info">Archivé</span>');
    badgesEl.innerHTML = badges.join('');
  }

  function updateListItemIcons(msg) {
    const listItem = document.querySelector(`.mailbox-list-item[data-msg-id="${msg.id}"]`);
    if (!listItem) return;
    const flagsEl = listItem.querySelector('.mli-flags');
    if (!flagsEl) return;

    // Flag icon
    const existingFlag = flagsEl.querySelector('.mli-flag-icon');
    if (msg.flagged && !existingFlag) {
      flagsEl.insertAdjacentHTML('beforeend', '<span class="mli-flag-icon" aria-label="Marqué"><svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/></svg></span>');
    } else if (!msg.flagged && existingFlag) {
      existingFlag.remove();
    }

    // Replied icon
    const existingReply = flagsEl.querySelector('.mli-replied-icon');
    if (msg.replied && !existingReply) {
      flagsEl.insertAdjacentHTML('beforeend', '<span class="mli-replied-icon" aria-label="Répondu"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg></span>');
    }
  }

  // ── Bulk actions ─────────────────────────────────────────

  /**
   * Run a bulk operation on selected IDs, collecting failures.
   * Shows an alert if some requests fail.
   */
  async function runBulkOp(ids, requestFn, label) {
    const results = await Promise.all(ids.map(id =>
      requestFn(id).then(() => ({ ok: true })).catch(() => ({ ok: false, id }))
    ));
    const failed = results.filter(r => !r.ok);
    if (failed.length > 0) {
      alert(`${label} : ${failed.length} message(s) sur ${ids.length} n'ont pas pu être traités. Veuillez réessayer.`);
    }
  }

  function initBulkActions() {
    // "Select all" checkbox
    const chkSelectAll = document.getElementById('chk-select-all');
    chkSelectAll && chkSelectAll.addEventListener('change', () => {
      const items = document.querySelectorAll('.mli-checkbox');
      if (chkSelectAll.checked) {
        items.forEach(cb => {
          cb.checked = true;
          const id = parseInt(cb.dataset.id, 10);
          mailbox.selectedIds.add(id);
          cb.closest('.mailbox-list-item')?.classList.add('selected');
        });
      } else {
        items.forEach(cb => {
          cb.checked = false;
          cb.closest('.mailbox-list-item')?.classList.remove('selected');
        });
        mailbox.selectedIds.clear();
      }
      updateBulkActionsBar();
    });

    // Bulk mark read
    const btnBulkRead = document.getElementById('btn-bulk-read');
    btnBulkRead && btnBulkRead.addEventListener('click', async () => {
      const ids = [...mailbox.selectedIds];
      await runBulkOp(ids,
        id => fetchAPI(`/api/admin/messages/${id}/read`, { method: 'PATCH' }),
        'Marquer comme lu'
      );
      mailbox.selectedIds.clear();
      updateBulkActionsBar();
      await loadMailbox(mailbox.currentBox, mailbox.currentFolderId);
    });

    // Bulk archive
    const btnBulkArchive = document.getElementById('btn-bulk-archive');
    btnBulkArchive && btnBulkArchive.addEventListener('click', async () => {
      const ids = [...mailbox.selectedIds];
      await runBulkOp(ids,
        id => fetchAPI(`/api/admin/messages/${id}/archive`, {
          method: 'PATCH', body: JSON.stringify({ archived: true })
        }),
        'Archiver'
      );
      mailbox.selectedIds.clear();
      updateBulkActionsBar();
      await loadMailbox(mailbox.currentBox, mailbox.currentFolderId);
    });

    // Bulk unarchive (archive box only)
    const btnBulkUnarchive = document.getElementById('btn-bulk-unarchive');
    btnBulkUnarchive && btnBulkUnarchive.addEventListener('click', async () => {
      const ids = [...mailbox.selectedIds];
      await runBulkOp(ids,
        id => fetchAPI(`/api/admin/messages/${id}/archive`, {
          method: 'PATCH', body: JSON.stringify({ archived: false })
        }),
        'Désarchiver'
      );
      mailbox.selectedIds.clear();
      updateBulkActionsBar();
      await loadMailbox(mailbox.currentBox, mailbox.currentFolderId);
    });

    // Bulk trash
    const btnBulkTrash = document.getElementById('btn-bulk-trash');
    btnBulkTrash && btnBulkTrash.addEventListener('click', async () => {
      const ids = [...mailbox.selectedIds];
      await runBulkOp(ids,
        id => fetchAPI(`/api/admin/messages/${id}/trash`, {
          method: 'PATCH', body: JSON.stringify({ deleted: true })
        }),
        'Mettre à la corbeille'
      );
      mailbox.selectedIds.clear();
      updateBulkActionsBar();
      showDetailEmpty();
      await loadMailbox(mailbox.currentBox, mailbox.currentFolderId);
    });

    // Bulk restore (trash only)
    const btnBulkRestore = document.getElementById('btn-bulk-restore');
    btnBulkRestore && btnBulkRestore.addEventListener('click', async () => {
      const ids = [...mailbox.selectedIds];
      await runBulkOp(ids,
        id => fetchAPI(`/api/admin/messages/${id}/trash`, {
          method: 'PATCH', body: JSON.stringify({ deleted: false })
        }),
        'Restaurer'
      );
      mailbox.selectedIds.clear();
      updateBulkActionsBar();
      showDetailEmpty();
      await loadMailbox('trash', null);
    });

    // Bulk delete (permanent, trash only)
    const btnBulkDelete = document.getElementById('btn-bulk-delete');
    btnBulkDelete && btnBulkDelete.addEventListener('click', () => {
      const ids = [...mailbox.selectedIds];
      if (ids.length === 0) return;
      const modal = document.getElementById('msg-confirm-delete');
      if (!modal) return;
      modal.dataset.targetId = '__bulk_delete__';
      modal.dataset.bulkIds  = JSON.stringify(ids);
      const title = modal.querySelector('.msg-confirm-title');
      const desc  = modal.querySelector('.msg-confirm-desc');
      if (title) title.textContent = ids.length === 1
        ? 'Supprimer ce message ?'
        : `Supprimer ces ${ids.length} messages ?`;
      if (desc) desc.textContent = 'Cette suppression est définitive et irréversible.';
      modal.style.display = 'flex';
    });

    // Empty trash → modal de confirmation
    const btnEmpty = document.getElementById('btn-empty-trash');
    btnEmpty && btnEmpty.addEventListener('click', () => {
      const modal = document.getElementById('msg-confirm-delete');
      if (!modal) return;
      modal.dataset.targetId = '__empty_trash__';
      // Adapter le texte pour "vider la corbeille"
      const title = modal.querySelector('.msg-confirm-title');
      const desc  = modal.querySelector('.msg-confirm-desc');
      if (title) title.textContent = 'Vider la corbeille ?';
      if (desc)  desc.textContent  = 'Tous les messages de la corbeille seront supprimés définitivement. Cette action est irréversible.';
      modal.style.display = 'flex';
    });

  }

  // ── Sidebar nav wiring ───────────────────────────────────

  function initMailboxNav() {
    document.querySelectorAll('.mailbox-nav-item[data-box]').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        loadMailbox(item.dataset.box, null);
      });
    });

    // "Nouveau dossier" button
    const btnNewFolder = document.getElementById('btn-compose-folder');
    btnNewFolder && btnNewFolder.addEventListener('click', () => {
      const name = prompt('Nom du dossier :');
      if (!name || !name.trim()) return;

      const color = ['#0e176a', '#b49f40', '#0d7b6e', '#dc2626', '#7c3aed'][Math.floor(Math.random() * 5)];

      fetchAPI('/api/admin/messages/folders', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), color })
      }).then(() => {
        loadMailboxFolders();
      }).catch(() => {
        alert('Erreur lors de la création du dossier.');
      });
    });
  }

  // ── Sidebar mobile toggle ────────────────────────────────

  function initMailboxSidebarToggle() {
    const toggle  = document.getElementById('btn-mailbox-sidebar-toggle');
    const sidebar = document.getElementById('mailbox-sidebar');
    const overlay = document.getElementById('mailbox-sidebar-overlay');
    if (!toggle || !sidebar) return;

    function openSidebar() {
      sidebar.classList.add('sidebar-open');
      if (overlay) overlay.classList.add('active');
    }
    function closeSidebar() {
      sidebar.classList.remove('sidebar-open');
      if (overlay) overlay.classList.remove('active');
    }

    toggle.addEventListener('click', openSidebar);
    overlay && overlay.addEventListener('click', closeSidebar);

    // Close when a nav item is clicked on mobile
    document.querySelectorAll('.mailbox-nav-item[data-box], .mailbox-folder-item').forEach(item => {
      item.addEventListener('click', () => {
        if (window.innerWidth <= 768) closeSidebar();
      });
    });
  }

  // ── Search ───────────────────────────────────────────────

  function initMailboxSearch() {
    const input    = document.getElementById('mailbox-search');
    const clearBtn = document.getElementById('btn-mailbox-search-clear');
    if (!input) return;

    let debounceTimer = null;

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      clearBtn && (clearBtn.style.display = q ? 'flex' : 'none');

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        mailbox.searchQuery = q;
        applySearch();
      }, 200);
    });

    clearBtn && clearBtn.addEventListener('click', () => {
      input.value = '';
      clearBtn.style.display = 'none';
      mailbox.searchQuery = '';
      applySearch();
      input.focus();
    });
  }

  function applySearch() {
    const q = mailbox.searchQuery;
    const listEl = document.getElementById('mailbox-list');
    if (!listEl) return;

    if (!q) {
      // Restore full list
      listEl.querySelectorAll('.mailbox-list-item').forEach(el => {
        el.style.display = '';
      });
      return;
    }

    listEl.querySelectorAll('.mailbox-list-item').forEach(el => {
      const msgId = parseInt(el.dataset.msgId, 10);
      const msg   = mailbox.messages.find(m => m.id === msgId);
      if (!msg) { el.style.display = 'none'; return; }
      const haystack = [msg.name, msg.email, msg.message || '', msg.phone || '']
        .join(' ').toLowerCase();
      el.style.display = haystack.includes(q) ? '' : 'none';
    });
  }

  // ── Load more ────────────────────────────────────────────

  function initLoadMore() {
    const btn = document.getElementById('btn-load-more');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      if (!mailbox.hasMore) return;
      btn.disabled = true;
      btn.textContent = 'Chargement…';
      await loadMailbox(mailbox.currentBox, mailbox.currentFolderId, true);
      btn.disabled = false;
      btn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.5"/></svg> Charger plus`;
    });
  }

  // ── Folder edit modal ────────────────────────────────────

  let _editFolderId = null;
  let _editFolderColor = null;

  function initFolderEditModal() {
    const modal     = document.getElementById('modal-edit-folder');
    const saveBtn   = document.getElementById('btn-edit-folder-save');
    const cancelBtn = document.getElementById('btn-edit-folder-cancel');
    if (!modal) return;

    // Cancel / backdrop
    cancelBtn && cancelBtn.addEventListener('click', () => { modal.style.display = 'none'; });
    modal.querySelector('.msg-confirm-backdrop')?.addEventListener('click', () => { modal.style.display = 'none'; });

    // Color swatches
    modal.querySelectorAll('.color-swatch').forEach(swatch => {
      swatch.addEventListener('click', () => {
        modal.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
        swatch.classList.add('selected');
        _editFolderColor = swatch.dataset.color;
      });
    });

    // Save
    saveBtn && saveBtn.addEventListener('click', async () => {
      const name = document.getElementById('edit-folder-name')?.value.trim();
      if (!name) { document.getElementById('edit-folder-name')?.focus(); return; }
      if (!_editFolderId) return;
      try {
        saveBtn.disabled = true;
        await fetchAPI(`/api/admin/messages/folders/${_editFolderId}`, {
          method: 'PATCH',
          body: JSON.stringify({ name, color: _editFolderColor || undefined })
        });
        modal.style.display = 'none';
        await loadMailboxFolders();
        // Refresh title if we were viewing this folder
        if (mailbox.currentBox === 'folder' && mailbox.currentFolderId === _editFolderId) {
          const titleEl = document.getElementById('mailbox-box-title');
          if (titleEl) titleEl.textContent = name;
        }
      } catch (err) {
        alert('Erreur lors de la modification du dossier.');
      } finally {
        saveBtn.disabled = false;
      }
    });
  }

  function openFolderEditModal(folderId) {
    const modal  = document.getElementById('modal-edit-folder');
    const folder = mailbox.folders.find(f => f.id === folderId);
    if (!modal || !folder) return;

    _editFolderId    = folderId;
    _editFolderColor = folder.color || '#6b7280';

    const nameInput = document.getElementById('edit-folder-name');
    if (nameInput) nameInput.value = folder.name;

    // Highlight current color
    modal.querySelectorAll('.color-swatch').forEach(s => {
      s.classList.toggle('selected', s.dataset.color === _editFolderColor);
    });

    modal.style.display = 'flex';
    nameInput && nameInput.focus();
  }

  // ── Inline folder picker ─────────────────────────────────

  function showFolderPickerForMessage(msgId) {
    // Remove any existing picker
    document.getElementById('folder-picker-dropdown')?.remove();

    const btnMove = document.getElementById('btn-msg-move');
    if (!btnMove) return;

    const picker = document.createElement('div');
    picker.id = 'folder-picker-dropdown';
    picker.style.cssText = `
      position:fixed;
      background:var(--surface);
      border:1px solid var(--border);
      border-radius:var(--r-md);
      box-shadow:var(--shadow-lg);
      z-index:999;
      min-width:180px;
      overflow:hidden;
    `;

    const rect = btnMove.getBoundingClientRect();
    picker.style.top  = `${rect.bottom + 4}px`;
    picker.style.left = `${rect.left}px`;

    const options = [
      { label: '— Retirer du dossier', folderId: null },
      ...mailbox.folders.map(f => ({ label: f.name, folderId: f.id, color: f.color }))
    ];

    picker.innerHTML = options.map(opt => `
      <button data-folder-pick="${opt.folderId ?? ''}" style="
        display:flex;align-items:center;gap:8px;
        width:100%;padding:8px 14px;
        background:none;border:none;
        font-family:var(--font);font-size:0.875rem;
        color:var(--text-primary);cursor:pointer;text-align:left;
        transition:background var(--t-fast);
      " onmouseover="this.style.background='var(--surface-2)'" onmouseout="this.style.background='none'">
        ${opt.color ? `<span style="width:8px;height:8px;border-radius:50%;background:${escapeHtml(opt.color)};flex-shrink:0;display:inline-block;"></span>` : ''}
        ${escapeHtml(opt.label)}
      </button>
    `).join('');

    document.body.appendChild(picker);

    picker.querySelectorAll('[data-folder-pick]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const raw = btn.dataset.folderPick;
        const fid = raw === '' ? null : parseInt(raw, 10);
        picker.remove();
        try {
          await fetchAPI(`/api/admin/messages/${msgId}/folder`, {
            method: 'PATCH',
            body: JSON.stringify({ folder_id: fid })
          });
          await loadMailbox(mailbox.currentBox, mailbox.currentFolderId);
        } catch (err) {
          alert('Erreur lors du déplacement.');
        }
      });
    });

    // Close picker on outside click
    const closePicker = (e) => {
      if (!picker.contains(e.target) && e.target !== btnMove) {
        picker.remove();
        document.removeEventListener('click', closePicker, { capture: true });
      }
    };
    setTimeout(() => document.addEventListener('click', closePicker, { capture: true }), 50);
  }

  // Keep markAsRead accessible for dashboard widget
  window.adminPanel.markAsRead = async function(messageId) {
    try {
      await fetchAPI(`/api/admin/messages/${messageId}/read`, { method: 'PATCH' });
      loadDashboardMessages();
      if (currentView === 'messages') await loadMailbox(mailbox.currentBox, mailbox.currentFolderId);
    } catch (error) {
      console.error('Mark as read error:', error);
    }
  };

  // ============================================================
  // CONFIG
  // ============================================================

  async function loadConfig() {
    try {
      const data = await fetchAPI('/api/admin/config');
      const config = data.data || {};

      setValue('filter_keyword', config.filter_keyword || 'PROJET');
      setChecked('instagram_enabled', config.instagram_enabled === 'true');
      setChecked('facebook_enabled',  config.facebook_enabled  === 'true');
      setChecked('linkedin_enabled',  config.linkedin_enabled  === 'true');
      setChecked('sync_auto_enabled', config.sync_auto_enabled === 'true');

    } catch (error) {
      console.error('Config load error:', error);
    }
  }

  function initConfigForm() {
    const form = document.getElementById('config-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const configData = {
        filter_keyword:    getVal('filter_keyword'),
        instagram_enabled: isChecked('instagram_enabled'),
        facebook_enabled:  isChecked('facebook_enabled'),
        linkedin_enabled:  isChecked('linkedin_enabled'),
        sync_auto_enabled: isChecked('sync_auto_enabled')
      };

      try {
        await fetchAPI('/api/admin/config', {
          method: 'PATCH',
          body: JSON.stringify(configData)
        });
        showFormFeedback('config-message', 'Configuration enregistrée avec succès.', 'success');

      } catch (error) {
        showFormFeedback('config-message', 'Erreur lors de l\'enregistrement.', 'error');
      }
    });
  }

  // ============================================================
  // SYNC
  // ============================================================

  async function loadSyncHistory() {
    const tbody = document.getElementById('sync-history-tbody');
    if (!tbody) return;
    tbody.innerHTML = `<tr><td colspan="7" class="table-placeholder"><div class="spinner"></div></td></tr>`;

    try {
      const data = await fetchAPI('/api/admin/sync-history');
      const history = data.data || [];

      if (history.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="table-placeholder text-muted">Aucun historique de synchronisation</td></tr>`;
        return;
      }

      const statusMap = { success: 'badge-success', error: 'badge-error', running: 'badge-running' };

      tbody.innerHTML = history.map(sync => {
        const date = new Date(sync.started_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        const badgeClass = statusMap[sync.status] || 'badge-info';

        return `
          <tr>
            <td class="text-muted" style="font-variant-numeric:tabular-nums;white-space:nowrap;">${date}</td>
            <td class="font-medium">${escapeHtml(sync.platform)}</td>
            <td><span class="badge ${badgeClass}">${escapeHtml(sync.status)}</span></td>
            <td style="text-align:center;font-variant-numeric:tabular-nums;">${sync.posts_fetched   || 0}</td>
            <td style="text-align:center;font-variant-numeric:tabular-nums;">${sync.posts_filtered  || 0}</td>
            <td style="text-align:center;font-variant-numeric:tabular-nums;">${sync.posts_inserted  || 0}</td>
            <td style="text-align:center;font-variant-numeric:tabular-nums;">${sync.posts_updated   || 0}</td>
          </tr>
        `;
      }).join('');

    } catch (error) {
      console.error('Sync history error:', error);
      tbody.innerHTML = `<tr><td colspan="7" class="table-placeholder text-muted">Erreur de chargement</td></tr>`;
    }
  }

  function initSyncControls() {
    const btnTrigger = document.getElementById('btn-trigger-sync');
    const btnSyncNow = document.getElementById('btn-sync-now');
    const statusEl   = document.getElementById('sync-status');

    if (!btnTrigger) return;

    async function triggerSync() {
      // Disable buttons
      setButtonLoading(btnTrigger, true, 'Synchronisation en cours…');
      if (btnSyncNow) btnSyncNow.disabled = true;

      // Show running state
      showSyncStatus('running', 'Synchronisation en cours…', null);

      try {
        const result = await fetchAPI('/api/admin/sync', { method: 'POST' });

        if (result.success) {
          const stats = result.stats || {};
          showSyncStatus('success', 'Synchronisation terminée', stats);
          setTimeout(loadSyncHistory, 800);
        } else {
          throw new Error(result.error || 'Erreur inconnue');
        }

      } catch (error) {
        showSyncStatus('error', error.message || 'Erreur lors de la synchronisation', null);

      } finally {
        setButtonLoading(btnTrigger, false, null, `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="23 4 23 10 17 10"></polyline>
            <polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
          </svg>
          Lancer la synchronisation
        `);
        if (btnSyncNow) btnSyncNow.disabled = false;
      }
    }

    function showSyncStatus(type, message, stats) {
      if (!statusEl) return;

      let content = `<h4>${escapeHtml(message)}</h4>`;

      if (type === 'running') {
        content = `
          <h4 style="display:flex;align-items:center;gap:10px;">
            <span class="spinner" style="width:16px;height:16px;border-width:2px;"></span>
            ${escapeHtml(message)}
          </h4>
        `;
      }

      if (stats && type === 'success') {
        content += `
          <div class="sync-stats-grid" style="margin-top:1rem;">
            <div class="sync-stat"><div class="sync-stat-value">${stats.posts_fetched  || 0}</div><div class="sync-stat-label">Récupérés</div></div>
            <div class="sync-stat"><div class="sync-stat-value">${stats.posts_filtered || 0}</div><div class="sync-stat-label">Filtrés</div></div>
            <div class="sync-stat"><div class="sync-stat-value">${stats.posts_inserted || 0}</div><div class="sync-stat-label">Insérés</div></div>
            <div class="sync-stat"><div class="sync-stat-value">${stats.posts_updated  || 0}</div><div class="sync-stat-label">Mis à jour</div></div>
          </div>
        `;
      }

      statusEl.innerHTML = `<div class="sync-inner">${content}</div>`;
      statusEl.className = `sync-status-card active ${type}`;
    }

    btnTrigger.addEventListener('click', triggerSync);
    btnSyncNow && btnSyncNow.addEventListener('click', triggerSync);
  }

  // ============================================================
  // MODALS
  // ============================================================

  function initModals() {
    // Close buttons (class .modal-close, both inline and in header)
    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', closeAllModals);
    });

    // Backdrop click
    document.querySelectorAll('.modal-backdrop').forEach(bd => {
      bd.addEventListener('click', closeAllModals);
    });

    // ESC key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });

    // Add project button
    const btnAdd = document.getElementById('btn-add-project');
    btnAdd && btnAdd.addEventListener('click', () => openModal('modal-add-project'));

    // Edit project form
    const editForm = document.getElementById('edit-project-form');
    editForm && editForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const projectId = getVal('edit-project-id');

      // Build media array from the hidden value field
      const mediaUrl = getVal('edit-media-value').trim();
      const mediaArr = mediaUrl ? [{ url: mediaUrl, type: 'image' }] : [];

      const payload = {
        title:         getVal('edit-title'),
        location:      getVal('edit-location'),
        text_original: getVal('edit-text_original'),
        summary:       getVal('edit-summary'),
        is_active:     isChecked('edit-is_active'),
        media:         mediaArr
      };

      try {
        await fetchAPI(`/api/admin/projects/${projectId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });

        showFormFeedback('edit-project-message', 'Projet mis à jour.', 'success');
        setTimeout(() => { closeAllModals(); loadProjects(); }, 1200);

      } catch (error) {
        showFormFeedback('edit-project-message', 'Erreur lors de la mise à jour.', 'error');
      }
    });

    // Add project form
    const addForm = document.getElementById('add-project-form');
    addForm && addForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Build media array from the hidden value field
      const mediaUrl = getVal('add-media-value').trim();
      const mediaArr = mediaUrl ? [{ url: mediaUrl, type: 'image' }] : [];

      const payload = {
        title:         getVal('add-title'),
        location:      getVal('add-location'),
        url:           getVal('add-url'),
        text_original: getVal('add-text_original'),
        media:         mediaArr
      };

      try {
        await fetchAPI('/api/admin/projects', {
          method: 'POST',
          body: JSON.stringify(payload)
        });

        showFormFeedback('add-project-message', 'Projet créé avec succès.', 'success');
        setTimeout(() => {
          closeAllModals();
          loadProjects();
          addForm.reset();
          // Reset media section
          const previewWrap = document.getElementById('add-media-preview');
          if (previewWrap) previewWrap.style.display = 'none';
          const valueInput = document.getElementById('add-media-value');
          if (valueInput) valueInput.value = '';
          const urlInput = document.getElementById('add-media-url');
          if (urlInput) urlInput.value = '';
          const filename = document.getElementById('add-media-filename');
          if (filename) filename.textContent = 'Aucun fichier sélectionné';
          const statusEl = document.getElementById('add-media-status');
          if (statusEl) { statusEl.textContent = ''; statusEl.style.display = 'none'; }
        }, 1200);

      } catch (error) {
        showFormFeedback('add-project-message', 'Erreur lors de la création.', 'error');
      }
    });

    // Wire media sections for both modals
    initMediaSection('edit');
    initMediaSection('add');
  }

  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add('active');
    // Focus first input
    setTimeout(() => {
      const first = modal.querySelector('input, textarea, select');
      if (first) first.focus();
    }, 100);
  }

  function closeAllModals() {
    document.querySelectorAll('.modal.active').forEach(m => m.classList.remove('active'));
  }

  // ============================================================
  // MEDIA / IMAGE UPLOAD
  // ============================================================

  /**
   * Upload a File to POST /api/admin/upload.
   * Uses fetch() directly (NOT fetchAPI) to avoid forced Content-Type: application/json.
   * @param {File} file
   * @param {function} onProgress - called with 0..100 (faked via XHR)
   * @returns {Promise<string>} public URL e.g. "/uploads/abc.jpg"
   */
  async function uploadImageFile(file, onProgress) {
    const token = localStorage.getItem('accessToken');
    const formData = new FormData();
    formData.append('image', file);

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/admin/upload');
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 90)); // cap at 90 until server responds
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status === 201) {
          try {
            const data = JSON.parse(xhr.responseText);
            if (onProgress) onProgress(100);
            resolve(data.url);
          } catch (e) {
            reject(new Error('Réponse invalide du serveur.'));
          }
        } else {
          try {
            const err = JSON.parse(xhr.responseText);
            reject(new Error(err.error || `Erreur HTTP ${xhr.status}`));
          } catch {
            reject(new Error(`Erreur HTTP ${xhr.status}`));
          }
        }
      });

      xhr.addEventListener('error', () => reject(new Error('Erreur réseau lors de l\'upload.')));
      xhr.send(formData);
    });
  }

  /**
   * Wire up the media section for a given modal prefix ('add' or 'edit').
   * @param {string} prefix - 'add' or 'edit'
   */
  function initMediaSection(prefix) {
    const urlInput    = document.getElementById(`${prefix}-media-url`);
    const applyBtn    = document.getElementById(`${prefix}-media-url-apply`);
    const fileInput   = document.getElementById(`${prefix}-media-file`);
    const fileLabel   = document.querySelector(`label[for="${prefix}-media-file"]`);
    const filename    = document.getElementById(`${prefix}-media-filename`);
    const progressEl  = document.getElementById(`${prefix}-media-progress`);
    const progressBar = document.getElementById(`${prefix}-media-progress-bar`);
    const statusEl    = document.getElementById(`${prefix}-media-status`);
    const previewWrap = document.getElementById(`${prefix}-media-preview`);
    const previewImg  = document.getElementById(`${prefix}-media-img`);
    const removeBtn   = document.getElementById(`${prefix}-media-remove`);
    const valueInput  = document.getElementById(`${prefix}-media-value`);

    if (!urlInput) return;

    function showPreview(url) {
      if (!url) {
        previewWrap.style.display = 'none';
        previewImg.src = '';
        valueInput.value = '';
        return;
      }
      previewImg.src = url;
      previewWrap.style.display = 'inline-block';
      valueInput.value = url;
    }

    function showStatus(msg, isError) {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.style.color = isError ? 'var(--error)' : 'var(--success)';
      statusEl.style.display = msg ? 'block' : 'none';
    }

    // Apply URL button
    applyBtn && applyBtn.addEventListener('click', () => {
      const url = urlInput.value.trim();
      if (!url) return;
      showPreview(url);
      showStatus('', false);
      if (filename) filename.textContent = 'Aucun fichier sélectionné';
    });

    // Also apply on Enter in the URL field
    urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); applyBtn && applyBtn.click(); }
    });

    // File input change → upload immediately
    fileInput && fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;

      if (filename) filename.textContent = file.name;

      // Show progress bar
      if (progressEl) progressEl.style.display = 'block';
      if (progressBar) progressBar.style.width = '0%';
      showStatus('Upload en cours…', false);

      try {
        const url = await uploadImageFile(file, (pct) => {
          if (progressBar) progressBar.style.width = `${pct}%`;
        });

        showPreview(url);
        if (urlInput) urlInput.value = url;
        showStatus('Image uploadée et compressée.', false);

        setTimeout(() => {
          if (progressEl) progressEl.style.display = 'none';
        }, 1500);

      } catch (err) {
        showStatus(`Erreur : ${err.message}`, true);
        if (progressEl) progressEl.style.display = 'none';
        if (progressBar) progressBar.style.width = '0%';
      }

      // Reset file input so same file can be re-selected
      fileInput.value = '';
    });

    // Remove button
    removeBtn && removeBtn.addEventListener('click', () => {
      showPreview('');
      if (urlInput) urlInput.value = '';
      if (filename) filename.textContent = 'Aucun fichier sélectionné';
      showStatus('', false);
    });
  }

  // ============================================================
  // UTILITIES — DOM helpers
  // ============================================================

  function getVal(id) {
    const el = document.getElementById(id);
    return el ? el.value : '';
  }

  function setValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value;
  }

  function isChecked(id) {
    const el = document.getElementById(id);
    return el ? el.checked : false;
  }

  function setChecked(id, checked) {
    const el = document.getElementById(id);
    if (el) el.checked = checked;
  }

  function updateBadge(id, count) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = count > 0 ? String(count) : '';
    el.style.display = count > 0 ? '' : 'none';
  }

  function updateCount(id, count) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(count);
  }

  function showFormFeedback(id, message, type) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = message;
    el.className = `form-feedback ${type}`;
    if (type === 'success') {
      setTimeout(() => { el.className = 'form-feedback'; }, 4000);
    }
  }

  function setButtonLoading(btn, loading, loadingText, restoreHTML) {
    btn.disabled = loading;
    if (loading && loadingText) {
      btn.innerHTML = `<span class="spinner" style="width:16px;height:16px;border-width:2px;"></span> ${loadingText}`;
    } else if (!loading && restoreHTML) {
      btn.innerHTML = restoreHTML;
    }
  }

  /**
   * XSS-safe HTML escape using a DOM text node.
   * @param {*} text
   * @returns {string}
   */
  function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
  }

  /**
   * Returns a French relative-time string for the given date.
   * @param {Date} date
   * @returns {string}
   */
  function getRelativeTime(date) {
    const diff = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diff < 60)     return 'À l\'instant';
    if (diff < 3600)   return `Il y a ${Math.floor(diff / 60)} min`;
    if (diff < 86400)  return `Il y a ${Math.floor(diff / 3600)} h`;
    if (diff < 604800) return `Il y a ${Math.floor(diff / 86400)} j`;
    return date.toLocaleDateString('fr-FR');
  }

  // ============================================================
  // ============================================================
  // TOOLTIP GLOBAL
  // Écoute tous les éléments avec data-tooltip.
  // Affiche après 400ms, se cache immédiatement au mouseleave.
  // ============================================================

  function initTooltip() {
    const tip = document.getElementById('bra-tooltip');
    if (!tip) return;

    let timer = null;

    function show(el, text) {
      tip.textContent = text;
      tip.classList.remove('visible');

      // Position initiale pour mesurer la taille
      tip.style.left = '-9999px';
      tip.style.top  = '-9999px';
      tip.style.display = 'block';

      const rect  = el.getBoundingClientRect();
      const tRect = tip.getBoundingClientRect();
      const gap   = 6; // px entre le bouton et le tooltip

      let left = rect.left + (rect.width / 2) - (tRect.width / 2);
      let top  = rect.bottom + gap;

      // Garde le tooltip dans la fenêtre horizontalement
      const margin = 8;
      left = Math.max(margin, Math.min(left, window.innerWidth - tRect.width - margin));

      tip.style.left = `${left}px`;
      tip.style.top  = `${top}px`;

      // Force reflow puis active la transition
      tip.getBoundingClientRect();
      tip.classList.add('visible');
    }

    function hide() {
      clearTimeout(timer);
      timer = null;
      tip.classList.remove('visible');
      // Cache l'élément après la transition (120ms)
      setTimeout(() => { tip.style.display = 'none'; }, 130);
    }

    document.addEventListener('mouseover', (e) => {
      const el = e.target.closest('[data-tooltip]');
      if (!el) return;
      clearTimeout(timer);
      timer = setTimeout(() => show(el, el.dataset.tooltip), 400);
    });

    document.addEventListener('mouseout', (e) => {
      const el = e.target.closest('[data-tooltip]');
      if (!el) return;
      // N'annule que si on quitte vraiment l'élément (pas un enfant)
      if (!el.contains(e.relatedTarget)) hide();
    });

    document.addEventListener('mousedown', hide);
    document.addEventListener('scroll', hide, true);
    document.addEventListener('keydown', hide);
  }

  // INIT
  // ============================================================

  function init() {
    initNavigation();
    initMobileSidebar();
    initModals();
    initConfigForm();
    initSyncControls();
    initMailboxNav();
    initMailboxActions();
    initBulkActions();
    initMailboxSidebarToggle();
    initMailboxSearch();
    initLoadMore();
    initFolderEditModal();
    initTooltip();
    startClock();

    // Load the default view
    loadDashboard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
