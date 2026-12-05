/**
 * BALSONS ENTERPRISE UNIFIED BRANDED LOGIN CONTROLLER (BEDS V1.1)
 * Governing Reference: ANTIGRAVITY ALL PORTALS UPDATE REFERENCE V1.1
 * Company: BALSONS HEAVY LIFT & SHIFT
 * Slogan: "Difficult We Do Easily, Impossible Takes Little Time...!"
 * Enhanced: Smart Role Selection Dropdown with Bidirectional Auto-Fill & Tier Badges
 */

(function() {
  'use strict';

  const PORTAL_CONFIGS = {
    'safety': {
      code: 'safety',
      title: 'Safety Portal',
      sub: 'HSE | Permits | Inspections | Compliance',
      image: 'assets/images/login-safety.jpg',
      pills: ['PTW', 'Risk', 'Incident', 'Compliance'],
      allowedRoles: ['Super Administrator', 'Management / Director', 'Portal Administrator', 'HOD / Department Head', 'Manager / Supervisor']
    },
    'hr': {
      code: 'hr',
      title: 'HR & Payroll Portal',
      sub: 'Employee | Attendance | Payroll | Benefits',
      image: 'assets/images/login-hr.jpg',
      pills: ['Employee', 'Attendance', 'Payroll', 'Benefits'],
      allowedRoles: ['Super Administrator', 'Portal Administrator']
    },
    'gate': {
      code: 'gate',
      title: 'Gate Entry Portal',
      sub: 'Visitor | Vehicle | Material | Contractor',
      image: 'assets/images/login-gate.jpg',
      pills: ['Visitor', 'Vehicle', 'Material', 'Contractor'],
      allowedRoles: ['Super Administrator', 'Management / Director', 'Portal Administrator', 'HOD / Department Head', 'Manager / Supervisor', 'Employee / General User']
    },
    'store': {
      code: 'store',
      title: 'Store Manager Portal',
      sub: 'Inventory | Issue | Receipt | Stock Control',
      image: 'assets/images/login-store.jpg',
      pills: ['Inventory', 'Issue', 'Receipt', 'Stock'],
      allowedRoles: ['Super Administrator', 'Management / Director', 'Portal Administrator', 'HOD / Department Head', 'Manager / Supervisor']
    },
    'operations': {
      code: 'operations',
      title: 'Operations & Heavy Lift Portal',
      sub: 'Erection | Heavy Haulage | SPMT | Crane Logistics',
      image: 'assets/images/login-operations.jpg',
      pills: ['Erection', 'Heavy Lift', 'SPMT', 'Logistics'],
      allowedRoles: ['Super Administrator', 'Management / Director', 'Portal Administrator', 'HOD / Department Head', 'Manager / Supervisor']
    },
    'purchase': {
      code: 'purchase',
      title: 'Purchase & Procurement Manager',
      sub: 'Vendor | RFQ | Purchase Orders | GRN | Commercial',
      image: 'assets/images/login-purchase.jpg',
      pills: ['Vendor', 'RFQ', 'Orders', 'Commercial'],
      allowedRoles: ['Super Administrator', 'Management / Director', 'Portal Administrator', 'HOD / Department Head', 'Manager / Supervisor']
    },
    'reports': {
      code: 'reports',
      title: 'Central Sync Hub & Reporting Portal',
      sub: 'Enterprise Sync | Cross-Portal Analytics | Audit | JTRWF',
      image: 'assets/images/login-reports.jpg',
      pills: ['Central Sync', 'Analytics', 'Cross-Portal', 'Audit'],
      allowedRoles: ['Super Administrator', 'Management / Director', 'Portal Administrator']
    },
    'document-hub': {
      code: 'document-hub',
      title: 'Central Document Hub & Cloud Vault',
      sub: 'Google Drive Master Storage | 87 Provisioned Vaults',
      image: 'assets/images/login-document-hub.jpg',
      pills: ['Google Drive', 'Audit Vaults', '87 Folders', 'Root Storage'],
      allowedRoles: ['Super Administrator', 'Management / Director', 'Portal Administrator', 'HOD / Department Head', 'Manager / Supervisor']
    },
    'launcher': {
      code: 'launcher',
      title: 'Enterprise Workspace',
      sub: 'Central Multi-Portal Governance Hub',
      image: 'assets/images/login-safety.jpg',
      pills: ['Safety', 'HR', 'Gate', 'Store'],
      allowedRoles: ['Super Administrator', 'Management / Director', 'Portal Administrator', 'HOD / Department Head', 'Manager / Supervisor', 'Employee / General User']
    }
  };

  const BalsonsPortalLogin = {
    currentPortal: 'launcher',

    init: function() {
      this.detectPortal();
      this.injectLoginScreen();
      this.checkSessionState();
      console.log(`🔒 BALSONS Unified Branded Login Initialized for [${this.currentPortal.toUpperCase()}]`);
    },

    detectPortal: function() {
      const path = window.location.pathname.toLowerCase();
      if (path.includes('safety')) this.currentPortal = 'safety';
      else if (path.includes('hr')) this.currentPortal = 'hr';
      else if (path.includes('gate')) this.currentPortal = 'gate';
      else if (path.includes('store')) this.currentPortal = 'store';
      else if (path.includes('operations')) this.currentPortal = 'operations';
      else if (path.includes('purchase')) this.currentPortal = 'purchase';
      else if (path.includes('repot') || path.includes('report') || path.includes('sync')) this.currentPortal = 'reports';
      else this.currentPortal = 'launcher';
    },

    // getPortalAdminInfo / buildRoleSelectHtml / handleRoleChange removed (audit SEC-02/SEC-07): no account names on the sign-in page.



    injectLoginScreen: function() {
      if (document.getElementById('beds-portal-login-wrapper')) return;

      const cfg = PORTAL_CONFIGS[this.currentPortal] || PORTAL_CONFIGS['launcher'];
      const wrapper = document.createElement('div');
      wrapper.id = 'beds-portal-login-wrapper';
      wrapper.className = 'beds-login-wrapper';

      const pillsHtml = cfg.pills.map(p => `
        <span class="beds-login-badge-pill">
          <span>●</span> ${p}
        </span>
      `).join('');

      // Saved username if remember me was active
      const savedUser = (localStorage.getItem('balsons_remembered_username') || '').replace(/[^a-z0-9._-]/gi, '');

      wrapper.innerHTML = `
        <style id="beds-smart-role-styles">
          .beds-role-field {
            position: relative;
            cursor: pointer;
            background: var(--beds-bg-page, #f8fafc);
            transition: all var(--beds-transition, 0.2s ease);
          }
          .beds-role-select {
            width: 100%;
            border: none;
            background: transparent;
            padding: 9px 0;
            font-size: 13px;
            font-family: inherit;
            font-weight: 600;
            color: var(--beds-text-primary, #102a35);
            outline: none;
            cursor: pointer;
            -webkit-appearance: none;
            -moz-appearance: none;
            appearance: none;
          }
          .beds-role-select option, .beds-role-select optgroup {
            background: #ffffff;
            color: #102a35;
            font-weight: 500;
            padding: 8px 12px;
          }
          .beds-role-select optgroup {
            font-weight: 700;
            color: #475569;
            background: #f1f5f9;
          }
          .beds-role-chevron {
            pointer-events: none;
            font-size: 10px;
            color: var(--beds-text-muted, #64748b);
            margin-left: 6px;
            transition: transform 0.2s ease;
          }
          .beds-role-field:focus-within .beds-role-chevron {
            transform: rotate(180deg);
            color: var(--beds-teal-primary, #0097a7);
          }
          .beds-role-desc-badge {
            font-size: 11px;
            padding: 6px 10px;
            border-radius: 6px;
            margin-top: 6px;
            margin-bottom: 2px;
            display: flex;
            align-items: center;
            gap: 8px;
            line-height: 1.4;
            background: rgba(16, 45, 53, 0.05);
            border: 1px solid rgba(16, 45, 53, 0.12);
            color: var(--beds-text-secondary, #334155);
            animation: bedsRoleBadgeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
          }
          @keyframes bedsRoleBadgeIn {
            from { opacity: 0; transform: translateY(-4px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .beds-pw-toggle {
            background: transparent;
            border: none;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 6px 8px;
            margin-left: 4px;
            color: var(--beds-text-muted, #64748b);
            border-radius: 6px;
            transition: all 0.2s ease;
            user-select: none;
            line-height: 1;
          }
          .beds-pw-toggle:hover {
            color: var(--beds-teal-primary, #0097a7);
            background: rgba(0, 151, 167, 0.08);
          }
          .beds-pw-toggle:focus {
            outline: 2px solid var(--beds-teal-primary, #0097a7);
            outline-offset: 1px;
          }
          .beds-pw-toggle:active {
            transform: scale(0.92);
          }
          .beds-pw-eye-icon {
            display: block;
            pointer-events: none;
          }
        </style>

        <div class="beds-login-card">
          <!-- LEFT: Realistic Portal-Specific Photograph & Badges -->
          <div class="beds-login-left">
            <img src="${cfg.image}" alt="${cfg.title}" class="beds-login-left-img" onerror="this.src='assets/images/login-gate.jpg'">
            <div class="beds-login-left-overlay">
              <h2 class="beds-login-portal-title">${cfg.title}</h2>
              <div class="beds-login-portal-sub">${cfg.sub}</div>
              <div class="beds-login-pills-row">
                ${pillsHtml}
              </div>
            </div>
          </div>

          <!-- RIGHT: Common Branded Login Panel -->
          <div class="beds-login-right">
            <div class="beds-login-brand-header">
              <img src="assets/images/balsons-logo.png" alt="BALSONS Logo" style="height: 38px !important; width: auto !important; max-height: 38px !important; object-fit: contain !important;">
              <div class="beds-login-slogan">“Difficult We Do Easily, Impossible Takes Little Time...!”</div>
              <div class="beds-login-banner">
                <span>🔒</span> Portal Login
              </div>
            </div>

            <div class="beds-login-alert" id="loginAlertBox" style="display: none;"></div>

            <form id="bedsLoginForm" onsubmit="BalsonsPortalLogin.handleLoginSubmit(event)">
              <!-- Account picker removed (audit SEC-02/SEC-07): user IDs are not listed on the public sign-in page. -->
              <!-- ENTERPRISE USER ID (BIDIRECTIONAL SMART SYNC) -->
              <div class="beds-login-field-wrap">
                <label style="display: block; font-size: 11px; font-weight: 700; color: var(--beds-text-secondary, #334155); margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.5px;">
                  Enterprise User ID
                </label>
                <div class="beds-login-field">
                  <span class="beds-field-icon" id="userFieldIcon">👤</span>
                  <input type="text" id="loginUserId" placeholder="Your user ID" required autocomplete="username" value="${savedUser}" oninput="BalsonsPortalLogin.handleUserIdInput(this.value)">
                </div>
              </div>

              <!-- PASSWORD WITH VISIBILITY TOGGLE -->
              <div class="beds-login-field-wrap">
                <label style="display: block; font-size: 11px; font-weight: 700; color: var(--beds-text-secondary, #334155); margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.5px;">
                  Password
                </label>
                <div class="beds-login-field">
                  <span class="beds-field-icon" id="pwFieldIcon">🔒</span>
                  <input type="password" id="loginPassword" placeholder="Password" value="" required autocomplete="current-password">
                  <button type="button" class="beds-pw-toggle" id="bedsTogglePwBtn" onclick="BalsonsPortalLogin.togglePasswordVisibility(this)" title="Show Password" aria-label="Show Password" aria-pressed="false">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="beds-pw-eye-icon"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                  </button>
                </div>
              </div>

              <div class="beds-login-options">
                <label class="beds-remember-me">
                  <input type="checkbox" id="loginRememberMe" ${savedUser ? 'checked' : ''}> Remember Me
                </label>
                <a href="#" class="beds-forgot-pw" onclick="BalsonsPortalLogin.handleForgotPassword(event)">Forgot Password?</a>
              </div>

              <button type="submit" class="beds-login-submit-btn" id="btnSubmitLogin">
                ➔ Login
              </button>

              <div class="beds-login-security-footer">
                <span class="security-check">✔</span> Secure Login | Authorized Access Only
              </div>
            </form>

            <!-- Quick Demo Helper Note (Accessible for review) -->
            <div style="margin-top: 14px; padding-top: 10px; border-top: 1px dashed var(--beds-border); text-align: center;">
              <small style="font-size: 10.5px; color: var(--beds-text-muted);">
                No account? Ask your site administrator.
              </small>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(wrapper);
    },



    handleUserIdInput: function () { /* no account look-up on the public sign-in page */ },

    togglePasswordVisibility: function(triggerBtn) {
      const pwInput = document.getElementById('loginPassword');
      if (!pwInput) return;

      const isCurrentlyPassword = (pwInput.type === 'password');
      pwInput.type = isCurrentlyPassword ? 'text' : 'password';

      const toggleBtn = triggerBtn || document.getElementById('bedsTogglePwBtn') || document.querySelector('.beds-pw-toggle');
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-pressed', isCurrentlyPassword ? 'true' : 'false');
        toggleBtn.setAttribute('title', isCurrentlyPassword ? 'Hide Password' : 'Show Password');
        toggleBtn.setAttribute('aria-label', isCurrentlyPassword ? 'Hide Password' : 'Show Password');

        const eyeOpenSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="beds-pw-eye-icon"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
        const eyeSlashSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="beds-pw-eye-icon"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>';

        toggleBtn.innerHTML = isCurrentlyPassword ? eyeSlashSvg : eyeOpenSvg;
      }

      try {
        if (document.activeElement === pwInput) {
          const len = pwInput.value.length;
          pwInput.setSelectionRange(len, len);
        }
      } catch (e) {}
    },

    handleForgotPassword: function(e) {
      if (e) e.preventDefault();
      alert('PASSWORD RESET & ACCOUNT RECOVERY POLICY (Section 6):\n\nTo reset credentials or recover your account, contact the BALSONS Executive Super Administrator at superadmin@balsons.com.\n\nOnly the Super Administrator may modify credentials or grant recovery authorizations.');
    },

    showAlert: function(msg, isSuccess = false) {
      const box = document.getElementById('loginAlertBox');
      if (box) {
        box.style.display = 'block';
        box.className = `beds-login-alert ${isSuccess ? 'alert-success' : 'alert-error'}`;
        box.innerHTML = msg;
      }
    },

    hideAlert: function() {
      const box = document.getElementById('loginAlertBox');
      if (box) box.style.display = 'none';
    },

    checkSessionState: function() {
      // A session exists only if the server issued a valid, unexpired token (BalsonsSecureAuth).
      const secure = window.BalsonsSecureAuth ? window.BalsonsSecureAuth.getSession() : null;
      if (secure && secure.user && window.BalsonsSecureAuth.canAccess(this.currentPortal, secure.user)) {
        this.applyVerifiedUser(secure.user);
        const wrapper = document.getElementById('beds-portal-login-wrapper');
        if (wrapper) wrapper.classList.add('hidden');
        document.body.classList.remove('login-locked');
        if (window.BalsonsWorkspace && typeof window.BalsonsWorkspace.updateAuthorityDisplay === 'function') {
          window.BalsonsWorkspace.updateAuthorityDisplay();
        }
        return;
      }

      this.showLoginScreen();
      const savedUser = (localStorage.getItem('balsons_remembered_username') || '').replace(/[^a-z0-9._-]/gi, '');
      const userField = document.getElementById('loginUserId');
      if (userField && !userField.value && savedUser) userField.value = savedUser;
      if (userField && userField.value) this.handleUserIdInput(userField.value);
    },

    /** Copies the server-verified user into the governance engine used by the page UI. */
    applyVerifiedUser: function(user) {
      if (window.BalsonsSuperAdmin && typeof window.BalsonsSuperAdmin.applySecureUser === 'function') {
        window.BalsonsSuperAdmin.applySecureUser();
        window.BalsonsSuperAdmin.saveSession();
      }
      try {
        localStorage.setItem('balsons_global_auth_session', JSON.stringify({
          authenticated: true, username: user.username, role: user.role, portal: this.currentPortal,
          loginTime: new Date().toISOString()
        }));
        localStorage.setItem('balsons_session_active', 'true');
      } catch (e) { /* ignore */ }
    },

    /** First-login password change dialog. Resolves true once the server accepted a new password. */
    forcePasswordChange: function(currentPassword) {
      return new Promise((resolve) => {
        const box = document.createElement('div');
        box.id = 'beds-force-pw-change';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.style.cssText = 'position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:rgba(13,35,41,0.72);font-family:inherit;';
        box.innerHTML = `
          <form style="background:#fff;color:#102a35;border-radius:12px;padding:24px;width:min(420px,92vw);box-shadow:0 20px 50px rgba(0,0,0,0.35);">
            <h3 style="margin:0 0 6px;font-size:18px;">Choose your own password</h3>
            <p style="margin:0 0 14px;font-size:13px;color:#475569;">You signed in with a temporary password. Set a new one to continue (at least 10 characters, letters and numbers).</p>
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">New password</label>
            <input type="password" id="bedsNewPw1" autocomplete="new-password" required style="width:100%;height:40px;border:1px solid #cbd5e1;border-radius:6px;padding:0 10px;margin-bottom:10px;box-sizing:border-box;">
            <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Confirm new password</label>
            <input type="password" id="bedsNewPw2" autocomplete="new-password" required style="width:100%;height:40px;border:1px solid #cbd5e1;border-radius:6px;padding:0 10px;box-sizing:border-box;">
            <div id="bedsNewPwMsg" style="min-height:18px;margin:10px 0;font-size:12.5px;color:#dc2626;"></div>
            <div style="display:flex;gap:8px;justify-content:flex-end;">
              <button type="button" id="bedsNewPwCancel" style="padding:8px 14px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;cursor:pointer;">Cancel</button>
              <button type="submit" style="padding:8px 14px;border:0;background:#0097B2;color:#fff;font-weight:700;border-radius:6px;cursor:pointer;">Save password</button>
            </div>
          </form>`;
        document.body.appendChild(box);
        const form = box.querySelector('form');
        const msg = box.querySelector('#bedsNewPwMsg');
        const p1 = box.querySelector('#bedsNewPw1');
        const p2 = box.querySelector('#bedsNewPw2');
        p1.focus();
        const finish = (ok) => { box.remove(); resolve(ok); };
        box.querySelector('#bedsNewPwCancel').addEventListener('click', () => finish(false));
        form.addEventListener('submit', (ev) => {
          ev.preventDefault();
          if (p1.value !== p2.value) { msg.textContent = 'The two passwords do not match.'; return; }
          if (p1.value.length < 10 || !/[A-Za-z]/.test(p1.value) || !/[0-9]/.test(p1.value)) {
            msg.textContent = 'Use at least 10 characters with letters and numbers.'; return;
          }
          msg.style.color = '#475569';
          msg.textContent = 'Saving...';
          window.BalsonsSecureAuth.changePassword(currentPassword, p1.value).then((r) => {
            if (r.success) { finish(true); return; }
            msg.style.color = '#dc2626';
            msg.textContent = r.message;
          }).catch(() => {
            msg.style.color = '#dc2626';
            msg.textContent = 'Could not reach the login server. Try again.';
          });
        });
      });
    },

    showLoginScreen: function() {
      const wrapper = document.getElementById('beds-portal-login-wrapper');
      if (wrapper) {
        wrapper.classList.remove('hidden');
        wrapper.style.display = 'flex';
        const card = wrapper.querySelector('.beds-login-card');
        if (card) card.classList.remove('unlocking');
      }
      document.body.classList.add('login-locked');
    },

    hideLoginScreen: function() {
      const wrapper = document.getElementById('beds-portal-login-wrapper');
      if (wrapper) {
        wrapper.classList.add('hidden');
        wrapper.style.display = 'none';
        const card = wrapper.querySelector('.beds-login-card');
        if (card) card.classList.remove('unlocking');
      }
      const legacyModal = document.getElementById('loginModal');
      if (legacyModal) legacyModal.style.display = 'none';
      document.body.classList.remove('login-locked');
    },

    handleLoginSubmit: function(e) {
      if (e) e.preventDefault();
      this.hideAlert();

      const btnSubmit = document.getElementById('btnSubmitLogin');
      if (btnSubmit && btnSubmit.disabled) return; // Prevent double submit
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '➔ Authenticating...';
      }

      const resetBtn = () => {
        if (btnSubmit) {
          btnSubmit.disabled = false;
          btnSubmit.innerHTML = '➔ Login';
        }
      };

      const userField = document.getElementById('loginUserId');
      const passField = document.getElementById('loginPassword');
      const rememberCheck = document.getElementById('loginRememberMe');

      const username = userField ? userField.value.trim().toLowerCase() : '';
      const password = passField ? passField.value : '';
      if (!username || !password) {
        this.showAlert('❌ Enter your User ID and password.');
        resetBtn();
        return;
      }
      if (!window.BalsonsSecureAuth) {
        this.showAlert('⚠️ Login service failed to load. Refresh the page and try again.');
        resetBtn();
        return;
      }

      const self = this;
      window.BalsonsSecureAuth.login(username, password).then(async function(res) {
        if (!res.success) {
          self.showAlert('❌ ' + res.message);
          if (window.BalsonsSuperAdmin && window.BalsonsSuperAdmin.logAudit) {
            window.BalsonsSuperAdmin.logAudit('LOGIN_FAILED', `Failed login attempt for ${username} on ${self.currentPortal}`, username);
          }
          resetBtn();
          return;
        }

        if (res.user.mustChangePassword) {
          const changed = await self.forcePasswordChange(password);
          if (!changed) {
            window.BalsonsSecureAuth.logout();
            self.showAlert('A new password is required before you can continue.');
            resetBtn();
            return;
          }
        }
        if (passField) passField.value = '';

        const user = window.BalsonsSecureAuth.getUser();
        self.applyVerifiedUser(user);

        if (rememberCheck && rememberCheck.checked) {
          localStorage.setItem('balsons_remembered_username', username);
        } else {
          localStorage.removeItem('balsons_remembered_username');
        }
        if (window.BalsonsSuperAdmin && window.BalsonsSuperAdmin.logAudit) {
          window.BalsonsSuperAdmin.logAudit('USER_LOGIN_SUCCESS', `User @${user.username} logged into ${self.currentPortal.toUpperCase()} portal`, self.currentPortal);
        }

        const portalTitle = (PORTAL_CONFIGS[self.currentPortal] || PORTAL_CONFIGS['launcher']).title;
        self.showAlert(`✔ Login Successful! Accessing ${portalTitle}...`, true);
        setTimeout(() => {
          self.hideLoginScreen();
          resetBtn();
          if (window.BalsonsSuperAdmin && typeof window.BalsonsSuperAdmin.syncUsersFromServer === 'function') {
            window.BalsonsSuperAdmin.syncUsersFromServer();
          }
          if (window.BalsonsWorkspace && typeof window.BalsonsWorkspace.updateAuthorityDisplay === 'function') {
            window.BalsonsWorkspace.updateAuthorityDisplay();
          }
          // Reload so every module on the page starts with the verified identity.
          window.location.reload();
        }, 500);
      }).catch(function() {
        self.showAlert('⚠️ Cannot reach the login server. Check your connection and try again.');
        resetBtn();
      });
    },

    logout: function() {
      if (window.BalsonsSuperAdmin && window.BalsonsSuperAdmin.logAudit) {
        window.BalsonsSuperAdmin.logAudit('USER_LOGOUT', `User signed out from ${this.currentPortal.toUpperCase()}`, this.currentPortal);
      }
      if (window.BalsonsSecureAuth) window.BalsonsSecureAuth.logout();
      localStorage.removeItem('balsons_global_auth_session');
      localStorage.removeItem('balsons_session_active');
      localStorage.removeItem('balsons_superadmin_session_v1');
      sessionStorage.clear();
      this.showLoginScreen();
      this.showAlert('You have been safely signed out. Please sign in to continue.', true);
    }
  };

  window.BalsonsPortalLogin = BalsonsPortalLogin;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => BalsonsPortalLogin.init());
  } else {
    BalsonsPortalLogin.init();
  }
})();
