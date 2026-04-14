/**
 * Auth Guard — Protects the admin panel
 * Validates JWT tokens before rendering content.
 * Redirects to /admin/login.html when unauthenticated.
 */

(function() {
  'use strict';

  let refreshTokenTimeout = null;

  /**
   * Verifies the current user is authenticated.
   * @returns {Promise<boolean>}
   */
  async function checkAuth() {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');

    if (!accessToken) {
      redirectToLogin();
      return false;
    }

    try {
      const response = await fetch('/api/admin/projects', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (response.ok) {
        scheduleTokenRefresh();
        return true;
      }

      if (response.status === 401) {
        const data = await response.json();

        if (data.expired && refreshToken) {
          const refreshed = await refreshAccessToken(refreshToken);
          if (refreshed) return true;
        }

        logout();
        return false;
      }

      logout();
      return false;

    } catch (error) {
      console.error('Auth check error:', error);
      logout();
      return false;
    }
  }

  /**
   * Refreshes the access token using the stored refresh token.
   * @param {string} refreshToken
   * @returns {Promise<boolean>}
   */
  async function refreshAccessToken(refreshToken) {
    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('accessToken', data.accessToken);
        scheduleTokenRefresh();
        return true;
      }

      return false;

    } catch (error) {
      console.error('Token refresh error:', error);
      return false;
    }
  }

  /**
   * Schedules automatic token refresh 2 minutes before expiry (30-min tokens).
   */
  function scheduleTokenRefresh() {
    if (refreshTokenTimeout) clearTimeout(refreshTokenTimeout);

    const REFRESH_MS = 28 * 60 * 1000; // 28 minutes

    refreshTokenTimeout = setTimeout(async () => {
      const token = localStorage.getItem('refreshToken');
      if (token) {
        const ok = await refreshAccessToken(token);
        if (!ok) logout();
      }
    }, REFRESH_MS);
  }

  /**
   * Authenticated fetch wrapper. Returns parsed JSON data.
   * On 401 with expired token, attempts a refresh and retries once.
   * @param {string} url
   * @param {RequestInit} [options={}]
   * @returns {Promise<any>} Parsed JSON response body
   */
  async function fetchAPI(url, options = {}) {
    const accessToken = localStorage.getItem('accessToken');

    if (!accessToken) {
      redirectToLogin();
      throw new Error('Unauthenticated');
    }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
      ...options.headers
    };

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401) {
      let errData = {};
      try { errData = await response.json(); } catch (_) { /* ignore */ }

      if (errData.expired) {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          const refreshed = await refreshAccessToken(refreshToken);
          if (refreshed) {
            // Retry with the new token
            return fetchAPI(url, options);
          }
        }
      }

      logout();
      throw new Error('Session expirée');
    }

    if (!response.ok) {
      let errData = {};
      try { errData = await response.json(); } catch (_) { /* ignore */ }
      const err = new Error(errData.error || `HTTP ${response.status}`);
      err.data = errData; // attach full body for callers that need detail/hint
      throw err;
    }

    // Parse and return JSON body
    try {
      return await response.json();
    } catch (_) {
      return {};
    }
  }

  /**
   * Logs out the current user: revokes server session, clears storage, redirects.
   */
  async function logout() {
    const accessToken = localStorage.getItem('accessToken');

    if (accessToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${accessToken}` }
        });
      } catch (_) { /* fire-and-forget */ }
    }

    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('username');

    if (refreshTokenTimeout) clearTimeout(refreshTokenTimeout);

    redirectToLogin();
  }

  /**
   * Redirects to the login page (avoids redirect loops).
   */
  function redirectToLogin() {
    if (window.location.pathname !== '/admin/login.html') {
      window.location.href = '/admin/login.html';
    }
  }

  /**
   * Updates the displayed username in the sidebar.
   */
  function updateUserDisplay() {
    const username = localStorage.getItem('username');
    const el = document.getElementById('user-name');
    if (el && username) el.textContent = username;
  }

  /**
   * Wires up the logout button that is already in the HTML.
   */
  function initLogoutButton() {
    const btn = document.getElementById('btn-logout');
    if (!btn) return;

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (confirm('Êtes-vous sûr de vouloir vous déconnecter ?')) {
        logout();
      }
    });
  }

  /**
   * Initialises auth protection. Hides body until auth verified.
   */
  async function init() {
    if (window.location.pathname === '/admin/login.html') return;

    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.25s ease';

    const isAuthenticated = await checkAuth();

    if (isAuthenticated) {
      document.body.style.opacity = '1';
      updateUserDisplay();
      initLogoutButton();
    }
    // Otherwise redirectToLogin() was already called
  }

  // Public API
  window.AuthGuard = { checkAuth, fetchAPI, logout, init };

  // Auto-initialise
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
