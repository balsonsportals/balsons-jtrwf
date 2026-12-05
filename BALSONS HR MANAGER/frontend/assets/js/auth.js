/**
 * BALSONS HR & PAYROLL MANAGER
 * Client session adapter
 *
 * Login is verified by the server (BalsonsSecureAuth -> BalsonsAuth.gs). This adapter keeps the
 * interface the HR pages already use. There are no stored passwords or master passwords.
 */
const BalsonsHrAuth = {
  _secure: function() {
    return window.BalsonsSecureAuth || null;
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
      return { success: true, user: this.getSession() };
    } catch (e) {
      return { success: false, message: 'Cannot reach the login server. Check your connection.' };
    }
  },

  getSession: function() {
    const sa = this._secure();
    const s = sa ? sa.getSession() : null;
    if (!s) return null;
    return {
      token: s.token,
      username: s.user.username,
      fullName: s.user.fullName,
      role: sa.portalRole('hr', s.user),
      isSuperAdmin: !!s.user.isSuperAdmin
    };
  },

  isLoggedIn: function() {
    return Boolean(this.getSession());
  },

  getUser: function() {
    const s = this.getSession();
    return s || { username: 'guest', fullName: 'Not signed in', role: 'Guest' };
  },

  logout: function() {
    const sa = this._secure();
    if (sa) sa.logout();
    localStorage.removeItem(BALSONS_HR_CONFIG.STORAGE_SESSION_KEY);
    window.location.reload();
  }
};
