/**
 * BRA Website - JavaScript Principal
 * Gère: Navigation, Modals, Carousel, Formulaires, API
 */

(function () {
  'use strict';

  // ==========================================
  // CONFIGURATION
  // ==========================================

  const API_BASE = window.location.origin;
  const PROJECTS_PREVIEW_LIMIT = 3;

  // ==========================================
  // STATE
  // ==========================================

  let allProjects = [];
  let currentProjectIndex = 0;
  let focusTrapElements = [];

  // ==========================================
  // NAVIGATION
  // ==========================================

  function initNavigation() {
    const navbar = document.getElementById('navbar');
    const burgerMenu = document.getElementById('burger-menu');
    const mobileMenuOverlay = document.getElementById('mobile-menu-overlay');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileMenuClose = document.getElementById('mobile-menu-close');
    const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
    const navLinks = document.querySelectorAll('.nav-link');

    // Navbar scroll effect
    window.addEventListener('scroll', () => {
      if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    });

    // Toggle mobile menu
    function openMobileMenu() {
      mobileMenuOverlay.classList.add('active');
      mobileMenu.classList.add('active');
      document.body.classList.add('no-scroll');
      burgerMenu.setAttribute('aria-expanded', 'true');

      // Focus trap
      setupFocusTrap(mobileMenu);
      mobileMenuClose.focus();
    }

    function closeMobileMenu() {
      mobileMenuOverlay.classList.remove('active');
      mobileMenu.classList.remove('active');
      document.body.classList.remove('no-scroll');
      burgerMenu.setAttribute('aria-expanded', 'false');
      burgerMenu.focus();
    }

    burgerMenu.addEventListener('click', openMobileMenu);
    mobileMenuClose.addEventListener('click', closeMobileMenu);
    mobileMenuOverlay.addEventListener('click', closeMobileMenu);

    // Close on link click + smooth scroll
    mobileNavLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        closeMobileMenu();
        smoothScrollToSection(e, link.getAttribute('href'));
      });
    });

    // Smooth scroll pour desktop aussi
    navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        smoothScrollToSection(e, link.getAttribute('href'));
      });
    });

    // ESC to close
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.classList.contains('active')) {
        closeMobileMenu();
      }
    });
  }

  function smoothScrollToSection(e, href) {
    if (!href.startsWith('#')) return;

    e.preventDefault();
    const target = document.querySelector(href);

    if (target) {
      const navbarHeight = document.getElementById('navbar').offsetHeight;
      const targetPosition = target.offsetTop - navbarHeight;

      window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
      });
    }
  }

  // ==========================================
  // PROJECTS
  // ==========================================

  async function loadProjectsPreview() {
    const container = document.getElementById('projects-preview');

    try {
      const response = await fetch(`${API_BASE}/api/projects?limit=${PROJECTS_PREVIEW_LIMIT}`);

      if (!response.ok) {
        throw new Error('Erreur de chargement');
      }

      const data = await response.json();
      const projects = data.data || [];

      if (projects.length === 0) {
        container.innerHTML = '<p style="text-align:center;color:var(--color-mid-gray);">Aucune réalisation disponible pour le moment.</p>';
        return;
      }

      container.innerHTML = projects.map(project => createProjectCard(project)).join('');

      // Ajoute les event listeners
      container.querySelectorAll('.project-card').forEach((card, index) => {
        card.addEventListener('click', () => {
          loadAllProjectsAndOpenDetail(projects[index].id);
        });
      });

    } catch (error) {
      console.error('Erreur chargement projets preview:', error);
      container.innerHTML = '<p style="text-align:center;color:var(--color-error);">Erreur de chargement</p>';
    }
  }

  // SVG placeholder BRA (fond dégradé bleu + bâtiment)
  const CARD_PLACEHOLDER_SVG = `
    <div class="project-card-placeholder" aria-hidden="true">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150" width="100%" height="100%">
        <defs>
          <linearGradient id="ph-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0e176a"/>
            <stop offset="100%" stop-color="#1c2b8c"/>
          </linearGradient>
          <linearGradient id="ph-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#d4c062"/>
            <stop offset="100%" stop-color="#b49f40"/>
          </linearGradient>
        </defs>
        <rect width="200" height="150" fill="url(#ph-grad)"/>
        <!-- Building silhouette -->
        <rect x="70" y="60" width="60" height="60" fill="rgba(255,255,255,0.08)" rx="2"/>
        <rect x="74" y="64" width="10" height="12" fill="rgba(255,255,255,0.12)" rx="1"/>
        <rect x="88" y="64" width="10" height="12" fill="rgba(255,255,255,0.12)" rx="1"/>
        <rect x="102" y="64" width="10" height="12" fill="rgba(255,255,255,0.12)" rx="1"/>
        <rect x="116" y="64" width="10" height="12" fill="rgba(255,255,255,0.12)" rx="1"/>
        <rect x="74" y="82" width="10" height="12" fill="rgba(255,255,255,0.12)" rx="1"/>
        <rect x="88" y="82" width="10" height="12" fill="rgba(255,255,255,0.12)" rx="1"/>
        <rect x="102" y="82" width="10" height="12" fill="rgba(255,255,255,0.12)" rx="1"/>
        <rect x="116" y="82" width="10" height="12" fill="rgba(255,255,255,0.12)" rx="1"/>
        <rect x="90" y="98" width="20" height="22" fill="rgba(180,159,64,0.3)" rx="1"/>
        <!-- Roof triangle -->
        <polygon points="65,60 100,30 135,60" fill="rgba(255,255,255,0.06)"/>
        <!-- BRA text -->
        <text x="100" y="145" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="url(#ph-gold)" letter-spacing="3">BRA</text>
      </svg>
    </div>
  `;

  function createProjectCard(project) {
    const hasMedia = project.media && project.media.length > 0;
    const media = hasMedia ? project.media[0] : null;
    const hasMultiple = project.media && project.media.length > 1;

    const platformLabel = {
      instagram: 'Instagram',
      facebook: 'Facebook',
      linkedin: 'LinkedIn',
      manual: 'Manuel'
    };

    const mediaHTML = hasMedia
      ? `<img src="${escapeHtml(media.url)}" alt="${escapeHtml(project.title)}" class="project-image" loading="lazy" onerror="this.parentElement.innerHTML='${CARD_PLACEHOLDER_SVG.replace(/`/g, '').replace(/\n\s*/g, ' ').replace(/"/g, '&quot;')}';">`
      : CARD_PLACEHOLDER_SVG;

    const label = platformLabel[project.platform] || project.platform;

    return `
      <article class="project-card" data-project-id="${project.id}" tabindex="0" role="button" aria-label="Voir le projet : ${escapeHtml(project.title)}">
        <div class="project-card-media">
          ${mediaHTML}
          <div class="project-card-overlay">
            <span class="project-card-cta">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              Voir le projet
            </span>
          </div>
          ${hasMultiple ? `<span class="project-card-count">${project.media.length} photos</span>` : ''}
        </div>
        <div class="project-card-body">
          <div class="project-card-tags">
            <span class="project-tag project-tag--platform">${label}</span>
            ${project.location ? `<span class="project-tag project-tag--location">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              ${escapeHtml(project.location)}
            </span>` : ''}
          </div>
          <h3 class="project-card-title">${escapeHtml(project.title)}</h3>
          ${(project.summary || project.text_original) ? `<p class="project-card-summary">${escapeHtml(project.summary || project.text_original)}</p>` : ''}
        </div>
      </article>
    `;
  }

  // ==========================================
  // MODAL PROJECTS LIST
  // ==========================================

  function initProjectsListModal() {
    const btnViewAll = document.getElementById('view-all-projects');
    const overlay = document.getElementById('modal-projects-overlay');
    const closeBtn = document.getElementById('modal-projects-close');

    btnViewAll.addEventListener('click', openProjectsListModal);
    overlay.addEventListener('click', closeProjectsListModal);
    closeBtn.addEventListener('click', closeProjectsListModal);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const listModal = document.getElementById('modal-projects-list');
        const detailModal = document.getElementById('modal-project-detail');
        // Fermer detail en priorité, sinon liste
        if (detailModal && detailModal.classList.contains('active')) {
          closeProjectDetailModal();
        } else if (listModal && listModal.classList.contains('active')) {
          closeProjectsListModal();
        }
      }
    });
  }

  async function openProjectsListModal() {
    const modal = document.getElementById('modal-projects-list');
    const dialog = modal.querySelector('.modal-dialog');
    const loading = document.getElementById('projects-loading');
    const grid = document.getElementById('projects-grid');
    const error = document.getElementById('projects-error');

    // Reset état
    loading.style.display = 'block';
    grid.style.display = 'none';
    error.style.display = 'none';

    modal.classList.add('active');
    document.body.classList.add('no-scroll');

    // Déclenche l'animation d'ouverture après un tick
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (dialog) dialog.classList.add('is-open');
      });
    });

    try {
      const response = await fetch(`${API_BASE}/api/projects?limit=100`);
      if (!response.ok) throw new Error('Erreur de chargement');

      const data = await response.json();
      allProjects = data.data || [];

      if (allProjects.length === 0) {
        grid.innerHTML = '<p class="projects-empty">Aucune réalisation disponible.</p>';
        grid.style.display = 'block';
      } else {
        grid.innerHTML = allProjects.map(p => createProjectCard(p)).join('');

        grid.querySelectorAll('.project-card').forEach((card, i) => {
          card.style.animationDelay = `${i * 55}ms`;
          card.addEventListener('click', () => openProjectDetailModal(card.dataset.projectId));
          card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openProjectDetailModal(card.dataset.projectId);
            }
          });
        });

        grid.style.display = 'grid';
      }

      loading.style.display = 'none';
      setupFocusTrap(modal);

    } catch (err) {
      console.error('Erreur chargement projets:', err);
      loading.style.display = 'none';
      error.style.display = 'block';
    }
  }

  function closeProjectsListModal() {
    const modal = document.getElementById('modal-projects-list');
    const dialog = modal.querySelector('.modal-dialog');
    if (!modal.classList.contains('active')) return;

    if (dialog) dialog.classList.remove('is-open');
    setTimeout(() => {
      modal.classList.remove('active');
      document.body.classList.remove('no-scroll');
    }, 320);
  }

  // ==========================================
  // MODAL PROJECT DETAIL
  // ==========================================

  function openProjectDetailModal(projectId) {
    const project = allProjects.find(p => p.id === projectId);
    if (!project) return;

    const modal = document.getElementById('modal-project-detail');
    const dialog = modal.querySelector('.modal-dialog');
    const body = document.getElementById('modal-detail-body');
    const closeBtn = document.getElementById('modal-detail-close');
    const backBtn = document.getElementById('modal-detail-back');
    const overlay = document.getElementById('modal-detail-overlay');

    body.innerHTML = createProjectDetail(project);
    modal.classList.add('active');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (dialog) dialog.classList.add('is-open');
      });
    });

    if (project.media && project.media.length > 1) {
      initCarousel(project.media);
    }

    // Bouton "Nous contacter" — ferme tout et scroll vers #contact
    const contactBtn = document.getElementById('detail-contact-btn');
    if (contactBtn) {
      contactBtn.addEventListener('click', () => {
        closeProjectDetailModal();
        closeProjectsListModal();
        setTimeout(() => {
          const contact = document.getElementById('contact');
          if (contact) contact.scrollIntoView({ behavior: 'smooth' });
        }, 350);
      });
    }

    closeBtn.onclick = closeProjectDetailModal;
    backBtn.onclick = closeProjectDetailModal;
    overlay.onclick = closeProjectDetailModal;

    setupFocusTrap(modal);
    closeBtn.focus();
  }

  function closeProjectDetailModal() {
    const modal = document.getElementById('modal-project-detail');
    const dialog = modal.querySelector('.modal-dialog');
    if (!modal.classList.contains('active')) return;

    if (dialog) dialog.classList.remove('is-open');
    setTimeout(() => {
      modal.classList.remove('active');
    }, 300);
  }

  function createProjectDetail(project) {
    const media = project.media && project.media.length > 0 ? project.media : [];

    const platformLabel = {
      instagram: 'Instagram',
      facebook: 'Facebook',
      linkedin: 'LinkedIn',
      manual: 'Ajout manuel'
    };

    const date = new Date(project.created_at).toLocaleDateString('fr-FR', {
      year: 'numeric', month: 'long', day: 'numeric'
    });

    let mediaHTML;
    if (media.length > 0) {
      mediaHTML = `
        <div class="detail-carousel" id="project-carousel">
          <img src="${escapeHtml(media[0].url)}" alt="${escapeHtml(project.title)}" class="carousel-image" id="carousel-image">
          ${media.length > 1 ? `
            <button class="detail-carousel-btn detail-carousel-btn--prev" id="carousel-prev" aria-label="Image précédente">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <button class="detail-carousel-btn detail-carousel-btn--next" id="carousel-next" aria-label="Image suivante">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>
            </button>
            <div class="detail-carousel-counter" id="carousel-counter">1 / ${media.length}</div>
            <div class="detail-carousel-dots" id="carousel-dots"></div>
          ` : ''}
        </div>`;
    } else {
      mediaHTML = `
        <div class="detail-no-media">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150" width="100%" height="100%">
            <defs>
              <linearGradient id="dm-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#0e176a"/>
                <stop offset="100%" stop-color="#1c2b8c"/>
              </linearGradient>
              <linearGradient id="dm-gold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#d4c062"/>
                <stop offset="100%" stop-color="#b49f40"/>
              </linearGradient>
            </defs>
            <rect width="200" height="150" fill="url(#dm-grad)"/>
            <rect x="70" y="55" width="60" height="65" fill="rgba(255,255,255,0.07)" rx="2"/>
            <rect x="74" y="59" width="10" height="12" fill="rgba(255,255,255,0.1)" rx="1"/>
            <rect x="88" y="59" width="10" height="12" fill="rgba(255,255,255,0.1)" rx="1"/>
            <rect x="102" y="59" width="10" height="12" fill="rgba(255,255,255,0.1)" rx="1"/>
            <rect x="116" y="59" width="10" height="12" fill="rgba(255,255,255,0.1)" rx="1"/>
            <rect x="74" y="77" width="10" height="12" fill="rgba(255,255,255,0.1)" rx="1"/>
            <rect x="88" y="77" width="10" height="12" fill="rgba(255,255,255,0.1)" rx="1"/>
            <rect x="102" y="77" width="10" height="12" fill="rgba(255,255,255,0.1)" rx="1"/>
            <rect x="116" y="77" width="10" height="12" fill="rgba(255,255,255,0.1)" rx="1"/>
            <rect x="90" y="93" width="20" height="27" fill="rgba(180,159,64,0.25)" rx="1"/>
            <polygon points="65,55 100,25 135,55" fill="rgba(255,255,255,0.05)"/>
            <text x="100" y="142" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="url(#dm-gold)" letter-spacing="3">BRA</text>
          </svg>
        </div>`;
    }

    const locationTag = project.location
      ? `<span class="project-tag project-tag--location">
           <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
           ${escapeHtml(project.location)}
         </span>`
      : '';

    return `
      <div class="detail-content">
        <div class="detail-media-wrap">
          ${mediaHTML}
        </div>
        <div class="detail-info">
          <div class="project-detail-tags">
            <span class="project-tag project-tag--platform">${platformLabel[project.platform] || project.platform}</span>
            ${locationTag}
          </div>
          <h2 class="project-detail-title" id="modal-detail-title">${escapeHtml(project.title)}</h2>
          <p class="detail-date">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            ${date}
          </p>
          <div class="project-detail-text">
            ${escapeHtml(project.summary || project.text_original || 'Aucune description disponible.')}
          </div>
          <div class="detail-actions">
            ${project.url ? `
              <a href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">
                <svg class="btn-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                Voir le post
              </a>
            ` : ''}
            <button class="btn btn-secondary" id="detail-contact-btn">
              <svg class="btn-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.5 19.79 19.79 0 0 1 1.61 4.9 2 2 0 0 1 3.6 2.69h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 10a16 16 0 0 0 6 6l.94-.94a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              Nous contacter
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // ==========================================
  // CAROUSEL
  // ==========================================

  function initCarousel(media) {
    if (!media || media.length <= 1) return;

    let currentIndex = 0;
    const image = document.getElementById('carousel-image');
    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');
    const dotsContainer = document.getElementById('carousel-dots');
    const counter = document.getElementById('carousel-counter');

    if (!image || !prevBtn || !nextBtn || !dotsContainer) return;

    // Créer les dots
    media.forEach((_, index) => {
      const dot = document.createElement('button');
      dot.className = 'detail-carousel-dot';
      dot.setAttribute('aria-label', `Image ${index + 1}`);
      if (index === 0) dot.classList.add('active');
      dot.addEventListener('click', () => goToSlide(index));
      dotsContainer.appendChild(dot);
    });

    const dots = dotsContainer.querySelectorAll('.detail-carousel-dot');

    function goToSlide(index) {
      image.style.opacity = '0';
      setTimeout(() => {
        currentIndex = index;
        image.src = media[currentIndex].url;
        image.style.opacity = '1';
      }, 180);

      dots.forEach((dot, i) => dot.classList.toggle('active', i === currentIndex));
      if (counter) counter.textContent = `${currentIndex + 1} / ${media.length}`;

      prevBtn.disabled = currentIndex === 0;
      nextBtn.disabled = currentIndex === media.length - 1;
    }

    prevBtn.addEventListener('click', () => {
      if (currentIndex > 0) goToSlide(currentIndex - 1);
    });

    nextBtn.addEventListener('click', () => {
      if (currentIndex < media.length - 1) goToSlide(currentIndex + 1);
    });

    // Keyboard navigation
    const keyHandler = (e) => {
      if (!document.getElementById('modal-project-detail').classList.contains('active')) return;
      if (e.key === 'ArrowLeft' && currentIndex > 0) goToSlide(currentIndex - 1);
      else if (e.key === 'ArrowRight' && currentIndex < media.length - 1) goToSlide(currentIndex + 1);
    };
    document.addEventListener('keydown', keyHandler);

    goToSlide(0);
  }

  // ==========================================
  // CONTACT FORM
  // ==========================================

  function initContactForm() {
    const form = document.getElementById('contact-form');
    const btnText = document.getElementById('form-btn-text');
    const spinner = document.getElementById('form-spinner');
    const message = document.getElementById('form-message');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Désactive le bouton
      form.querySelector('button[type="submit"]').disabled = true;
      btnText.style.display = 'none';
      spinner.style.display = 'inline-block';
      message.style.display = 'none';

      // Récupère les données
      const formData = {
        name: document.getElementById('name').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        message: document.getElementById('message').value.trim()
      };

      try {
        const response = await fetch(`${API_BASE}/api/contact`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formData)
        });

        const result = await response.json();

        if (response.ok && result.success) {
          // Succès
          message.textContent = 'Message envoyé avec succès ! Nous vous répondrons dans les plus brefs délais.';
          message.className = 'form-message success';
          message.style.display = 'block';

          // Reset form
          form.reset();

        } else {
          throw new Error(result.error || 'Erreur lors de l\'envoi');
        }

      } catch (error) {
        console.error('Erreur envoi formulaire:', error);
        message.textContent = 'Une erreur est survenue. Veuillez réessayer ou nous contacter directement par téléphone.';
        message.className = 'form-message error';
        message.style.display = 'block';

      } finally {
        // Réactive le bouton
        form.querySelector('button[type="submit"]').disabled = false;
        btnText.style.display = 'inline';
        spinner.style.display = 'none';
      }
    });
  }

  // ==========================================
  // FOCUS TRAP (accessibilité)
  // ==========================================

  function setupFocusTrap(container) {
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    focusTrapElements = Array.from(focusableElements);

    if (focusTrapElements.length === 0) return;

    const firstElement = focusTrapElements[0];
    const lastElement = focusTrapElements[focusTrapElements.length - 1];

    function trapFocus(e) {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    }

    container.addEventListener('keydown', trapFocus);
  }

  // ==========================================
  // UTILITIES
  // ==========================================

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  async function loadAllProjectsAndOpenDetail(projectId) {
    if (allProjects.length === 0) {
      try {
        const response = await fetch(`${API_BASE}/api/projects?limit=100`);
        if (response.ok) {
          const data = await response.json();
          allProjects = data.data || [];
        }
      } catch (err) {
        console.error('Erreur chargement projets:', err);
      }
    }
    // Ouvre directement le détail (sans ouvrir la liste en fond)
    document.body.classList.add('no-scroll');
    openProjectDetailModal(projectId);
  }

  // ==========================================
  // ANIMATIONS AU SCROLL
  // ==========================================

  function initScrollAnimations() {
    const observerOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -80px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          // Une fois animé, on arrête d'observer pour éviter de ré-animer
          observer.unobserve(entry.target);
        }
      });
    }, observerOptions);

    // Éléments avec fade-in ou reveal
    document.querySelectorAll('.service-card, .process-step, .contact-info-item, .reveal').forEach(el => {
      // Si l'élément n'a pas déjà une classe d'animation (comme reveal), on ajoute fade-in par défaut
      if (!el.classList.contains('reveal') && !el.classList.contains('fade-in')) {
        el.classList.add('fade-in');
      }
      observer.observe(el);
    });

    // Éléments avec scale-in
    document.querySelectorAll('.stat-card').forEach(el => {
      el.classList.add('scale-in');
      observer.observe(el);
    });

    // Section headers
    document.querySelectorAll('.section-header').forEach(el => {
      observer.observe(el);
    });

    // About content avec slide-in
    const aboutText = document.querySelector('.about-text');
    const aboutImage = document.querySelector('.about-image');
    if (aboutText) {
      aboutText.classList.add('slide-in-left');
      observer.observe(aboutText);
    }
    if (aboutImage) {
      aboutImage.classList.add('slide-in-right');
      observer.observe(aboutImage);
    }

    // Zone content
    const zoneMap = document.querySelector('.zone-map');
    const zoneInfo = document.querySelector('.zone-info');
    if (zoneMap) {
      zoneMap.classList.add('slide-in-left');
      observer.observe(zoneMap);
    }
    if (zoneInfo) {
      zoneInfo.classList.add('slide-in-right');
      observer.observe(zoneInfo);
    }
  }

  // Parallax subtil pour le hero
  function initParallax() {
    const hero = document.querySelector('.hero');
    const heroBackground = document.querySelector('.hero-background');

    if (!hero || !heroBackground) return;

    window.addEventListener('scroll', () => {
      const scrolled = window.pageYOffset;
      const heroHeight = hero.offsetHeight;

      // Seulement si on est dans la section hero
      if (scrolled < heroHeight) {
        const parallaxSpeed = 0.5;
        heroBackground.style.transform = `translateY(${scrolled * parallaxSpeed}px)`;
      }
    });
  }

  // Smooth reveal pour les projets
  function animateProjectsOnLoad() {
    setTimeout(() => {
      const projectCards = document.querySelectorAll('#projects-preview .project-card');
      projectCards.forEach((card, index) => {
        setTimeout(() => {
          card.classList.add('fade-in', 'visible');
        }, index * 150); // Cascade avec 150ms de délai
      });
    }, 500);
  }

  // ==========================================
  // LAZY LOAD IMAGES (natif)
  // ==========================================

  function initLazyLoading() {
    if ('loading' in HTMLImageElement.prototype) {
      // Le navigateur supporte loading="lazy" natif
      return;
    }

    // Fallback pour anciens navigateurs
    const images = document.querySelectorAll('img[loading="lazy"]');
    const imageObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src || img.src;
          imageObserver.unobserve(img);
        }
      });
    });

    images.forEach(img => imageObserver.observe(img));
  }

  // ==========================================
  // LAZY LOAD IMAGES (natif)
  // ==========================================

  function initLazyLoading() {
    if ('loading' in HTMLImageElement.prototype) {
      return;
    }

    const images = document.querySelectorAll('img[loading="lazy"]');
    const imageObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src || img.src;
          imageObserver.unobserve(img);
        }
      });
    });

    images.forEach(img => imageObserver.observe(img));
  }

  // ==========================================
  // HERO PREMIUM ANIMATIONS
  // ==========================================

  function initHeroPremium() {
    initHeroParticles();
    initHeroStats();
    initHeroScrollIndicator();
    initActiveNavHighlight();
    initSectionTitleAnimations();
    initProcessTimeline();
    initBtnEffects();
    initContactFormValidation();
  }

  /** Génère des particules flottantes dans le hero */
  function initHeroParticles() {
    const hero = document.querySelector('.hero');
    if (!hero) return;

    let particleWrapper = hero.querySelector('.hero-particles');
    if (!particleWrapper) {
      particleWrapper = document.createElement('div');
      particleWrapper.className = 'hero-particles';
      const heroBg = hero.querySelector('.hero-background');
      if (heroBg) heroBg.after(particleWrapper);
      else hero.prepend(particleWrapper);
    }

    const count = 18;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'hero-particle';
      const size = Math.random() * 6 + 2;
      const delay = Math.random() * 12;
      const duration = Math.random() * 10 + 10;
      const left = Math.random() * 100;
      p.style.cssText = `
        width:${size}px; height:${size}px;
        left:${left}%;
        bottom:-20px;
        animation-duration:${duration}s;
        animation-delay:${delay}s;
        opacity:${Math.random() * 0.5 + 0.1};
      `;
      particleWrapper.appendChild(p);
    }
  }

  /** Anime les compteurs dans le hero au chargement */
  function initHeroStats() {
    const statsEl = document.querySelector('.hero-stats');
    if (!statsEl) return;

    const statValues = statsEl.querySelectorAll('.hero-stat-value[data-target]');
    if (!statValues.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        statValues.forEach(el => {
          const target = parseInt(el.dataset.target, 10);
          const suffix = el.dataset.suffix || '';
          const duration = 1800;
          const startTime = performance.now();

          function tick(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = Math.round(eased * target) + suffix;
            if (progress < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        });

        observer.disconnect();
      });
    }, { threshold: 0.5 });

    observer.observe(statsEl);
  }

  /** Scroll indicator hero */
  function initHeroScrollIndicator() {
    const indicator = document.querySelector('.hero-scroll-indicator');
    if (!indicator) return;
    indicator.addEventListener('click', () => {
      const services = document.getElementById('services');
      if (services) services.scrollIntoView({ behavior: 'smooth' });
    });
  }

  /** Met en surbrillance le lien de navigation correspondant à la section visible */
  function initActiveNavHighlight() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.navbar-menu .nav-link');
    if (!sections.length || !navLinks.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach(link => {
          const href = link.getAttribute('href');
          link.classList.toggle('nav-active', href === `#${id}`);
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });

    sections.forEach(s => observer.observe(s));
  }

  /** Anime les underlines des titres de section */
  function initSectionTitleAnimations() {
    const titles = document.querySelectorAll('.section-title');
    if (!titles.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('title-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    titles.forEach(t => observer.observe(t));
  }

  /** Anime la timeline process étape par étape au scroll */
  function initProcessTimeline() {
    const steps = document.querySelectorAll('.process-step');
    const stepsContainer = document.querySelector('.process-steps');
    if (!steps.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('step-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });

    steps.forEach(s => observer.observe(s));

    if (stepsContainer) {
      const containerObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('steps-visible');
            containerObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.3 });
      containerObserver.observe(stepsContainer);
    }
  }

  /** Ripple effect + magnetic buttons */
  function initBtnEffects() {
    // Ripple
    document.querySelectorAll('.btn').forEach(btn => {
      btn.addEventListener('click', function(e) {
        const rect = this.getBoundingClientRect();
        const ripple = document.createElement('span');
        const size = Math.max(rect.width, rect.height);
        ripple.className = 'ripple';
        ripple.style.cssText = `
          width:${size}px; height:${size}px;
          left:${e.clientX - rect.left - size / 2}px;
          top:${e.clientY - rect.top - size / 2}px;
        `;
        this.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
      });
    });

    // Magnetic buttons (hero CTA only)
    document.querySelectorAll('.btn-primary, .btn-secondary').forEach(btn => {
      btn.addEventListener('mousemove', function(e) {
        const rect = this.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        this.style.transform = `translate(${x * 0.12}px, ${y * 0.12}px) translateY(-2px)`;
      });
      btn.addEventListener('mouseleave', function() {
        this.style.transform = '';
      });
    });
  }

  /** Validation en temps réel du formulaire de contact */
  function initContactFormValidation() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const nameInput  = form.querySelector('#name');
    const emailInput = form.querySelector('#email');
    const msgInput   = form.querySelector('#message');

    if (nameInput)  nameInput.addEventListener('blur',  () => validateField(nameInput,  v => v.length >= 2));
    if (emailInput) emailInput.addEventListener('blur', () => validateField(emailInput, v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)));
    if (msgInput)   msgInput.addEventListener('blur',   () => validateField(msgInput,   v => v.length >= 10));
  }

  function validateField(input, validator) {
    const isValid = validator(input.value.trim());
    input.classList.toggle('valid',   isValid);
    input.classList.toggle('invalid', !isValid && input.value.trim().length > 0);
  }

  // ==========================================
  // INITIALISATION
  // ==========================================

  function init() {
    initNavigation();
    initProjectsListModal();
    initContactForm();
    loadProjectsPreview();
    initScrollAnimations();
    initParallax();
    animateProjectsOnLoad();
    initLazyLoading();
    initHeroPremium();
  }

  // Démarre quand le DOM est prêt
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
