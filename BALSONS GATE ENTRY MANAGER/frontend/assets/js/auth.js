/**
 * BALSONS JTRWF Gate Entry & Site Access Portal
 * Client session adapter (SAM-2026)
 *
 * Login is verified by the server (BalsonsSecureAuth -> BalsonsAuth.gs). This adapter keeps the
 * interface the Gate pages already use. There are no stored passwords or offline fallbacks.
 */
const BalsonsAuth = {
  SESSION_STORAGE_KEY: 'balsons_gate_session',

  _secure: function() {
    return window.BalsonsSecureAuth || null;
  },

  _mapUser: function(u) {
    if (!u) return null;
    const sa = this._secure();
    return {
      userId: u.username,
      username: u.username,
      fullName: u.fullName,
      role: sa ? sa.portalRole('gate', u) : u.role,
      globalRole: u.role,
      isSuperAdmin: !!u.isSuperAdmin
    };
  },

  getSession: function() {
    const sa = this._secure();
    const s = sa ? sa.getSession() : null;
    if (!s) return null;
    return {
      sessionToken: s.token,
      user: this._mapUser(s.user),
      expiresInSeconds: Math.max(0, Number(s.expiresAt) - Math.floor(Date.now() / 1000))
    };
  },

  get currentUser() {
    const s = this.getSession();
    return s ? s.user : null;
  },

  isLoggedIn: function() {
    return Boolean(this.getSession());
  },

  getUser: function() {
    const s = this.getSession();
    return s ? s.user : null;
  },

  getToken: function() {
    const s = this.getSession();
    return s ? s.sessionToken : null;
  },

  login: async function(username, password) {
    const sa = this._secure();
    if (!sa) return { success: false, message: 'Login service failed to load. Refresh the page.' };
    try {
      const r = await sa.login(username, password);
      if (!r.success) return r;
      if (r.user && r.user.mustChangePassword) {
        const ok = window.BalsonsPortalLogin ? await window.BalsonsPortalLogin.forcePasswordChange(password) : false;
        if (!ok) {
          sa.logout();
          return { success: false, message: 'A new password is required before you can continue.' };
        }
      }
      return { success: true, user: this.getUser() };
    } catch (e) {
      return { success: false, message: 'Cannot reach the login server. Check your connection.' };
    }
  },

  logout: async function() {
    const sa = this._secure();
    if (sa) sa.logout();
    sessionStorage.removeItem(this.SESSION_STORAGE_KEY);
    window.location.reload();
  },

  validateSessionWithServer: async function() {
    const token = this.getToken();
    if (!token) return false;
    const res = await BalsonsApi.send('auth.validate_session', {}, token);
    if (!res.success || res.status === 401) {
      const sa = this._secure();
      if (sa) sa.logout();
      return false;
    }
    return true;
  }
};
