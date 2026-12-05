/**
 * BALSONS STORE MANAGER - CLIENT SESSION & ROLE ADAPTER
 * Baseline: SAM-2026 & BEDS V1.0
 *
 * Login is verified by the server (BalsonsSecureAuth -> BalsonsAuth.gs), which also enforces who
 * may issue, return or quarantine tools. The checks below only decide which buttons are shown.
 * There are no stored passwords and no default signed-in user.
 */
const BalsonsStoreAuth = {
  currentUser: null,

  _secure: function() {
    return window.BalsonsSecureAuth || null;
  },

  _guest: function() {
    return { username: 'guest', fullName: 'Not signed in', role: 'Viewer', roleLabel: 'Not signed in', dept: '' };
  },

  init: function() {
    const sa = this._secure();
    const u = sa ? sa.getUser() : null;
    if (!u) {
      this.currentUser = this._guest();
      return;
    }
    const role = sa.portalRole('store', u);
    this.currentUser = {
      username: u.username,
      fullName: u.fullName,
      role: role,
      roleLabel: u.isSuperAdmin ? 'Executive Super Admin' : u.role,
      dept: ''
    };
  },

  getUser: function() {
    this.init();
    return this.currentUser;
  },

  login: async function(username, pass) {
    const sa = this._secure();
    if (!sa) return { success: false, message: 'Login service failed to load. Refresh the page.' };
    try {
      const r = await sa.login(username, pass);
      if (!r.success) return r;
      if (r.user && r.user.mustChangePassword) {
        const ok = window.BalsonsPortalLogin ? await window.BalsonsPortalLogin.forcePasswordChange(pass) : false;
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

  /** Identity cannot be switched in the browser; sign out and sign in as the other user. */
  switchUserByRole: function() {
    alert('To work as another user, sign out and sign in with that account.');
    return this.getUser();
  },

  switchRole: function() {
    return this.switchUserByRole();
  },

  saveSession: function() { /* the session is held by BalsonsSecureAuth */ },

  canEdit: function() {
    const role = this.getUser().role;
    return role === 'Owner' || role === 'StoreManager' || role === 'PurchaseManager' || role === 'MaintenanceEngineer';
  },

  canApprovePO: function() {
    const role = this.getUser().role;
    return role === 'Owner' || role === 'PurchaseManager';
  },

  canQuarantine: function() {
    const role = this.getUser().role;
    return role === 'Owner' || role === 'StoreManager' || role === 'MaintenanceEngineer';
  }
};

window.BalsonsStoreAuth = BalsonsStoreAuth;
