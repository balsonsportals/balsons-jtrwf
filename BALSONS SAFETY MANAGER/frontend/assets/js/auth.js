/**
 * BALSONS SAFETY PORTAL - CLIENT SESSION & PERMISSION ADAPTER
 * Baseline: SAM-2026 & BEDS V1.0
 *
 * Login is verified by the server (BalsonsSecureAuth -> BalsonsAuth.gs), which also enforces the
 * permit approval rules. The permissions below only decide which buttons are shown.
 */
const BalsonsSafetyAuth = {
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
    const role = sa.portalRole('safety', s.user);
    return {
      token: s.token,
      username: s.user.username,
      fullName: s.user.fullName,
      role: role,
      areas: 'ALL',
      permissions: this.getPermissions(role)
    };
  },

  isLoggedIn: function() {
    return Boolean(this.getSession());
  },

  getUser: function() {
    const s = this.getSession();
    return s || {
      username: 'guest',
      fullName: 'Not signed in',
      role: 'Guest',
      areas: '',
      permissions: this.getPermissions('Guest')
    };
  },

  getPermissions: function(role) {
    const isSuper = role === 'Owner / Super Admin';
    const isMgr = role === 'Safety Manager';
    const isOff = role === 'Safety Officer';
    const isSup = role === 'Work Supervisor';
    const isClient = role === 'Client Reviewer';

    return {
      canView: isSuper || isMgr || isOff || isSup || isClient,
      canCreatePtw: isSuper || isMgr || isOff || isSup,
      canVerifyPtw: isSuper || isMgr || isOff,
      canApprovePtw: isSuper || isMgr,
      canClosePtw: isSuper || isMgr || isOff,
      canLogTbt: isSuper || isMgr || isOff || isSup,
      canInspect: isSuper || isMgr || isOff,
      canCloseCapa: isSuper || isMgr || isOff,
      canExport: isSuper || isMgr || isOff || isSup || isClient,
      canAdmin: isSuper
    };
  },

  logout: function() {
    const sa = this._secure();
    if (sa) sa.logout();
    localStorage.removeItem(BALSONS_SAFETY_CONFIG.STORAGE_SESSION_KEY);
    window.location.reload();
  }
};
