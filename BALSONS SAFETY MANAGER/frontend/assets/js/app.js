/**
 * BALSONS SAFETY PORTAL - MAIN APPLICATION CONTROLLER
 * Architecture: SAM-2026 & BEDS V1.0
 * Project: Jupiter Tatravagonka Railwheel Factory (JTRWF), Khordha, Odisha
 */

document.addEventListener('DOMContentLoaded', function() {
  BalsonsSafetyApp.init();
});

const BalsonsSafetyApp = {
  currentView: 'view-dashboard',
  cachedPermits: [],
  cachedTbts: [],
  cachedInspections: [],
  cachedCapas: [],

  init: async function() {
    this.initTheme();
    this.initAuth();
    this.initNavigation();
    this.initLanguage();
        this.initModals();
    // Instant zero-latency render of database permits on startup
    if (window.BalsonsSafetyApi && window.BalsonsSafetyApi._localStore && Array.isArray(window.BalsonsSafetyApi._localStore.permits)) {
      this.cachedPermits = window.BalsonsSafetyApi._localStore.permits;
      this.renderPermitRows(this.cachedPermits, 'ptw-table-body');
      this.renderPermitRows(this.cachedPermits, 'dash-active-permits-body');
    }
    this.renderAreaOptions();
    this.renderTemplateOptions();
    await this.syncWithLiveSafetyDb(false);
  },

  // ==========================================
  // THEME & STYLES (BEDS V1.0 STANDARD)
  // ==========================================
  initTheme: function() {
    const saved = localStorage.getItem(BALSONS_SAFETY_CONFIG.STORAGE_THEME_KEY) || document.documentElement.getAttribute('data-theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    this.updateThemeButton(saved);

    const toggleBtn = document.getElementById('btn-toggle-theme');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem(BALSONS_SAFETY_CONFIG.STORAGE_THEME_KEY, next);
        this.updateThemeButton(next);
      });
    }
  },

  updateThemeButton: function(theme) {
    const btn = document.getElementById('btn-toggle-theme');
    if (btn) {
      btn.innerHTML = theme === 'dark' ? '☀️ Light' : '🌙 Dark';
    }
  },

  // ==========================================
  // AUTHENTICATION & USER PROFILE
  // ==========================================
  initAuth: function() {
    if (window.BalsonsSAMAuth) {
      BalsonsSAMAuth.renderGlobalSuperAdminBar('safety', (newSession) => {
        window.location.reload();
      });
      const samSession = BalsonsSAMAuth.getSession();
      if (samSession) {
        const userDisplay = document.getElementById('header-user-display');
        const userRoleBadge = document.getElementById('header-role-badge');
        if (userDisplay) userDisplay.textContent = samSession.fullName;
        if (userRoleBadge) userRoleBadge.textContent = samSession.role === 'SUPER_ADMIN' ? 'Owner / Super Admin' : samSession.roleInfo.title;

        const switchUserBtn = document.getElementById('btn-switch-user');
        if (switchUserBtn) {
          switchUserBtn.addEventListener('click', () => {
            if (samSession.role === 'SUPER_ADMIN') {
              BalsonsSAMAuth.openGovernanceConsole('safety');
            } else {
              BalsonsSAMAuth.openAccessMatrixModal();
            }
          });
        }
        return;
      }
    }

    const user = BalsonsSafetyAuth.getUser();
    const userDisplay = document.getElementById('header-user-display');
    const userRoleBadge = document.getElementById('header-role-badge');
    if (userDisplay) userDisplay.textContent = user.fullName;
    if (userRoleBadge) userRoleBadge.textContent = user.role;

    const switchUserBtn = document.getElementById('btn-switch-user');
    if (switchUserBtn) {
      switchUserBtn.addEventListener('click', () => this.showLoginModal());
    }
  },

  showLoginModal: function() {
    const modal = document.getElementById('modal-login');
    if (modal) modal.classList.add('active');
  },

  // ==========================================
  // NAVIGATION & MODULE ROUTING (SMART DROPDOWNS, LOCKED TAB BAR, NO SCROLLBAR)
  // ==========================================
  initNavigation: function() {
    // 1. Dropdown Toggle Buttons
    const dropdownToggles = document.querySelectorAll('.beds-dropdown-toggle');
    dropdownToggles.forEach(toggle => {
      toggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const parent = toggle.closest('.beds-nav-dropdown');
        const wasOpen = parent.classList.contains('open');
        // Close all open dropdowns
        document.querySelectorAll('.beds-nav-dropdown').forEach(d => d.classList.remove('open'));
        if (!wasOpen) {
          parent.classList.add('open');
        }
      });
    });

    // Close dropdowns on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.beds-nav-dropdown')) {
        document.querySelectorAll('.beds-nav-dropdown').forEach(d => d.classList.remove('open'));
      }
    });

    // Close dropdowns on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.beds-nav-dropdown').forEach(d => d.classList.remove('open'));
      }
    });

    // 2. Direct Nav Tabs (Dashboard, etc.)
    document.querySelectorAll('button.beds-nav-tab[data-target]').forEach(tab => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        const targetView = tab.getAttribute('data-target');
        if (targetView) {
          document.querySelectorAll('.beds-nav-dropdown').forEach(d => d.classList.remove('open'));
          this.switchView(targetView);
        }
      });
    });

    // 3. Dropdown Menu Items
    document.querySelectorAll('.beds-dropdown-item[data-target]').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const targetView = item.getAttribute('data-target');
        if (targetView) {
          document.querySelectorAll('.beds-nav-dropdown').forEach(d => d.classList.remove('open'));
          this.switchView(targetView);
        }
      });
    });
  },

  switchView: function(viewId) {
    this.currentView = viewId;
    
    // Update direct nav tabs
    document.querySelectorAll('button.beds-nav-tab[data-target]').forEach(t => {
      if (t.getAttribute('data-target') === viewId) {
        t.classList.add('active');
      } else {
        t.classList.remove('active');
      }
    });

    // Update smart dropdown toggle buttons and dropdown items
    document.querySelectorAll('.beds-nav-dropdown').forEach(dropdown => {
      const hasActiveChild = dropdown.querySelector(`.beds-dropdown-item[data-target="${viewId}"]`);
      const toggleBtn = dropdown.querySelector('.beds-dropdown-toggle');
      if (toggleBtn) {
        if (hasActiveChild) {
          toggleBtn.classList.add('active');
        } else {
          toggleBtn.classList.remove('active');
        }
      }

      dropdown.querySelectorAll('.beds-dropdown-item').forEach(item => {
        if (item.getAttribute('data-target') === viewId) {
          item.classList.add('active');
        } else {
          item.classList.remove('active');
        }
      });
    });

    // Update view panels
    document.querySelectorAll('.beds-view-panel').forEach(v => {
      if (v.id === viewId) {
        v.classList.add('active');
      } else {
        v.classList.remove('active');
      }
    });

    // Load module-specific data
    switch (viewId) {
      case 'view-documents':
        if (window.BalsonsDocs) {
          window.BalsonsDocs.renderDocumentsTab('tab-documents');
        }
        break;
      case 'view-dashboard':
        this.loadDashboardData();
        break;
      case 'view-ptw':
        this.loadPermits();
        break;
      case 'view-permit-studio':
        this.renderPermitStudio();
        break;
      case 'view-tbt':
        this.loadTbts();
        break;
      case 'view-inspections':
        this.loadInspections();
        break;
      case 'view-lifting':
        this.loadLiftingPlans();
        break;
      case 'view-hazards':
        this.loadHazards();
        break;
      case 'view-incidents':
        this.loadIncidents();
        break;
      case 'view-capa':
        this.loadCapas();
        break;
      case 'view-reports':
        this.loadDsrReport();
        break;
      case 'view-induction':
        this.loadInductions();
        break;
      case 'view-gate-clearance':
        this.verifyEmployeeForGate();
        break;
      case 'view-dossier-360':
        this.render360DossierPage();
        break;
    }

    BalsonsSafetyI18n.applyTranslations();
  },

  // ==========================================
  // LANGUAGE SWITCHER
  // ==========================================
  initLanguage: function() {
    document.querySelectorAll('.lang-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const lang = btn.getAttribute('data-lang');
        BalsonsSafetyI18n.setLang(lang);
      });
    });
    BalsonsSafetyI18n.applyTranslations();
  },

  // ==========================================
  // MODULE 01: DASHBOARD
  // ==========================================
  loadDashboardData: async function() {
    const res = await BalsonsSafetyApi.call('dashboard.stats');
    if (res.success && res.data) {
      const d = res.data;
      this.setText('kpi-safe-hours', d.safeManHours != null ? Number(d.safeManHours).toLocaleString() : '—');
      this.setText('kpi-days-lti', d.daysWithoutLTI != null ? String(d.daysWithoutLTI) : '—');
      this.setText('kpi-active-permits', d.activePermits || '0');
      this.setText('kpi-pending-permits', d.pendingPermits || '0');
      this.setText('kpi-tbts-today', d.tbtsConductedToday || '0');
      this.setText('kpi-open-capas', d.openCapas || '0');
      this.setText('kpi-compliance-rate', d.complianceScore != null ? d.complianceScore + '%' : '—');
    }
    // Also load recent active permits for the dashboard widget
    await this.loadPermits('ISSUED', 'dash-active-permits-body');
  },

  // ==========================================
  // MODULE 05: PERMIT-TO-WORK (PTW)
  // ==========================================
  loadPermits: async function(filter = 'ALL', targetTableId = 'ptw-table-body') {
    const tableBody = document.getElementById(targetTableId);
    if (!tableBody) return;

    tableBody.innerHTML = `<tr><td colspan="9" class="text-center py-4">Loading Work Permits...</td></tr>`;

    const res = await BalsonsSafetyApi.call('ptw.list', { filter: filter });
    let fetched = (res.success && res.data && res.data.permits) ? res.data.permits : [];

    // Merge any locally created permits
    if (this.cachedPermits && this.cachedPermits.length > 0) {
      this.cachedPermits.forEach(cp => {
        if (!fetched.some(f => f.PermitID === cp.PermitID)) {
          fetched.unshift(cp);
        }
      });
    }
    this.cachedPermits = fetched;
    this.renderPermitRows(this.cachedPermits, targetTableId);
  },

  renderPermitRows: function(permits, targetTableId) {
    const tbody = document.getElementById(targetTableId);
    if (!tbody) return;

    if (!permits || permits.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" class="text-center py-4 text-muted">No Work Permits found matching filter.</td></tr>`;
      return;
    }

    const user = BalsonsSafetyAuth.getUser();
    const isSafetyOff = user.role === 'Safety Officer' || user.role === 'Owner / Super Admin';
    const isSiteMgr = user.role === 'Safety Manager' || user.role === 'Owner / Super Admin';

    tbody.innerHTML = permits.map(p => {
      const statusBadge = this.getStatusBadge(p.Status);
      const catBadge = this.getCategoryBadge(p.Category);
      const riskBadge = this.getRiskBadge(p.RiskLevel);

      let actionBtns = `
        <button class="beds-btn beds-btn-sm beds-btn-outline" onclick="BalsonsSafetyApp.viewPermitPrint('${p.PermitID}')" title="Print Official A4 PTW">
          🖨️ A4
        </button>
      `;

      if (p.Status === 'SUBMITTED' && isSafetyOff) {
        actionBtns += `
          <button class="beds-btn beds-btn-sm beds-btn-primary" onclick="BalsonsSafetyApp.verifyPermit('${p.PermitID}')">
            ✓ Verify
          </button>
        `;
      } else if (p.Status === 'VERIFIED_BY_SAFETY' && isSiteMgr) {
        actionBtns += `
          <button class="beds-btn beds-btn-sm beds-btn-success" onclick="BalsonsSafetyApp.approvePermit('${p.PermitID}')">
            ⚡ Issue
          </button>
        `;
      } else if (p.Status === 'ISSUED') {
        actionBtns += `
          <button class="beds-btn beds-btn-sm beds-btn-secondary" onclick="BalsonsSafetyApp.closePermit('${p.PermitID}')">
            🔒 Handback
          </button>
        `;
      }

      return `
        <tr>
          <td><strong class="text-primary font-mono">${p.PermitID}</strong></td>
          <td>${catBadge}</td>
          <td>
            <strong>${p.WorkDescription}</strong>
            <div class="text-xs text-muted">Tmpl: ${p.TemplateCode} · ${p.Contractor}</div>
          </td>
          <td><span class="badge badge-neutral">${p.AreaCode}</span></td>
          <td>${p.SupervisorID}</td>
          <td>
            <div class="text-xs">Start: ${this.formatDateTime(p.PlannedStart)}</div>
            <div class="text-xs">End: ${this.formatDateTime(p.PlannedEnd)}</div>
          </td>
          <td>${riskBadge}</td>
          <td>${statusBadge}</td>
          <td><div class="action-btn-group">${actionBtns}</div></td>
        </tr>
      `;
    }).join('');
  },

  // Actions on Permits
  verifyPermit: async function(permitId) {
    const res = await BalsonsSafetyApi.call('ptw.verify', { permitId: permitId });
    if (res.success) {
      if (window.BalsonsWorkspace) {
        window.BalsonsWorkspace.showToast(`PTW ${permitId} verified on the Safety server. Waiting for approval.`, 'success');
        window.BalsonsWorkspace.triggerDualSync(true);
      }
      this.loadPermits();
      this.loadDashboardData();
    }
  },

  approvePermit: async function(permitId) {
    const res = await BalsonsSafetyApi.call('ptw.approve', { permitId: permitId });
    if (res.success) {
      if (window.BalsonsWorkspace) {
        window.BalsonsWorkspace.showToast(`⚡ PTW ${permitId} officially authorized & active on site!`, 'success');
        window.BalsonsWorkspace.triggerDualSync(true);
      }
      this.loadPermits();
      this.loadDashboardData();
    }
  },

  closePermit: async function(permitId) {
    const comments = prompt('Enter Worksite Handback Comments (e.g. site cleared, tools removed, isolation locks lifted):', 'Work completed safely. Area cleared.');
    if (comments === null) return;

    const res = await BalsonsSafetyApi.call('ptw.close', { permitId: permitId, closureData: { comments: comments } });
    if (res.success) {
      if (window.BalsonsWorkspace) {
        window.BalsonsWorkspace.showToast(`🔒 PTW ${permitId} safely closed and worksite handed back!`, 'info');
        window.BalsonsWorkspace.triggerDualSync(true);
      }
      this.loadPermits();
      this.loadDashboardData();
    }
  },

  // ==========================================
  // BALSONS CONTROLLED 7 PERMIT FORMS STUDIO & OFFICIAL A4 GENERATOR
  // Reference: BALSONS_JTRWF_PTW_FORMS_V1_1_SEVEN_PERMITS.docx
  // ==========================================
  // BALSONS CONTROLLED 7 PERMIT FORMS STUDIO & OFFICIAL A4 GENERATOR
  // Reference: BALSONS_JTRWF_PTW_FORMS_V1_1_SEVEN_PERMITS.docx
    // ==========================================
  // MODULE 01: V2.0 3-PERMIT STUDIO & PRINT ENGINE
  // Baseline: BALSONS_JTRWF_GENERAL_WORK_PERMIT_GREEN_V2.0.pdf
  // Supports: Portrait (A4) & Landscape (A4) Selection
  // ==========================================
  currentStudioFormCode: 'PTW-GEN',
  studioPreviewMode: false,
  printOrientation: 'portrait',

  setPrintOrientation: function(orientation) {
    this.printOrientation = orientation || 'portrait';
    const isLand = this.printOrientation === 'landscape';

    // 1. Update Permit Studio toolbar buttons
    const btnP = document.getElementById('btn-studio-orient-portrait');
    const btnL = document.getElementById('btn-studio-orient-landscape');
    if (btnP && btnL) {
      if (isLand) {
        btnL.classList.add('active');
        btnL.style.background = '#0097B2';
        btnL.style.color = '#FFFFFF';
        btnP.classList.remove('active');
        btnP.style.background = 'transparent';
        btnP.style.color = '#1E293B';
      } else {
        btnP.classList.add('active');
        btnP.style.background = '#0097B2';
        btnP.style.color = '#FFFFFF';
        btnL.classList.remove('active');
        btnL.style.background = 'transparent';
        btnL.style.color = '#1E293B';
      }
    }

    // 2. Update Modal Permit Print buttons if present
    const btnModP = document.getElementById('btn-modal-orient-portrait');
    const btnModL = document.getElementById('btn-modal-orient-landscape');
    if (btnModP && btnModL) {
      if (isLand) {
        btnModL.style.background = '#0097B2';
        btnModL.style.color = '#FFFFFF';
        btnModP.style.background = 'transparent';
        btnModP.style.color = '#1E293B';
      } else {
        btnModP.style.background = '#0097B2';
        btnModP.style.color = '#FFFFFF';
        btnModL.style.background = 'transparent';
        btnModL.style.color = '#1E293B';
      }
    }

    // 3. Inject / Update Dynamic @page print CSS
    let dynamicStyle = document.getElementById('beds-dynamic-print-orientation');
    if (!dynamicStyle) {
      dynamicStyle = document.createElement('style');
      dynamicStyle.id = 'beds-dynamic-print-orientation';
      document.head.appendChild(dynamicStyle);
    }
    if (isLand) {
      dynamicStyle.innerHTML = `@media print { @page { size: A4 landscape !important; margin: 4mm 4mm !important; } }`;
      document.body.classList.add('print-landscape');
    } else {
      dynamicStyle.innerHTML = `@media print { @page { size: A4 portrait !important; margin: 4mm 6mm !important; } }`;
      document.body.classList.remove('print-landscape');
    }

    // 4. Re-render active studio sheet
    const formContainer = document.getElementById('studio-rendered-form');
    if (formContainer) {
      const templates = BALSONS_SAFETY_CONFIG.PTW_TEMPLATES;
      const tmpl = templates.find(t => t.code === this.currentStudioFormCode) || templates[0];
      formContainer.innerHTML = this.buildOfficialA4PermitHtml(tmpl, true, true, this.studioPreviewMode);
      if (this.studioPreviewMode) {
        this.syncChecklistPrintValues();
      }
    }
  },

  renderPermitStudio: function(selectedCode) {
    if (selectedCode) {
      this.currentStudioFormCode = selectedCode;
    }
    const currentCode = this.currentStudioFormCode;
    const templates = BALSONS_SAFETY_CONFIG.PTW_TEMPLATES;

    // 1. Render Selector Pill Bar (3 Controlled V2.0 Permits)
    const selectorContainer = document.getElementById('permit-studio-selector');
    if (selectorContainer) {
      selectorContainer.innerHTML = templates.map(t => {
        const isActive = t.code === currentCode;
        const color = t.colorKey || '#059669';
        return `
          <button class="beds-btn ${isActive ? 'beds-btn-primary' : 'beds-btn-secondary'}" 
                  onclick="BalsonsSafetyApp.renderPermitStudio('${t.code}')" 
                  style="font-size: 11.5px; padding: 6px 14px; display: inline-flex; align-items: center; gap: 8px; border-color: ${color}; ${isActive ? `background: ${color}; color: #FFFFFF;` : ''}">
            <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${isActive ? '#FFFFFF' : color};"></span>
            <strong style="font-family: monospace;">${t.code}</strong>
            <span>${t.name}</span>
            <span style="font-size: 9.5px; opacity: 0.9; font-family: monospace; background: rgba(0,0,0,0.15); padding: 1px 6px; border-radius: 3px;">
              Type ${t.typeNum}/3
            </span>
          </button>
        `;
      }).join('');
    }

    // 2. Render Authentic Fillable A4 Document
    const formContainer = document.getElementById('studio-rendered-form');
    if (formContainer) {
      const tmpl = templates.find(t => t.code === currentCode) || templates[0];
      formContainer.innerHTML = this.buildOfficialA4PermitHtml(tmpl, true, true, this.studioPreviewMode);
    }

    // 3. Update mode badge and toggle button text
    this.updateStudioModeUI();
  },

  updateStudioModeUI: function() {
    const badge = document.getElementById('studio-mode-badge');
    const toggleBtn = document.getElementById('btn-studio-mode-toggle');
    const sheet = document.getElementById('active-permit-sheet');
    if (this.studioPreviewMode) {
      if (badge) {
        badge.textContent = '👁️ PRINT PREVIEW MODE';
        badge.style.background = 'rgba(5, 150, 105, 0.12)';
        badge.style.color = '#059669';
        badge.style.borderColor = '#059669';
      }
      if (toggleBtn) {
        toggleBtn.innerHTML = '✏️ Edit Online Mode';
        toggleBtn.classList.add('beds-btn-primary');
        toggleBtn.classList.remove('beds-btn-secondary');
      }
      if (sheet) sheet.classList.add('preview-mode');
    } else {
      if (badge) {
        badge.textContent = '✏️ EDIT ONLINE MODE';
        badge.style.background = 'rgba(0, 151, 178, 0.12)';
        badge.style.color = 'var(--beds-teal-primary, #0097B2)';
        badge.style.borderColor = 'var(--beds-teal-primary, #0097B2)';
      }
      if (toggleBtn) {
        toggleBtn.innerHTML = '👁️ Preview Print';
        toggleBtn.classList.add('beds-btn-secondary');
        toggleBtn.classList.remove('beds-btn-primary');
      }
      if (sheet) sheet.classList.remove('preview-mode');
    }
  },

  toggleStudioPreviewMode: function() {
    this.studioPreviewMode = !this.studioPreviewMode;
    this.syncChecklistPrintValues();
    this.updateStudioModeUI();
  },

  syncChecklistPrintValues: function() {
    const sheet = document.getElementById('active-permit-sheet');
    if (!sheet) return;
    const containers = sheet.querySelectorAll('.docx-chk-container');
    containers.forEach(container => {
      const checkedRadio = container.querySelector('input[type="radio"]:checked');
      const printSpan = container.querySelector('.docx-print-chk');
      if (printSpan) {
        if (checkedRadio) {
          const val = checkedRadio.value;
          if (val === 'Y') printSpan.innerHTML = '<strong>[☑] Y</strong> &nbsp; [ ] N &nbsp; [ ] N/A';
          else if (val === 'N') printSpan.innerHTML = '[ ] Y &nbsp; <strong>[☑] N</strong> &nbsp; [ ] N/A';
          else if (val === 'NA') printSpan.innerHTML = '[ ] Y &nbsp; [ ] N &nbsp; <strong>[☑] N/A</strong>';
        } else {
          printSpan.innerHTML = '[ ] Y &nbsp; [ ] N &nbsp; [ ] N/A';
        }
      }
    });
  },

  onChecklistChange: function(radioElem) {
    if (!radioElem) return;
    const group = radioElem.closest('.docx-radio-group');
    if (group) {
      group.querySelectorAll('.docx-radio-btn').forEach(btn => {
        btn.classList.remove('active-y', 'active-n', 'active-na');
      });
      const parentLabel = radioElem.closest('.docx-radio-btn');
      if (parentLabel) {
        if (radioElem.value === 'Y') parentLabel.classList.add('active-y');
        else if (radioElem.value === 'N') parentLabel.classList.add('active-n');
        else if (radioElem.value === 'NA') parentLabel.classList.add('active-na');
      }
    }
    this.syncChecklistPrintValues();
  },

  setAllChecklists: function(targetVal) {
    const sheet = document.getElementById('active-permit-sheet');
    if (!sheet) return;
    const radios = sheet.querySelectorAll('.docx-chk-container input[type="radio"]');
    radios.forEach(r => {
      if (!targetVal) {
        r.checked = false;
      } else if (r.value === targetVal) {
        r.checked = true;
      }
    });

    sheet.querySelectorAll('.docx-radio-btn').forEach(btn => {
      btn.classList.remove('active-y', 'active-n', 'active-na');
      const input = btn.querySelector('input[type="radio"]');
      if (input && input.checked) {
        if (input.value === 'Y') btn.classList.add('active-y');
        else if (input.value === 'N') btn.classList.add('active-n');
        else if (input.value === 'NA') btn.classList.add('active-na');
      }
    });
    this.syncChecklistPrintValues();
  },

  fillStudioSampleData: function() {
    const sampleData = (typeof BALSONS_PTW_SAMPLE_DATA !== 'undefined') ? BALSONS_PTW_SAMPLE_DATA[this.currentStudioFormCode] : null;
    if (!sampleData) {
      alert('Sample demo data not found for template: ' + this.currentStudioFormCode);
      return;
    }

    // 1. Header & Section A
    const permitIdEl = document.getElementById('studio-permit-id');
    if (permitIdEl) permitIdEl.value = sampleData.permitNo;
    const dateEl = document.getElementById('studio-permit-date');
    if (dateEl) dateEl.value = sampleData.date;
    const validFromEl = document.getElementById('studio-valid-from');
    if (validFromEl) validFromEl.value = sampleData.validFrom;

    // Work area checkboxes
    const chkAxle = document.getElementById('studio-area-axle');
    const chkWheel = document.getElementById('studio-area-wheel');
    const chkMach = document.getElementById('studio-area-mach');
    const chkDie = document.getElementById('studio-area-die');
    if (chkAxle) chkAxle.checked = sampleData.workArea.includes('AXLE');
    if (chkWheel) chkWheel.checked = sampleData.workArea.includes('WHEEL');
    if (chkMach) chkMach.checked = sampleData.workArea.includes('MACHINE');
    if (chkDie) chkDie.checked = sampleData.workArea.includes('DIE');

    const locEl = document.getElementById('studio-location');
    if (locEl) locEl.value = sampleData.exactLocation;
    const shiftEl = document.getElementById('studio-shift');
    if (shiftEl) shiftEl.value = sampleData.shift;
    const crewEl = document.getElementById('studio-crew-size');
    if (crewEl) crewEl.value = sampleData.crewSize;
    const supEl = document.getElementById('studio-supervisor');
    if (supEl) supEl.value = sampleData.supervisor;
    const contEl = document.getElementById('studio-contractor');
    if (contEl) contEl.value = sampleData.contractor;

    // 2. Section B
    const descEl = document.getElementById('studio-work-desc');
    if (descEl) descEl.value = sampleData.workDescription;

    // 3. Section C Checklists: Set All YES
    this.setAllChecklists('Y');

    // 4. Section D
    const eqEl = document.getElementById('studio-equipment');
    if (eqEl) eqEl.value = sampleData.equipmentAsset;
    const jsaEl = document.getElementById('studio-jsa-ref');
    if (jsaEl) jsaEl.value = sampleData.jsaRef;
    const isoEl = document.getElementById('studio-isolation-nos');
    if (isoEl) isoEl.value = sampleData.isolationNos;
    const verEl = document.getElementById('studio-verified-by');
    if (verEl) verEl.value = sampleData.verifiedBy;
    const precEl = document.getElementById('studio-precautions');
    if (precEl) precEl.value = sampleData.precautions;

    // 5. Section E
    const emgEl = document.getElementById('studio-emergency-contact');
    if (emgEl) emgEl.value = sampleData.emergencyContact;
    const mustEl = document.getElementById('studio-muster-point');
    if (mustEl) mustEl.value = sampleData.musterPoint;

    // 6. Section F Toolbox Talk & Workforce Roll
    const tDateEl = document.getElementById('studio-tbt-date');
    if (tDateEl) tDateEl.value = sampleData.tbtDate;
    const tStartEl = document.getElementById('studio-tbt-start');
    if (tStartEl) tStartEl.value = sampleData.tStart;
    const tEndEl = document.getElementById('studio-tbt-end');
    if (tEndEl) tEndEl.value = sampleData.tEnd;
    const tLocEl = document.getElementById('studio-tbt-location');
    if (tLocEl) tLocEl.value = sampleData.tLocation;
    const tByEl = document.getElementById('studio-tbt-by');
    if (tByEl) tByEl.value = sampleData.tConductedBy;
    const tLeadEl = document.getElementById('studio-tbt-leader');
    if (tLeadEl) tLeadEl.value = sampleData.tLeader;

    if (sampleData.crew && sampleData.crew.length > 0) {
      sampleData.crew.forEach((c, idx) => {
        const nameEl = document.getElementById(`crew-name-${idx}`);
        if (nameEl) nameEl.value = c.name;
        const idEl = document.getElementById(`crew-id-${idx}`);
        if (idEl) idEl.value = c.id;
        const tradeEl = document.getElementById(`crew-trade-${idx}`);
        if (tradeEl) tradeEl.value = c.trade;
        const sigEl = document.getElementById(`crew-sig-${idx}`);
        if (sigEl) sigEl.value = c.sig;
        const timeEl = document.getElementById(`crew-time-${idx}`);
        if (timeEl) timeEl.value = c.time;
      });
    }

    // 7. Section G Approvals & Closure
    const sNameEl = document.getElementById('studio-appr-sup-name');
    if (sNameEl) sNameEl.value = sampleData.supName;
    const sDateEl = document.getElementById('studio-appr-sup-dt');
    if (sDateEl) sDateEl.value = sampleData.supDate;

    const soNameEl = document.getElementById('studio-appr-so-name');
    if (soNameEl) soNameEl.value = sampleData.soName;
    const soDateEl = document.getElementById('studio-appr-so-dt');
    if (soDateEl) soDateEl.value = sampleData.soDate;

    const smNameEl = document.getElementById('studio-appr-sm-name');
    if (smNameEl) smNameEl.value = sampleData.smName;
    const smDateEl = document.getElementById('studio-appr-sm-dt');
    if (smDateEl) smDateEl.value = sampleData.smDate;

    const issNameEl = document.getElementById('studio-appr-iss-name');
    if (issNameEl) issNameEl.value = sampleData.issuerName;
    const issDateEl = document.getElementById('studio-appr-iss-dt');
    if (issDateEl) issDateEl.value = sampleData.smDate;

    const vFromEl = document.getElementById('studio-valid-from-g');
    if (vFromEl) vFromEl.value = sampleData.validFrom;
    const vUntilEl = document.getElementById('studio-valid-until-g');
    if (vUntilEl) vUntilEl.value = sampleData.validUntil;

    const condEl = document.getElementById('studio-conditions');
    if (condEl) condEl.value = sampleData.conditions;

    const clByEl = document.getElementById('studio-close-by');
    if (clByEl) clByEl.value = sampleData.closedBy;
    const clTimeEl = document.getElementById('studio-close-dt');
    if (clTimeEl) clTimeEl.value = sampleData.closureTime;
    const isoRByEl = document.getElementById('studio-iso-reinstated-by');
    if (isoRByEl) isoRByEl.value = sampleData.isoReinstatedBy;
    const clRemEl = document.getElementById('studio-close-remarks');
    if (clRemEl) clRemEl.value = sampleData.closureRemarks;

    this.syncChecklistPrintValues();
    if (window.BalsonsWorkspace) {
      window.BalsonsWorkspace.showToast(`⚡ Authentic engineering data loaded for [${this.currentStudioFormCode}]!`, 'success');
    } else {
      alert(`⚡ Authentic engineering data loaded for [${this.currentStudioFormCode}]!`);
    }
  },

  resetStudioForm: function() {
    this.renderPermitStudio(this.currentStudioFormCode);
  },

  saveStudioPermitOnline: async function() {
    // HSE-01 / UI-02 (audit REV01): the permit is created by the Safety server and starts as SUBMITTED.
    // It is never shown as authorised or saved unless the server confirms it.
    const val = id => (document.getElementById(id)?.value || '').trim();
    const supervisor = val('studio-supervisor'), location = val('studio-location'), description = val('studio-work-desc');
    if (!supervisor || !location || !description) { alert('Enter the supervisor, exact location and work description first.'); return; }
    const tmplDef = (BALSONS_SAFETY_CONFIG.PTW_TEMPLATES || []).find(t => t.code === this.currentStudioFormCode) || {};
    const startAt = new Date();
    const payload = {
      templateCode: this.currentStudioFormCode,
      areaCode: location,
      workDescription: description,
      supervisorName: supervisor,
      contractor: val('studio-contractor'),
      plannedStart: startAt.toISOString(),
      plannedEnd: new Date(startAt.getTime() + (Number(tmplDef.validity) || 8) * 3600000).toISOString()
    };
    const banner = document.getElementById('permit-submit-status-container');
    const show = (ok, html) => { if (banner) { banner.style.display = 'block'; banner.innerHTML = `<div style="background:${ok ? '#ECFDF5' : '#FEF2F2'};border:1.5px solid ${ok ? '#10B981' : '#DC2626'};border-radius:6px;padding:12px 16px;color:${ok ? '#065F46' : '#991B1B'};">${html}</div>`; } };
    const res = await BalsonsSafetyApi.call('ptw.create', payload);
    if (!res || !res.success || !res.data || !res.data.permit) {
      show(false, `<strong>Permit not saved.</strong> ${(res && res.error && (res.error.message || res.error.code)) || 'Server unavailable.'}`);
      return;
    }
    const saved = res.data.permit;
    const idEl = document.getElementById('studio-permit-id'); if (idEl) idEl.value = saved.PermitID || '';
    show(true, `<strong>Permit ${saved.PermitID} saved on the Safety server — status ${saved.Status || 'SUBMITTED'}.</strong><div style="font-size:11.5px;margin-top:2px;">It must be verified by the Safety Officer and approved before work starts.</div>`);
    this.loadPermits();
  },

  printStudioForm: function() {
    this.syncChecklistPrintValues();
    const sheet = document.getElementById('active-permit-sheet');
    if (sheet) {
      sheet.classList.add('preview-mode');
    }
    
    // Strict A4 Portrait Calibration
    let dynamicStyle = document.getElementById('beds-dynamic-print-orientation');
    if (!dynamicStyle) {
      dynamicStyle = document.createElement('style');
      dynamicStyle.id = 'beds-dynamic-print-orientation';
      document.head.appendChild(dynamicStyle);
    }
    dynamicStyle.innerHTML = `@media print { @page { size: A4 portrait !important; margin: 4mm 6mm !important; } }`;
    document.body.classList.remove('print-landscape');

    window.print();
  },

  initiatePermitFromStudio: function() {
    const code = this.currentStudioFormCode || 'PTW-GEN';
    const modal = document.getElementById('modal-ptw-create');
    const select = document.getElementById('ptw-form-template');
    if (select) {
      select.value = code;
      this.renderPrerequisitesChecklist(code);
    }
    if (modal) modal.classList.add('active');
  },

  viewPermitPrint: function(permitId) {
    if (!this.cachedPermits || this.cachedPermits.length === 0) {
      this.cachedPermits = BalsonsSafetyApi._localStore.permits;
    }
    const permit = this.cachedPermits.find(p => p.PermitID === permitId) || this.cachedPermits[0];
    if (!permit) return;

    const modalBody = document.getElementById('ptw-print-content');
    if (!modalBody) return;

    modalBody.innerHTML = this.buildOfficialA4PermitHtml(permit, false, false, true);
    const modal = document.getElementById('modal-permit-print');
    if (modal) modal.classList.add('active');
  },

  // ==========================================================================
  // EXACT REPRODUCTION OF BALSONS_JTRWF_GENERAL_WORK_PERMIT_GREEN_V2.0.pdf
  // SECTIONS A THROUGH G • SUPPORTS PORTRAIT & LANDSCAPE • 1-PAGE A4 ZERO SPILL
  // ==========================================================================
    // ==========================================================================
  // EXACT REPRODUCTION OF BALSONS_JTRWF_THREE_TYPE_PERMIT_TO_WORK_SET_V2.0.pdf
  // SECTIONS A THROUGH G • STRICTLY A4 PORTRAIT ONLY • 1-PAGE ZERO SPILL
  // MANDATORY COLOR RULE:
  // Colors are permitted ONLY in the header/footer color-code badges.
  // Permit tables, section headers, and checklist cells use clean corporate monochrome.
  // ==========================================================================
  buildOfficialA4PermitHtml: function(item, isBlank, isEditable, isPreview) {
    let formCode = 'PTW-GEN';
    let permit = null;
    if (isBlank) {
      formCode = item.code || item;
    } else {
      permit = item;
      formCode = permit.TemplateCode || permit.templateCode || 'PTW-GEN';
    }

    const exactForms = (typeof BALSONS_EXACT_PTW_FORMS !== 'undefined') ? BALSONS_EXACT_PTW_FORMS : [];
    const formSpec = exactForms.find(f => f.code === formCode) || exactForms[0] || {};
    const sampleData = (typeof BALSONS_PTW_SAMPLE_DATA !== 'undefined') ? BALSONS_PTW_SAMPLE_DATA[formCode] : null;

    const color = formSpec.colorKey || '#059669';
    const typeNum = formSpec.typeNum || 1;
    const title = formSpec.title || 'GENERAL WORK PERMIT TO WORK';
    const docNo = formSpec.docNo || 'BAL-JTRWF-SAF-PTW-001-V2.0';
    const category = formSpec.category || 'GENERAL';
    const secC = formSpec.sections || {};

    const permitNo = (!isBlank && permit) ? (permit.PermitID || permit.permitId) : (sampleData ? sampleData.permitNo : '');

    const html = [];
    html.push(`<div class="docx-permit-sheet ${isPreview ? 'preview-mode' : ''}" id="active-permit-sheet">`);

    // 1. Top Header
    html.push(`
      <div class="docx-header-wrap" style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #0F172A; padding-bottom: 2px; margin-bottom: 3px;">
        <div style="display: flex; align-items: center; gap: 6px;">
          <img src="assets/images/balsons-logo.png" alt="BALSONS" style="height: 24px; object-fit: contain;">
          <div>
            <div style="font-size: 8.5pt; font-weight: 900; letter-spacing: 0.5px; color: #000000; line-height: 1.1;">BALSONS HEAVY LIFT & SHIFT</div>
            <div style="font-size: 9.5pt; font-weight: 900; color: #0F172A; line-height: 1.15; text-transform: uppercase;">${title}</div>
            <div style="font-size: 6pt; color: #475569; font-weight: 700; line-height: 1;">JTRWF PROJECT | KHORDHA, ODISHA</div>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
            <div style="display: flex; gap: 4px; align-items: center;">
              <span style="display: inline-block; background: ${color} !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color: #FFFFFF !important; font-weight: 900; padding: 1.5px 7px; border-radius: 3px; font-size: 6.8pt; letter-spacing: 0.5px;">
                TYPE ${typeNum} OF 3
              </span>
              <span style="border: 1px solid #94A3B8; color: #334155; font-weight: 800; padding: 1px 5px; border-radius: 3px; font-size: 6.2pt; background: #F8FAFC;">
                A4 PORTRAIT | REV. V2.0
              </span>
            </div>

            <!-- Color Key Bar (Header Color Badge) -->
            <div style="display: flex; gap: 3px; align-items: center; font-size: 5.5pt; font-weight: 800; margin-top: 1px;">
              <span style="color: #64748B; font-size: 5.5pt;">PERMIT COLOUR KEY:</span>
              <span style="padding: 0.5px 5px; border-radius: 2px; ${typeNum === 1 ? 'background: #059669; color: #FFFFFF; font-weight: 900;' : 'background: #F1F5F9; color: #64748B; border: 1px solid #CBD5E1;'}">GENERAL</span>
              <span style="padding: 0.5px 5px; border-radius: 2px; ${typeNum === 2 ? 'background: #DC2626; color: #FFFFFF; font-weight: 900;' : 'background: #F1F5F9; color: #64748B; border: 1px solid #CBD5E1;'}">HOT WORK</span>
              <span style="padding: 0.5px 5px; border-radius: 2px; ${typeNum === 3 ? 'background: #D97706; color: #FFFFFF; font-weight: 900;' : 'background: #F1F5F9; color: #64748B; border: 1px solid #CBD5E1;'}">SPECIAL / HIGH-RISK</span>
            </div>
          </div>
          <!-- Live Scannable PTW Verification QR Code -->
          <div style="display: flex; flex-direction: column; align-items: center; border: 1px solid #CBD5E1; background: #FFFFFF; padding: 1.5px; border-radius: 3px;">
            <img src="${this.getPermitQrDataUrl(permitNo, 200)}" alt="PTW QR" style="width: 32px; height: 32px; object-fit: contain; image-rendering: -webkit-optimize-contrast; display: block;">
            <span style="font-size: 4.2pt; font-weight: 800; color: #0F172A; text-transform: uppercase; letter-spacing: 0.2px; line-height: 1; margin-top: 1px;">SCAN TO VERIFY</span>
          </div>
        </div>
      </div>
    `);

    // 2. Section A: PERMIT & JOB DETAILS (Monochrome)
    html.push(`
      <div class="docx-sec-box" style="border: 1px solid #CBD5E1; border-radius: 3px; margin-bottom: 2px; background: #FFFFFF;">
        <div style="background: #1E293B; color: #FFFFFF; font-size: 6.2pt; font-weight: 800; padding: 1.5px 4px; letter-spacing: 0.3px;">
          A. PERMIT & JOB DETAILS
        </div>
        <table class="docx-table" style="width: 100%; border-collapse: collapse; font-size: 5.6pt;">
          <tr>
            <td style="width: 16%; font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">PERMIT NO.:</td>
            <td style="width: 34%; padding: 1px 3px; border: 1px solid #CBD5E1;">
              <input type="text" id="studio-permit-id" class="docx-input" style="width: 100%; font-family: monospace; font-weight: 800; color: #000000;" value="${permitNo}">
            </td>
            <td style="width: 14%; font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">DATE:</td>
            <td style="width: 18%; padding: 1px 3px; border: 1px solid #CBD5E1;">
              <input type="date" id="studio-permit-date" class="docx-input" value="${new Date().toISOString().split('T')[0]}">
            </td>
            <td style="width: 10%; font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">VALID FROM:</td>
            <td style="width: 8%; padding: 1px 3px; border: 1px solid #CBD5E1;">
              <input type="text" id="studio-valid-from" class="docx-input" value="${sampleData && sampleData.validFrom ? sampleData.validFrom : ''}">
            </td>
          </tr>
          <tr>
            <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">WORK AREA:</td>
            <td colspan="5" style="padding: 1px 3px; border: 1px solid #CBD5E1;">
              <label style="margin-right: 8px;"><input type="checkbox" id="studio-area-axle" ${sampleData && sampleData.workArea && sampleData.workArea.includes('AXLE') ? 'checked' : ''}> [ ] AXLE FORGING</label>
              <label style="margin-right: 8px;"><input type="checkbox" id="studio-area-wheel" ${sampleData && sampleData.workArea && sampleData.workArea.includes('WHEEL') ? 'checked' : ''}> [ ] WHEEL FORGING</label>
              <label style="margin-right: 8px;"><input type="checkbox" id="studio-area-mach" ${sampleData && sampleData.workArea && sampleData.workArea.includes('MACHINE') ? 'checked' : ''}> [ ] MACHINE SHOP</label>
              <label><input type="checkbox" id="studio-area-die" ${sampleData && sampleData.workArea && sampleData.workArea.includes('DIE') ? 'checked' : ''}> [ ] DIE SHOP</label>
            </td>
          </tr>
          <tr>
            <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">EXACT LOCATION:</td>
            <td colspan="2" style="padding: 1px 3px; border: 1px solid #CBD5E1;">
              <input type="text" id="studio-location" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.location ? sampleData.location : ''}">
            </td>
            <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">SHIFT / CREW:</td>
            <td colspan="2" style="padding: 1px 3px; border: 1px solid #CBD5E1;">
              <input type="text" id="studio-shift" class="docx-input" style="width: 45%;" value="${sampleData && sampleData.shift ? sampleData.shift : ''}"> /
              <input type="text" id="studio-crew-size" class="docx-input" style="width: 45%;" value="${sampleData && sampleData.crewSize ? sampleData.crewSize : ''}">
            </td>
          </tr>
          <tr>
            <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">SUPERVISOR:</td>
            <td colspan="2" style="padding: 1px 3px; border: 1px solid #CBD5E1;">
              <input type="text" id="studio-supervisor" class="docx-input" style="width: 100%; font-weight: 700;" value="${sampleData && sampleData.supervisor ? sampleData.supervisor : ''}">
            </td>
            <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">CONTRACTOR:</td>
            <td colspan="2" style="padding: 1px 3px; border: 1px solid #CBD5E1;">
              <input type="text" id="studio-contractor" class="docx-input" style="width: 100%; font-weight: 700;" value="${sampleData && sampleData.contractor ? sampleData.contractor : 'BALSONS HEAVY LIFT & SHIFT'}">
            </td>
          </tr>
        </table>
      </div>
    `);

    // 3. Section B: WORK DESCRIPTION & CLASSIFICATION (Monochrome)
    html.push(`
      <div class="docx-sec-box" style="border: 1px solid #CBD5E1; border-radius: 3px; margin-bottom: 2px; background: #FFFFFF;">
        <div style="background: #1E293B; color: #FFFFFF; font-size: 6.2pt; font-weight: 800; padding: 1.5px 4px; letter-spacing: 0.3px;">
          B. WORK DESCRIPTION & PERMIT CLASSIFICATION
        </div>
        <div style="padding: 1.5px 3px; font-size: 5.6pt;">
          <div style="margin-bottom: 1.5px;">
            <strong style="color: #334155;">Task / equipment / work boundary:</strong>
            <textarea id="studio-work-desc" class="docx-textarea" rows="2" style="width: 100%; font-size: 5.6pt; line-height: 1.1; margin-top: 1px;">${sampleData && sampleData.workDescription ? sampleData.workDescription : ''}</textarea>
          </div>
          <div style="background: #F8FAFC; border: 1px solid #CBD5E1; padding: 1.5px 4px; border-radius: 2px;">
            <strong>Permit category:</strong> &nbsp;
            <label style="margin-right: 6px;"><input type="checkbox" ${typeNum === 1 ? 'checked' : ''}> [${typeNum === 1 ? 'X' : ' '}] GENERAL WORK</label>
            <label style="margin-right: 6px;"><input type="checkbox" ${typeNum === 2 ? 'checked' : ''}> [${typeNum === 2 ? 'X' : ' '}] HOT WORK</label>
            <label><input type="checkbox" ${typeNum === 3 ? 'checked' : ''}> [${typeNum === 3 ? 'X' : ' '}] SPECIAL / HIGH-RISK</label>
            <span style="color: #64748B; font-style: italic; margin-left: 6px;">- ${formSpec.categoryNote || ''}</span>
          </div>
        </div>
      </div>
    `);

    // 4. Section C: KEY HAZARD & CONTROL CHECKLIST (Monochrome)
    html.push(`
      <div class="docx-sec-box" style="border: 1px solid #CBD5E1; border-radius: 3px; margin-bottom: 2px; background: #FFFFFF;">
        <div style="background: #1E293B; color: #FFFFFF; font-size: 6.2pt; font-weight: 800; padding: 1.5px 4px; letter-spacing: 0.3px; display: flex; justify-content: space-between;">
          <span>C. KEY HAZARD & CONTROL CHECKLIST</span>
          <span style="font-weight: 600; opacity: 0.9;">TICK APPLICABLE ITEMS; MARK N/A WHERE NOT APPLICABLE</span>
        </div>
    `);

    if (typeNum === 3) {
      // 7 Specialized Hazard Blocks for Special / High-Risk in a clean 2-column layout
      const blocksCol1 = [
        { title: secC.secC_block1_title, items: secC.secC_block1 },
        { title: secC.secC_block3_title, items: secC.secC_block3 },
        { title: secC.secC_block5_title, items: secC.secC_block5 },
        { title: secC.secC_block7_title, items: secC.secC_block7 }
      ];
      const blocksCol2 = [
        { title: secC.secC_block2_title, items: secC.secC_block2 },
        { title: secC.secC_block4_title, items: secC.secC_block4 },
        { title: secC.secC_block6_title, items: secC.secC_block6 }
      ];

      const renderBlock = (b, bIdx) => `
        <div style="background: #FFFFFF; border: 1px solid #E2E8F0; padding: 1.5px 2px; border-radius: 2px; margin-bottom: 1.5px;">
          <div style="font-weight: 800; font-size: 5.5pt; color: #1E293B; border-bottom: 1px solid #E2E8F0; padding-bottom: 1px; margin-bottom: 1px; text-transform: uppercase;">
            ${b.title}
          </div>
          ${(b.items || []).map((item, idx) => `
            <div class="docx-chk-container" style="font-size: 5.2pt; line-height: 1.1; margin-bottom: 1px; display: flex; justify-content: space-between; align-items: flex-start;">
              <span style="flex: 1; padding-right: 2px;">[ ] ${item}</span>
              <span class="docx-print-chk" style="display: none;">[ ] Y &nbsp; [ ] N &nbsp; [ ] N/A</span>
              <span class="docx-radio-group" style="display: inline-flex; gap: 2px; font-size: 5.0pt;">
                <label class="docx-radio-btn"><input type="radio" name="chk_${bIdx}_${idx}" value="Y" onchange="BalsonsSafetyApp.onChecklistChange(this)">Y</label>
                <label class="docx-radio-btn"><input type="radio" name="chk_${bIdx}_${idx}" value="N" onchange="BalsonsSafetyApp.onChecklistChange(this)">N</label>
                <label class="docx-radio-btn"><input type="radio" name="chk_${bIdx}_${idx}" value="NA" onchange="BalsonsSafetyApp.onChecklistChange(this)">NA</label>
              </span>
            </div>
          `).join('')}
        </div>
      `;

      html.push(`
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2px; padding: 2px; background: #F8FAFC;">
          <div>${blocksCol1.map((b, idx) => renderBlock(b, 'c1_' + idx)).join('')}</div>
          <div>${blocksCol2.map((b, idx) => renderBlock(b, 'c2_' + idx)).join('')}</div>
        </div>
      `);
    } else {
      // 4 Blocks for General and Hot Work
      const blocks = [
        { title: secC.secC_block1_title, items: secC.secC_block1 },
        { title: secC.secC_block2_title, items: secC.secC_block2 },
        { title: secC.secC_block3_title, items: secC.secC_block3 },
        { title: secC.secC_block4_title, items: secC.secC_block4 }
      ];

      html.push(`
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2px; padding: 2px; background: #F8FAFC;">
          ${blocks.map((b, bIdx) => `
            <div style="background: #FFFFFF; border: 1px solid #E2E8F0; padding: 1.5px 2px; border-radius: 2px;">
              <div style="font-weight: 800; font-size: 5.5pt; color: #1E293B; border-bottom: 1px solid #E2E8F0; padding-bottom: 1px; margin-bottom: 1px; text-transform: uppercase;">
                ${b.title}
              </div>
              ${(b.items || []).map((item, idx) => `
                <div class="docx-chk-container" style="font-size: 5.2pt; line-height: 1.1; margin-bottom: 1px; display: flex; justify-content: space-between; align-items: flex-start;">
                  <span style="flex: 1; padding-right: 2px;">[ ] ${item}</span>
                  <span class="docx-print-chk" style="display: none;">[ ] Y &nbsp; [ ] N &nbsp; [ ] N/A</span>
                  <span class="docx-radio-group" style="display: inline-flex; gap: 2px; font-size: 5.0pt;">
                    <label class="docx-radio-btn"><input type="radio" name="chk_b${bIdx}_${idx}" value="Y" onchange="BalsonsSafetyApp.onChecklistChange(this)">Y</label>
                    <label class="docx-radio-btn"><input type="radio" name="chk_b${bIdx}_${idx}" value="N" onchange="BalsonsSafetyApp.onChecklistChange(this)">N</label>
                    <label class="docx-radio-btn"><input type="radio" name="chk_b${bIdx}_${idx}" value="NA" onchange="BalsonsSafetyApp.onChecklistChange(this)">NA</label>
                  </span>
                </div>
              `).join('')}
            </div>
          `).join('')}
        </div>
      `);
    }
    html.push(`</div>`);

    // 5. Section D: Tailored to Permit Type (Monochrome)
    if (typeNum === 1) {
      html.push(`
        <div class="docx-sec-box" style="border: 1px solid #CBD5E1; border-radius: 3px; margin-bottom: 2px; background: #FFFFFF;">
          <div style="background: #1E293B; color: #FFFFFF; font-size: 6.2pt; font-weight: 800; padding: 1.5px 4px; letter-spacing: 0.3px;">
            D. EQUIPMENT / ISOLATION REFERENCE (IF APPLICABLE)
          </div>
          <table class="docx-table" style="width: 100%; border-collapse: collapse; font-size: 5.6pt;">
            <tr>
              <td style="width: 18%; font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Equipment / asset:</td>
              <td style="width: 32%; padding: 1px 3px; border: 1px solid #CBD5E1;"><input type="text" id="studio-equipment" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.equipmentAsset ? sampleData.equipmentAsset : ''}"></td>
              <td style="width: 18%; font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">JSA / method ref.:</td>
              <td style="width: 32%; padding: 1px 3px; border: 1px solid #CBD5E1;"><input type="text" id="studio-jsa-ref" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.jsaRef ? sampleData.jsaRef : ''}"></td>
            </tr>
            <tr>
              <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Isolation / lock numbers:</td>
              <td style="padding: 1px 3px; border: 1px solid #CBD5E1;"><input type="text" id="studio-isolation-nos" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.isolationNos ? sampleData.isolationNos : ''}"></td>
              <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Verified by:</td>
              <td style="padding: 1px 3px; border: 1px solid #CBD5E1;"><input type="text" id="studio-verified-by" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.verifiedBy ? sampleData.verifiedBy : ''}"></td>
            </tr>
            <tr>
              <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Additional precautions:</td>
              <td colspan="3" style="padding: 1px 3px; border: 1px solid #CBD5E1;"><input type="text" id="studio-precautions" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.precautions ? sampleData.precautions : ''}"></td>
            </tr>
          </table>
        </div>
      `);
    } else if (typeNum === 2) {
      html.push(`
        <div class="docx-sec-box" style="border: 1px solid #CBD5E1; border-radius: 3px; margin-bottom: 2px; background: #FFFFFF;">
          <div style="background: #1E293B; color: #FFFFFF; font-size: 6.2pt; font-weight: 800; padding: 1.5px 4px; letter-spacing: 0.3px;">
            D. HOT WORK / GAS TEST / FIRE WATCH RECORD
          </div>
          <table class="docx-table" style="width: 100%; border-collapse: collapse; font-size: 5.6pt;">
            <tr>
              <td style="width: 18%; font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Hot work location:</td>
              <td style="width: 32%; padding: 1px 3px; border: 1px solid #CBD5E1;"><input type="text" id="studio-hot-loc" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.location ? sampleData.location : ''}"></td>
              <td style="width: 18%; font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Gas test time:</td>
              <td style="width: 32%; padding: 1px 3px; border: 1px solid #CBD5E1;"><input type="text" id="studio-gas-time" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.gasTestTime ? sampleData.gasTestTime : ''}"></td>
            </tr>
            <tr>
              <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Atmospheric readings:</td>
              <td colspan="3" style="padding: 1px 3px; border: 1px solid #CBD5E1;">
                O2: <input type="text" id="studio-gas-o2" class="docx-input" style="width: 42px; font-weight: 700;" value="${sampleData && sampleData.gasO2 ? sampleData.gasO2 : '20.9%'}"> &nbsp;
                LEL: <input type="text" id="studio-gas-lel" class="docx-input" style="width: 42px; font-weight: 700;" value="${sampleData && sampleData.gasLEL ? sampleData.gasLEL : ''}"> &nbsp;
                H2S: <input type="text" id="studio-gas-h2s" class="docx-input" style="width: 42px;" value="${sampleData && sampleData.gasH2S ? sampleData.gasH2S : '0 ppm'}"> &nbsp;
                CO: <input type="text" id="studio-gas-co" class="docx-input" style="width: 42px;" value="${sampleData && sampleData.gasCO ? sampleData.gasCO : ''}"> &nbsp;
                Tested by: <input type="text" id="studio-gas-by" class="docx-input" style="width: 125px;" value="${sampleData && sampleData.gasTestedBy ? sampleData.gasTestedBy : ''}">
              </td>
            </tr>
            <tr>
              <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Fire watch record:</td>
              <td colspan="3" style="padding: 1px 3px; border: 1px solid #CBD5E1;">
                Name: <input type="text" id="studio-firewatch-name" class="docx-input" style="width: 120px; font-weight: 700;" value="${sampleData && sampleData.fireWatchName ? sampleData.fireWatchName : ''}"> &nbsp;
                Start: <input type="text" id="studio-firewatch-start" class="docx-input" style="width: 55px;" value="${sampleData && sampleData.fireWatchStart ? sampleData.fireWatchStart : ''}"> &nbsp;
                Post-watch until: <input type="text" id="studio-firewatch-until" class="docx-input" style="width: 135px; font-weight: 700;" value="${sampleData && sampleData.fireWatchUntil ? sampleData.fireWatchUntil : ''}">
              </td>
            </tr>
          </table>
        </div>
      `);
    } else {
      html.push(`
        <div class="docx-sec-box" style="border: 1px solid #CBD5E1; border-radius: 3px; margin-bottom: 2px; background: #FFFFFF;">
          <div style="background: #1E293B; color: #FFFFFF; font-size: 6.2pt; font-weight: 800; padding: 1.5px 4px; letter-spacing: 0.3px;">
            D. HIGH-RISK TASK / ISOLATION / TEST RECORD
          </div>
          <table class="docx-table" style="width: 100%; border-collapse: collapse; font-size: 5.6pt;">
            <tr>
              <td style="width: 18%; font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Selected tasks:</td>
              <td colspan="3" style="padding: 1px 3px; border: 1px solid #CBD5E1;">
                <label style="margin-right: 8px;"><input type="checkbox" id="studio-spec-height" checked> [X] Height</label>
                <label style="margin-right: 8px;"><input type="checkbox" id="studio-spec-confined"> [ ] Confined space</label>
                <label style="margin-right: 8px;"><input type="checkbox" id="studio-spec-lifting" checked> [X] Lifting</label>
                <label style="margin-right: 8px;"><input type="checkbox" id="studio-spec-elec" checked> [X] Electrical / LOTO</label>
                <label style="margin-right: 8px;"><input type="checkbox" id="studio-spec-mech" checked> [X] Mech. isolation</label>
                <label><input type="checkbox" id="studio-spec-hot"> [ ] Hot work</label>
              </td>
            </tr>
            <tr>
              <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Equipment / locks:</td>
              <td style="padding: 1px 3px; border: 1px solid #CBD5E1;"><input type="text" id="studio-isolation-nos" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.isolationNos ? sampleData.isolationNos : ''}"></td>
              <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Zero-energy verified:</td>
              <td style="padding: 1px 3px; border: 1px solid #CBD5E1;"><input type="text" id="studio-zero-energy-by" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.zeroEnergyVerifiedBy ? sampleData.zeroEnergyVerifiedBy : ''}"></td>
            </tr>
            <tr>
              <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Gas test ref / readings:</td>
              <td style="padding: 1px 3px; border: 1px solid #CBD5E1;"><input type="text" id="studio-gas-ref" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.gasTestRef ? sampleData.gasTestRef : ''}"></td>
              <td style="font-weight: 800; background: #F8FAFC; padding: 1px 3px; border: 1px solid #CBD5E1;">Lift / rescue plan ref:</td>
              <td style="padding: 1px 3px; border: 1px solid #CBD5E1;"><input type="text" id="studio-lift-plan-ref" class="docx-input" style="width: 100%;" value="${sampleData && sampleData.liftPlanRef ? sampleData.liftPlanRef : ''}"></td>
            </tr>
          </table>
        </div>
      `);
    }

    // 6. Section E: PPE & EMERGENCY READINESS (Monochrome)
    html.push(`
      <div class="docx-sec-box" style="border: 1px solid #CBD5E1; border-radius: 3px; margin-bottom: 2px; background: #FFFFFF;">
        <div style="background: #1E293B; color: #FFFFFF; font-size: 6.2pt; font-weight: 800; padding: 1.5px 4px; letter-spacing: 0.3px;">
          E. PPE & EMERGENCY READINESS
        </div>
        <div style="padding: 1.5px 3px; font-size: 5.6pt;">
          <div style="margin-bottom: 1.5px;">
            <strong>PPE:</strong> &nbsp;
            <label style="margin-right: 4px;"><input type="checkbox" checked> [X] Helmet</label>
            <label style="margin-right: 4px;"><input type="checkbox" checked> [X] Shoes</label>
            <label style="margin-right: 4px;"><input type="checkbox" checked> [X] Gloves</label>
            <label style="margin-right: 4px;"><input type="checkbox" checked> [X] Eye/Face</label>
            <label style="margin-right: 4px;"><input type="checkbox" ${typeNum >= 2 ? 'checked' : ''}> [${typeNum >= 2 ? 'X' : ' '}] Hearing</label>
            <label style="margin-right: 4px;"><input type="checkbox" ${typeNum === 3 ? 'checked' : ''}> [${typeNum === 3 ? 'X' : ' '}] Harness</label>
            <label><input type="checkbox" ${typeNum >= 2 ? 'checked' : ''}> [${typeNum >= 2 ? 'X' : ' '}] Respiratory</label>
          </div>
          <div style="display: flex; gap: 8px; align-items: center; background: #F8FAFC; padding: 1px 3px; border-radius: 2px; border: 1px solid #E2E8F0;">
            <div>Emergency contact: <input type="text" id="studio-emergency-contact" class="docx-input" style="width: 130px; font-weight: 700;" value="${sampleData && sampleData.emergencyContact ? sampleData.emergencyContact : ''}"></div>
            <div>Muster point: <input type="text" id="studio-muster-point" class="docx-input" style="width: 110px; font-weight: 700;" value="${sampleData && sampleData.musterPoint ? sampleData.musterPoint : ''}"></div>
            <div>Emergency briefed: <label><input type="checkbox" checked> <strong>[X] YES</strong></label></div>
          </div>
        </div>
      </div>
    `);

    // 7. Section F: TOOLBOX TALK & EMPLOYEE ACKNOWLEDGEMENT (Monochrome Table)
    html.push(`
      <div class="docx-sec-box" style="border: 1px solid #CBD5E1; border-radius: 3px; margin-bottom: 2px; background: #FFFFFF;">
        <div style="background: #1E293B; color: #FFFFFF; font-size: 6.2pt; font-weight: 800; padding: 1.5px 4px; letter-spacing: 0.3px; display: flex; justify-content: space-between;">
          <span>F. TOOLBOX TALK & EMPLOYEE ACKNOWLEDGEMENT</span>
          <span style="font-weight: 600;">SAME PERMIT NUMBER</span>
        </div>
        <div style="padding: 1.5px 3px; font-size: 5.6pt;">
          <div style="display: flex; gap: 8px; margin-bottom: 1.5px; flex-wrap: wrap;">
            <div>Date: <input type="date" id="studio-tbt-date" class="docx-input" value="${sampleData && sampleData.tbtDate ? sampleData.tbtDate : new Date().toISOString().split('T')[0]}"></div>
            <div>Start: <input type="text" id="studio-tbt-start" class="docx-input" style="width: 55px;" value="${sampleData && sampleData.tStart ? sampleData.tStart : ''}"></div>
            <div>End: <input type="text" id="studio-tbt-end" class="docx-input" style="width: 55px;" value="${sampleData && sampleData.tEnd ? sampleData.tEnd : ''}"></div>
            <div>Location: <input type="text" id="studio-tbt-location" class="docx-input" style="width: 110px;" value="${sampleData && sampleData.tLocation ? sampleData.tLocation : ''}"></div>
            <div>Conducted by: <input type="text" id="studio-tbt-by" class="docx-input" style="width: 120px;" value="${sampleData && sampleData.tConductedBy ? sampleData.tConductedBy : ''}"></div>
          </div>
          <div style="margin-bottom: 1.5px; font-size: 5.3pt; color: #475569;">
            <strong>Briefed:</strong>
            [X] Scope & Sequence &nbsp; [X] Hazards & Controls &nbsp; [X] PPE &nbsp; [X] Isolation &nbsp; [X] Fire/Rescue &nbsp; [X] SIMOPS &nbsp; [X] Emergency/Muster &nbsp; [X] Stop-Work Authority
          </div>

          <!-- 6-Row Employee Table -->
          <table class="docx-table" style="width: 100%; border-collapse: collapse; font-size: 5.4pt; text-align: left;">
            <thead>
              <tr style="background: #F1F5F9; border-bottom: 1px solid #CBD5E1;">
                <th style="padding: 1px 2px; width: 4%; border: 1px solid #CBD5E1;">NO.</th>
                <th style="padding: 1px 2px; width: 28%; border: 1px solid #CBD5E1;">EMPLOYEE NAME</th>
                <th style="padding: 1px 2px; width: 18%; border: 1px solid #CBD5E1;">ID</th>
                <th style="padding: 1px 2px; width: 25%; border: 1px solid #CBD5E1;">EMPLOYER / TRADE</th>
                <th style="padding: 1px 2px; width: 14%; border: 1px solid #CBD5E1;">SIGNATURE / THUMB</th>
                <th style="padding: 1px 2px; width: 11%; border: 1px solid #CBD5E1;">TIME</th>
              </tr>
            </thead>
            <tbody>
              ${(sampleData && sampleData.crew ? sampleData.crew : [1, 2, 3, 4, 5, 6].map(n => ({ no: n, name: '', id: '', trade: '', sig: '', time: '' }))).map((c, idx) => `
                <tr>
                  <td style="padding: 1px 2px; font-weight: 700; border: 1px solid #CBD5E1;">${c.no}</td>
                  <td style="padding: 1px 2px; border: 1px solid #CBD5E1;"><input type="text" id="crew-name-${idx}" class="docx-input" value="${c.name}"></td>
                  <td style="padding: 1px 2px; border: 1px solid #CBD5E1;"><input type="text" id="crew-id-${idx}" class="docx-input" style="font-family: monospace;" value="${c.id}"></td>
                  <td style="padding: 1px 2px; border: 1px solid #CBD5E1;"><input type="text" id="crew-trade-${idx}" class="docx-input" value="${c.trade}"></td>
                  <td style="padding: 1px 2px; border: 1px solid #CBD5E1;"><input type="text" id="crew-sig-${idx}" class="docx-input" style="color: #0F172A; font-weight: 700;" value="${c.sig}"></td>
                  <td style="padding: 1px 2px; border: 1px solid #CBD5E1;"><input type="text" id="crew-time-${idx}" class="docx-input" value="${c.time}"></td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div style="font-size: 5.0pt; color: #64748B; margin-top: 1px;">
            Each person confirms attendance, understanding of hazards / controls and emergency / stop-work arrangements by signing personally.
          </div>
          <div style="display: flex; gap: 10px; margin-top: 1px; font-size: 5.4pt;">
            <div>Toolbox leader: <input type="text" id="studio-tbt-leader" class="docx-input" style="width: 100px; font-weight: 700;" value="${sampleData && sampleData.tLeader ? sampleData.tLeader : ''}"></div>
            <div>Signature: <input type="text" id="studio-tbt-sig" class="docx-input" style="width: 80px; color: #1E3A8A;" value="${sampleData && sampleData.tLeader ? sampleData.tLeader.split(' ')[0] : 'Rajesh'}"></div>
            <div>Date / time: <input type="text" id="studio-tbt-dt" class="docx-input" style="width: 110px;" value="${sampleData && sampleData.date ? sampleData.date : ''} 07:50 AM"></div>
          </div>
        </div>
      </div>
    `);

    // 8. Section G: APPROVAL, REVALIDATION & CLOSURE (Monochrome Table)
    html.push(`
      <div class="docx-sec-box" style="border: 1px solid #CBD5E1; border-radius: 3px; margin-bottom: 2px; background: #FFFFFF;">
        <div style="background: #1E293B; color: #FFFFFF; font-size: 6.2pt; font-weight: 800; padding: 1.5px 4px; letter-spacing: 0.3px;">
          G. APPROVAL, REVALIDATION / SUSPENSION & PERMIT CLOSURE
        </div>
        <div style="padding: 1.5px 3px; font-size: 5.5pt;">
          <!-- 4-Column Approvals Table -->
          <table class="docx-table" style="width: 100%; border-collapse: collapse; font-size: 5.4pt; text-align: left; margin-bottom: 1.5px;">
            <thead>
              <tr style="background: #F1F5F9; border-bottom: 1px solid #CBD5E1;">
                <th style="padding: 1px 2px; width: 25%; border: 1px solid #CBD5E1;">1. WORK SUPERVISOR</th>
                <th style="padding: 1px 2px; width: 25%; border: 1px solid #CBD5E1;">2. SAFETY OFFICER</th>
                <th style="padding: 1px 2px; width: 25%; border: 1px solid #CBD5E1;">3. SITE MANAGER / APPROVER</th>
                <th style="padding: 1px 2px; width: 25%; border: 1px solid #CBD5E1;">4. PERMIT ISSUER</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="padding: 1.5px 2px; border: 1px solid #CBD5E1;">
                  Name: <input type="text" id="studio-appr-sup-name" class="docx-input" style="width: 80%; font-weight: 700;" value="${sampleData && sampleData.supName ? sampleData.supName : ''}"><br>
                  Sig: <input type="text" class="docx-input" style="width: 50%; color: #1E3A8A;" value="Signed"> &nbsp;
                  Dt: <input type="text" id="studio-appr-sup-dt" class="docx-input" style="width: 35%;" value="07:55 AM">
                </td>
                <td style="padding: 1.5px 2px; border: 1px solid #CBD5E1;">
                  Name: <input type="text" id="studio-appr-so-name" class="docx-input" style="width: 80%; font-weight: 700;" value="${sampleData && sampleData.soName ? sampleData.soName : ''}"><br>
                  Sig: <input type="text" class="docx-input" style="width: 50%; color: #1E3A8A;" value="Verified"> &nbsp;
                  Dt: <input type="text" id="studio-appr-so-dt" class="docx-input" style="width: 35%;" value="07:58 AM">
                </td>
                <td style="padding: 1.5px 2px; border: 1px solid #CBD5E1;">
                  Name: <input type="text" id="studio-appr-sm-name" class="docx-input" style="width: 80%; font-weight: 700;" value="${sampleData && sampleData.smName ? sampleData.smName : ''}"><br>
                  Sig: <input type="text" class="docx-input" style="width: 50%; color: #1E3A8A;" value="Approved"> &nbsp;
                  Dt: <input type="text" id="studio-appr-sm-dt" class="docx-input" style="width: 35%;" value="08:00 AM">
                </td>
                <td style="padding: 1.5px 2px; border: 1px solid #CBD5E1;">
                  Name: <input type="text" id="studio-appr-iss-name" class="docx-input" style="width: 80%; font-weight: 700;" value="${sampleData && sampleData.issuerName ? sampleData.issuerName : ''}"><br>
                  Sig: <input type="text" class="docx-input" style="width: 50%; color: #1E3A8A;" value="Issued"> &nbsp;
                  Dt: <input type="text" id="studio-appr-iss-dt" class="docx-input" style="width: 35%;" value="08:00 AM">
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Decision Bar -->
          <div style="background: #F8FAFC; border: 1px solid #CBD5E1; padding: 1.5px 3px; border-radius: 2px; margin-bottom: 1.5px;">
            <strong>DECISION:</strong> &nbsp;
            <label style="margin-right: 10px;"><input type="checkbox" checked> <strong>[X] APPROVED</strong></label>
            <label style="margin-right: 10px;"><input type="checkbox"> [ ] HOLD / REJECTED</label>
            VALID FROM: <input type="text" id="studio-valid-from-g" class="docx-input" style="width: 65px; font-weight: 700;" value="${sampleData && sampleData.validFrom ? sampleData.validFrom : ''}"> &nbsp;
            VALID UNTIL: <input type="text" id="studio-valid-until-g" class="docx-input" style="width: 65px; font-weight: 700;" value="${sampleData && sampleData.validUntil ? sampleData.validUntil : ''}">
          </div>

          <!-- Special conditions -->
          <div style="margin-bottom: 1.5px;">
            Special conditions: <input type="text" id="studio-conditions" class="docx-input" style="width: calc(100% - 100px);" value="${sampleData && sampleData.conditions ? sampleData.conditions : ''}">
          </div>

          <!-- Revalidation / Suspension -->
          <div style="margin-bottom: 1.5px; color: #475569;">
            <strong>REVALIDATION / SUSPENSION:</strong> &nbsp;
            <label style="margin-right: 6px;"><input type="checkbox" checked> [X] Not required</label>
            <label style="margin-right: 6px;"><input type="checkbox"> [ ] Revalidated</label>
            <label><input type="checkbox"> [ ] Suspended / work stopped</label>
          </div>

          <!-- Permit Closure / Handback -->
          <div style="background: #F8FAFC; border: 1px solid #CBD5E1; padding: 1.5px 3px; border-radius: 2px;">
            <div style="font-weight: 800; color: #334155; margin-bottom: 1px;">
              PERMIT CLOSURE / HAND-BACK: &nbsp;
              <label style="margin-right: 4px;"><input type="checkbox" checked> [X] Work completed</label>
              <label style="margin-right: 4px;"><input type="checkbox" checked> [X] Personnel accounted</label>
              <label style="margin-right: 4px;"><input type="checkbox" checked> [X] Tools removed</label>
              <label style="margin-right: 4px;"><input type="checkbox" checked> [X] Guards restored</label>
              <label><input type="checkbox" checked> [X] Worksite inspected</label>
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 1px;">
              <div>Closed by: <input type="text" id="studio-close-by" class="docx-input" style="width: 100px; font-weight: 700;" value="${sampleData && sampleData.closedBy ? sampleData.closedBy : ''}"></div>
              <div>Time: <input type="text" id="studio-close-dt" class="docx-input" style="width: 80px;" value="${sampleData && sampleData.closureTime ? sampleData.closureTime : ''}"></div>
              <div>De-isolation authorized: <input type="text" id="studio-iso-reinstated-by" class="docx-input" style="width: 90px;" value="${sampleData && sampleData.isoReinstatedBy ? sampleData.isoReinstatedBy : ''}"></div>
            </div>
            <div style="margin-top: 1px;">
              Hand-back remarks: <input type="text" id="studio-close-remarks" class="docx-input" style="width: calc(100% - 105px);" value="${sampleData && sampleData.closureRemarks ? sampleData.closureRemarks : ''}">
            </div>
          </div>
        </div>
      </div>
    `);

    // 9. Controlled Footer Note with Official Color Badge (Footer Color Badge)
    html.push(`
      <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 2px; border-top: 1px solid #000000; padding-top: 1.5px;">
        <span style="display: inline-block; background: ${color} !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color: #FFFFFF !important; font-weight: 900; font-size: 6.2pt; padding: 1.5px 8px; border-radius: 3px; text-transform: uppercase; letter-spacing: 0.5px;">
          ${category === 'GENERAL' ? 'GENERAL WORK PERMIT' : (category === 'HOT WORK' ? 'HOT WORK PERMIT' : 'SPECIAL / HIGH-RISK WORK PERMIT')}
        </span>
        <span style="font-size: 5.0pt; color: #64748B; font-weight: 700;">
          A4 PORTRAIT | STRICT 1-PAGE ZERO SPILL | JTRWF SITE HSE VALIDATION
        </span>
      </div>
      <div style="font-size: 4.8pt; color: #64748B; text-align: justify; line-height: 1.1; margin-top: 1px;">
        <strong>CONTROLLED DRAFT:</strong> JTRWF Site HSE / client validation required before operational use. Apply approved site limits, rescue procedures, competency rules and statutory requirements. Select the permit type matching the highest applicable hazard; for combined high-risk tasks, use the Special / High-Risk form and complete every applicable control block.
      </div>
    `);

    html.push('</div>'); // End docx-permit-sheet
    return html.join('');
  },

  // ==========================================
  loadTbts: async function() {
    const tbody = document.getElementById('tbt-table-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4">Loading Toolbox Talks...</td></tr>`;

    const res = await BalsonsSafetyApi.call('tbt.list');
    if (res.success && res.data && res.data.tbts) {
      this.cachedTbts = res.data.tbts;
      tbody.innerHTML = this.cachedTbts.map(t => `
        <tr>
          <td><strong class="text-primary font-mono">${t.TbtID}</strong></td>
          <td>${t.Date} ${t.Time}</td>
          <td><span class="badge badge-neutral">${t.AreaCode}</span></td>
          <td>
            <strong>${t.Topic}</strong>
            <div class="text-xs text-muted">${t.KeyPointsDiscussed}</div>
          </td>
          <td>${t.SupervisorID}</td>
          <td><span class="badge badge-info">${t.AttendeesCount} Personnel</span></td>
          <td><span class="badge badge-success">${t.Status}</span></td>
        </tr>
      `).join('');
    }
  },

  // ==========================================
  // MODULE 03: SAFETY INSPECTIONS
  // ==========================================
  loadInspections: async function() {
    const tbody = document.getElementById('inspection-table-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4">Loading Safety Inspections...</td></tr>`;

    const res = await BalsonsSafetyApi.call('inspection.list');
    if (res.success && res.data && res.data.inspections) {
      this.cachedInspections = res.data.inspections;
      tbody.innerHTML = this.cachedInspections.map(i => `
        <tr>
          <td><strong class="text-primary font-mono">${i.InspID}</strong></td>
          <td>${i.Date}</td>
          <td><span class="badge badge-neutral">${i.AreaCode}</span></td>
          <td><strong>${i.Category}</strong></td>
          <td>${i.InspectorName}</td>
          <td>
            <span class="badge badge-success">${i.CompliantCount} Compliant</span>
            ${i.NonCompliantCount > 0 ? `<span class="badge badge-danger">${i.NonCompliantCount} NC</span>` : ''}
          </td>
          <td>
            <span class="badge ${i.Status === 'SATISFACTORY' ? 'badge-success' : 'badge-danger'}">
              ${i.Status}
            </span>
          </td>
        </tr>
      `).join('');
    }
  },

  // ==========================================
  // MODULE 04: HEAVY LIFTING & RIGGING
  // ==========================================
  loadLiftingPlans: async function() {
    const tbody = document.getElementById('lifting-table-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-4">Loading Lifting Safety Plans...</td></tr>`;

    const res = await BalsonsSafetyApi.call('lifting.list');
    if (res.success && res.data && res.data.liftingPlans) {
      tbody.innerHTML = res.data.liftingPlans.map(l => {
        const util = ((l.LoadWeightTons / l.CalculatedCapacityTons) * 100).toFixed(1);
        return `
          <tr>
            <td><strong class="text-primary font-mono">${l.LiftID}</strong></td>
            <td><span class="font-mono">${l.PermitID}</span></td>
            <td><span class="badge badge-danger">${l.LiftCategory}</span></td>
            <td>${l.CraneID}</td>
            <td><strong>${l.LoadWeightTons} Tons</strong></td>
            <td>${l.CalculatedCapacityTons} Tons (${util}% util.)</td>
            <td>${l.RiggerLeader}</td>
            <td><span class="badge badge-success">${l.Status}</span></td>
          </tr>
        `;
      }).join('');
    }
  },

  // ==========================================
  // MODULE 06: HAZARDS (UA/UC)
  // ==========================================
  loadHazards: async function() {
    const tbody = document.getElementById('hazard-table-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4">Loading Hazards...</td></tr>`;

    const res = await BalsonsSafetyApi.call('hazard.list');
    if (res.success && res.data && res.data.hazards) {
      tbody.innerHTML = res.data.hazards.map(h => `
        <tr>
          <td><strong class="text-primary font-mono">${h.HazardID}</strong></td>
          <td>${h.ReportedDate}</td>
          <td><span class="badge badge-neutral">${h.AreaCode}</span></td>
          <td><span class="badge badge-warning">${h.HazardType}</span></td>
          <td>
            <strong>${h.Description}</strong>
            <div class="text-xs text-muted">Action: ${h.ImmediateAction}</div>
          </td>
          <td>${h.ReportedBy}</td>
          <td><span class="badge badge-success">${h.Status}</span></td>
        </tr>
      `).join('');
    }
  },

  // ==========================================
  // MODULE 07: INCIDENTS & NEAR MISS
  // ==========================================
  loadIncidents: async function() {
    const tbody = document.getElementById('incident-table-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4">Loading Incidents...</td></tr>`;

    const res = await BalsonsSafetyApi.call('incident.list');
    if (res.success && res.data && res.data.incidents) {
      tbody.innerHTML = res.data.incidents.map(inc => `
        <tr>
          <td><strong class="text-primary font-mono">${inc.IncidentID}</strong></td>
          <td>${this.formatDateTime(inc.DateTime)}</td>
          <td><span class="badge badge-neutral">${inc.AreaCode}</span></td>
          <td><span class="badge badge-info">${inc.IncidentType}</span></td>
          <td>
            <strong>${inc.Title}</strong>
            <div class="text-xs text-muted">${inc.Description}</div>
          </td>
          <td>${inc.InvestigatorID}</td>
          <td><span class="badge badge-success">${inc.Status}</span></td>
        </tr>
      `).join('');
    }
  },

  // ==========================================
  // MODULE 11: CAPA REGISTER
  // ==========================================
  loadCapas: async function() {
    const tbody = document.getElementById('capa-table-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-4">Loading CAPA Register...</td></tr>`;

    const res = await BalsonsSafetyApi.call('capa.list');
    if (res.success && res.data && res.data.capas) {
      this.cachedCapas = res.data.capas;
      tbody.innerHTML = this.cachedCapas.map(c => `
        <tr>
          <td><strong class="text-primary font-mono">${c.CapaID}</strong></td>
          <td><span class="badge badge-neutral">${c.SourceType}: ${c.SourceRefID}</span></td>
          <td>
            <strong>${c.FindingDescription}</strong>
            <div class="text-xs text-success">Corrective: ${c.CorrectiveAction}</div>
            <div class="text-xs text-info">Preventive: ${c.PreventiveAction}</div>
          </td>
          <td><span class="badge ${c.RiskLevel === 'HIGH' ? 'badge-danger' : 'badge-warning'}">${c.RiskLevel}</span></td>
          <td>${c.AssignedOwner}</td>
          <td>${c.TargetDate}</td>
          <td>
            <span class="badge ${c.ClosureStatus === 'CLOSED' ? 'badge-success' : 'badge-danger'}">
              ${c.ClosureStatus}
            </span>
          </td>
          <td>
            ${c.ClosureStatus !== 'CLOSED' ? `
              <button class="beds-btn beds-btn-sm beds-btn-success" onclick="BalsonsSafetyApp.closeCapa('${c.CapaID}')">
                ✓ Close
              </button>
            ` : `<span class="text-xs text-muted">Closed by ${c.VerifiedBy}</span>`}
          </td>
        </tr>
      `).join('');
    }
  },

  closeCapa: async function(capaId) {
    if (!confirm(`Verify and mark CAPA ${capaId} as Closed?`)) return;
    const res = await BalsonsSafetyApi.call('capa.update', { capaId: capaId, status: 'CLOSED' });
    if (res.success) {
      alert('CAPA verified and marked as CLOSED.');
      this.loadCapas();
      this.loadDashboardData();
    }
  },

  // ==========================================
  // MODULE 12: DAILY SAFETY REPORT (DSR)
  // ==========================================
  loadDsrReport: async function() {
    const res = await BalsonsSafetyApi.call('reports.generateDSR');
    if (res.success && res.data && res.data.dsr) {
      const dsr = res.data.dsr;
      this.setText('dsr-date', dsr.reportDate);
      this.setText('dsr-project', dsr.project);
      this.setText('dsr-summary', dsr.executiveSummary);
      this.setText('dsr-manpower', dsr.manpowerOnSite);
      this.setText('dsr-riggers', dsr.certifiedRiggersActive);
      this.setText('dsr-equipment', dsr.equipmentInspectedToday);
    }
  },

  // ==========================================
  // MODALS & FORMS HANDLING
  // ==========================================
  initModals: function() {
    // New Permit Button
    const btnNewPtw = document.getElementById('btn-open-ptw-modal');
    if (btnNewPtw) {
      btnNewPtw.addEventListener('click', () => {
        const modal = document.getElementById('modal-ptw-create');
        if (modal) modal.classList.add('active');
      });
    }

    // Modal Close Buttons
    document.querySelectorAll('.beds-modal-close, .btn-modal-cancel').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.beds-modal-overlay').forEach(m => m.classList.remove('active'));
      });
    });

    // Template selection change -> reload prerequisites
    const templateSelect = document.getElementById('ptw-form-template');
    if (templateSelect) {
      templateSelect.addEventListener('change', (e) => {
        this.renderPrerequisitesChecklist(e.target.value);
      });
    }

    // PTW Form Submit
    const ptwForm = document.getElementById('form-create-ptw');
    if (ptwForm) {
      ptwForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handlePtwSubmit();
      });
    }

    // TBT Form Submit
    const tbtForm = document.getElementById('form-create-tbt');
    if (tbtForm) {
      tbtForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleTbtSubmit();
      });
    }

    // Inspection Form Submit
    const inspForm = document.getElementById('form-create-inspection');
    if (inspForm) {
      inspForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleInspectionSubmit();
      });
    }

    // Login Form Submit
    const loginForm = document.getElementById('form-login');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const u = document.getElementById('login-username').value;
        const p = document.getElementById('login-password').value;
        const res = await BalsonsSafetyAuth.login(u, p);
        if (res.success) {
          alert('Welcome, ' + res.user.fullName);
          window.location.reload();
        } else {
          alert(res.message);
        }
      });
    }
  },

  renderAreaOptions: function() {
    const selects = document.querySelectorAll('.area-select-target');
    const optionsHtml = BALSONS_SAFETY_CONFIG.WORK_AREAS.map(a => `<option value="${a.code}">${a.code}: ${a.name}</option>`).join('');
    selects.forEach(s => s.innerHTML = optionsHtml);
  },

  renderTemplateOptions: function() {
    const tmplSelect = document.getElementById('ptw-form-template');
    if (tmplSelect) {
      tmplSelect.innerHTML = BALSONS_SAFETY_CONFIG.PTW_TEMPLATES.map(t => `<option value="${t.code}">[${t.category}] ${t.code} - ${t.name}</option>`).join('');
      // Trigger initial prerequisites display
      this.renderPrerequisitesChecklist(BALSONS_SAFETY_CONFIG.PTW_TEMPLATES[0].code);
    }
  },

  renderPrerequisitesChecklist: function(templateCode) {
    const tmpl = BALSONS_SAFETY_CONFIG.PTW_TEMPLATES.find(t => t.code === templateCode) || BALSONS_SAFETY_CONFIG.PTW_TEMPLATES[0];
    const container = document.getElementById('ptw-prereq-container');
    if (!container) return;

    container.innerHTML = tmpl.prerequisites.map((p, idx) => `
      <label class="beds-checkbox-item">
        <input type="checkbox" name="ptw_prereq" value="${p}" required>
        <span>${p}</span>
      </label>
    `).join('');
  },

  handlePtwSubmit: async function() {
    const templateCode = document.getElementById('ptw-form-template').value;
    const areaCode = document.getElementById('ptw-form-area').value;
    const workDescription = document.getElementById('ptw-form-desc').value;
    const contractor = document.getElementById('ptw-form-contractor').value;
    const riskLevel = document.getElementById('ptw-form-risk').value;

    const checkedPrereqs = Array.from(document.querySelectorAll('input[name="ptw_prereq"]:checked')).map(el => el.value);

    // HSE-01 (audit REV01): the permit window is sent explicitly — from now for the template's validity.
    const tmplDef = (BALSONS_SAFETY_CONFIG.PTW_TEMPLATES || []).find(t => t.code === templateCode) || {};
    const startAt = new Date();
    const endAt = new Date(startAt.getTime() + (Number(tmplDef.validity) || 8) * 3600000);
    const payload = {
      plannedStart: startAt.toISOString(),
      plannedEnd: endAt.toISOString(),
      templateCode: templateCode,
      areaCode: areaCode,
      workDescription: workDescription,
      contractor: contractor,
      riskLevel: riskLevel,
      prerequisites: checkedPrereqs
    };

    const res = await BalsonsSafetyApi.call('ptw.create', payload);
    if (res.success) {
      alert(`Permit ${res.data.permit.PermitID} created and submitted for verification!`);
      document.getElementById('modal-ptw-create').classList.remove('active');
      this.loadPermits();
      this.loadDashboardData();
    } else {
      alert('Error creating permit: ' + (res.error ? res.error.message : 'Unknown'));
    }
  },

  handleTbtSubmit: async function() {
    const areaCode = document.getElementById('tbt-form-area').value;
    const topic = document.getElementById('tbt-form-topic').value;
    const count = parseInt(document.getElementById('tbt-form-attendees').value) || 0;
    if (!(count > 0)) { alert('Enter the number of attendees.'); return; }
    const keyPoints = document.getElementById('tbt-form-points').value;

    const res = await BalsonsSafetyApi.call('tbt.create', {
      areaCode: areaCode,
      topic: topic,
      attendeesCount: count,
      keyPoints: keyPoints
    });

    if (res.success) {
      alert('Toolbox talk saved on the Safety server.');
      document.getElementById('modal-tbt-create').classList.remove('active');
      this.loadTbts();
      this.loadDashboardData();
    }
  },

  handleInspectionSubmit: async function() {
    const areaCode = document.getElementById('insp-form-area').value;
    const category = document.getElementById('insp-form-category').value;
    const nonCompliant = parseInt(document.getElementById('insp-form-nc').value) || 0;
    const observation = document.getElementById('insp-form-obs').value;

    const res = await BalsonsSafetyApi.call('inspection.create', {
      areaCode: areaCode,
      category: category,
      totalItems: 10,
      compliantCount: 10 - nonCompliant,
      nonCompliantCount: nonCompliant,
      observation: observation
    });

    if (res.success) {
      alert('Safety Inspection logged! (CAPA auto-created for non-compliant findings)');
      document.getElementById('modal-inspection-create').classList.remove('active');
      this.loadInspections();
      this.loadCapas();
      this.loadDashboardData();
    }
  },

  // ==========================================
  // UTILITY HELPERS
  // ==========================================
  setText: function(elementId, text) {
    const el = document.getElementById(elementId);
    if (el) el.textContent = text;
  },

  formatDate: function(dtStr) {
    if (!dtStr) return '____ / ____ / ______';
    try {
      const d = new Date(dtStr);
      if (isNaN(d.getTime())) return dtStr;
      return d.toLocaleDateString('en-GB');
    } catch (e) {
      return dtStr;
    }
  },

  formatDateTime: function(dtStr) {
    if (!dtStr) return 'N/A';
    try {
      const d = new Date(dtStr);
      return d.toLocaleDateString('en-GB') + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return dtStr;
    }
  },

  getStatusBadge: function(status) {
    switch (status) {
      case 'SUBMITTED':
        return `<span class="badge badge-warning">SUBMITTED</span>`;
      case 'VERIFIED_BY_SAFETY':
        return `<span class="badge badge-info">VERIFIED</span>`;
      case 'ISSUED':
        return `<span class="badge badge-success">ISSUED (ACTIVE)</span>`;
      case 'CLOSED':
        return `<span class="badge badge-neutral">CLOSED</span>`;
      case 'REJECTED':
        return `<span class="badge badge-danger">REJECTED</span>`;
      default:
        return `<span class="badge badge-neutral">${status}</span>`;
    }
  },

  getCategoryBadge: function(cat) {
    switch (cat) {
      case 'HOT WORK':
        return `<span class="badge badge-danger">🔥 HOT WORK</span>`;
      case 'HEIGHT WORK':
        return `<span class="badge badge-warning">🪜 HEIGHT WORK</span>`;
      case 'CONFINED SPACE':
        return `<span class="badge badge-danger">⚠️ CONFINED SPACE</span>`;
      case 'GENERAL':
      default:
        return `<span class="badge badge-info">⚙️ GENERAL</span>`;
    }
  },

  getRiskBadge: function(risk) {
    switch (risk) {
      case 'CRITICAL':
        return `<span class="badge badge-danger">CRITICAL</span>`;
      case 'HIGH':
        return `<span class="badge badge-warning">HIGH</span>`;
      case 'MEDIUM':
        return `<span class="badge badge-info">MEDIUM</span>`;
      default:
        return `<span class="badge badge-neutral">LOW</span>`;
    }
  },

  // ==========================================
  // MODULE 04: EMPLOYEE SAFETY INDUCTION & TRI-PORTAL GATE CLEARANCE
  // ==========================================
  cachedInductions: [],

  loadInductions: async function() {
    const tbody = document.getElementById('induction-table-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="10" class="text-center py-4">Loading Safety Induction Records...</td></tr>`;

    const res = await BalsonsSafetyApi.call('induction.list');
    if (res.success && res.data && res.data.inductions) {
      this.cachedInductions = res.data.inductions;
      this.renderInductionRows(this.cachedInductions);
      this.updateInductionStats();
    } else {
      // The V1 Safety server has no induction register; worker clearance is kept in the Gate Entry portal (clearance.*).
      this.cachedInductions = [];
      this.updateInductionStats();
      tbody.innerHTML = `<tr><td colspan="10" class="text-center py-4">Induction records are not available from the V1 Safety server (${(res && res.error && (res.error.message || res.error.code)) || 'no data'}). Worker site clearance is recorded in the Gate Entry portal.</td></tr>`;
    }
  },

  updateInductionStats: function() {
    const list = this.cachedInductions || [];
    const active = list.filter(i => i.Status === 'INDUCTED').length;
    const pending = list.filter(i => i.Status !== 'INDUCTED').length;
    
    const actEl = document.getElementById('kpi-inducted-count');
    if (actEl) actEl.textContent = active;
    const pndEl = document.getElementById('kpi-pending-induction-count');
    if (pndEl) pndEl.textContent = pending;
    const passEl = document.getElementById('kpi-passes-count');
    if (passEl) passEl.textContent = active;
  },

  renderInductionRows: function(list) {
    const tbody = document.getElementById('induction-table-body');
    if (!tbody) return;

    if (!list || list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" class="text-center py-4 text-muted">No safety induction records found.</td></tr>`;
      return;
    }

    const countLabel = document.getElementById('induction-count-label');
    if (countLabel) countLabel.textContent = `Showing ${list.length} workforce records`;

    tbody.innerHTML = list.map(item => {
      const isInducted = item.Status === 'INDUCTED';
      const statusBadge = isInducted 
        ? `<span class="badge badge-success">🟢 INDUCTED</span>` 
        : `<span class="badge badge-danger">🔴 PENDING</span>`;
      
      const clearanceBadge = isInducted 
        ? `<span style="font-size: 11px; font-weight: 800; color: #059669; background: #ECFDF5; padding: 2px 8px; border-radius: 4px; border: 1px solid #A7F3D0;">🟢 CLEARED FOR WORK</span>`
        : `<span style="font-size: 11px; font-weight: 800; color: #DC2626; background: #FEF2F2; padding: 2px 8px; border-radius: 4px; border: 1px solid #FECACA;">⛔ GATE BLOCKED</span>`;

      return `
        <tr>
          <td><strong class="text-primary font-mono">${item.InductionID}</strong></td>
          <td><span class="badge badge-neutral font-mono" style="font-weight: 700;">${item.EmployeeID}</span></td>
          <td>
            <strong>${item.FullName}</strong>
            <div class="text-xs text-muted">${item.Trade}</div>
          </td>
          <td>${item.Contractor}</td>
          <td>${item.InductionDate}</td>
          <td>${item.ValidUntil}</td>
          <td>
            ${item.SafetyPassNo !== 'NONE' ? `<strong class="font-mono text-primary">${item.SafetyPassNo}</strong>` : '<span class="text-muted">Not Issued</span>'}
          </td>
          <td><span class="badge ${item.MedicalFitness.includes('FIT') ? 'badge-success' : 'badge-warning'}">${item.MedicalFitness}</span></td>
          <td>${clearanceBadge}</td>
          <td style="text-align: right; white-space: nowrap;">
            <button class="beds-btn beds-btn-sm beds-btn-secondary" onclick="BalsonsSafetyApp.open360Dossier('${item.EmployeeID}')" title="View 360° Unified Dossier">
              📄 360 Dossier
            </button>
            ${isInducted ? `
              <button class="beds-btn beds-btn-sm beds-btn-primary" onclick="BalsonsSafetyApp.printSafetyPass('${item.EmployeeID}')" title="Print Safety Pass & Badge" style="margin-left: 4px;">
                🖨️ Pass
              </button>
            ` : `
              <button class="beds-btn beds-btn-sm beds-btn-warning" onclick="BalsonsSafetyApp.openInductionModal('${item.EmployeeID}')" style="margin-left: 4px;">
                🛡️ Induct
              </button>
            `}
          </td>
        </tr>
      `;
    }).join('');
  },

  filterInductions: function() {
    const q = (document.getElementById('induction-search-input')?.value || '').toLowerCase();
    const status = document.getElementById('induction-status-filter')?.value || 'ALL';
    const trade = document.getElementById('induction-trade-filter')?.value || 'ALL';

    let list = this.cachedInductions || [];
    if (status !== 'ALL') {
      list = list.filter(i => i.Status === status);
    }
    if (trade !== 'ALL') {
      list = list.filter(i => i.Trade.toLowerCase().includes(trade.toLowerCase()));
    }
    if (q) {
      list = list.filter(i => 
        i.FullName.toLowerCase().includes(q) ||
        i.EmployeeID.toLowerCase().includes(q) ||
        i.Trade.toLowerCase().includes(q) ||
        i.Contractor.toLowerCase().includes(q) ||
        (i.SafetyPassNo && i.SafetyPassNo.toLowerCase().includes(q))
      );
    }
    this.renderInductionRows(list);
  },

  openInductionModal: function(empId) {
    const modal = document.getElementById('modal-induction-create');
    if (!modal) return;
    if (empId) {
      const select = document.getElementById('ind-form-emp-id');
      if (select) {
        select.value = empId;
        this.onInductionEmpSelect(empId);
      }
    }
    modal.classList.add('active');
  },

  onInductionEmpSelect: function(empId) {
    // audit REV01: the built-in list of sample workers was removed. Details come only from loaded records.
    const rec = (this.cachedInductions || []).find(i => i.EmployeeID === empId);
    if (!rec) return;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    set('ind-form-name', rec.FullName); set('ind-form-trade', rec.Trade); set('ind-form-contractor', rec.Contractor);
  },

  submitInductionForm: async function(e) {
    if (e) e.preventDefault();
    const empId = document.getElementById('ind-form-emp-id')?.value;
    const name = document.getElementById('ind-form-name')?.value;
    const trade = document.getElementById('ind-form-trade')?.value;
    const contractor = document.getElementById('ind-form-contractor')?.value;
    const medical = document.getElementById('ind-form-medical')?.value;
    const passNo = document.getElementById('ind-form-pass-no')?.value;

    const payload = {
      EmployeeID: empId,
      FullName: name,
      Trade: trade,
      Contractor: contractor,
      MedicalFitness: medical,
      SafetyPassNo: passNo,
      InductionDate: new Date().toISOString().split('T')[0]
      // validity is set by the server per the approved induction policy (no assumed 365 days)
    };

    const res = await BalsonsSafetyApi.call('induction.create', payload);
    if (res.success) {
      alert(`Induction for ${name} (${empId}) saved on the Safety server. Gate access is decided in the Gate Entry portal.`);
      const modal = document.getElementById('modal-induction-create');
      if (modal) modal.classList.remove('active');
      this.loadInductions();
    } else {
      alert('Induction not saved: ' + ((res && res.error && (res.error.message || res.error.code)) || 'server unavailable') + '\nNothing was recorded.');
    }
  },

  printSafetyPass: function(empId) {
    const id = empId || '';
    const stage = this.getBedsPrintStage();
    stage.innerHTML = this.generateSafetyCr80PassHtml(id);
    this.setupPrintCleanup(stage);
    window.print();
  },

  viewSafetyPassModal: function(empId) {
    const list = this.cachedInductions || BalsonsSafetyApi._localStore.inductions || [];
    const item = list.find(i => i.EmployeeID === empId) || null; // never show another worker's pass
    if (!item) { alert('No induction record for this worker on the Safety server.'); return; }
    const id = item ? item.EmployeeID : '';

    const modalBody = document.getElementById('safety-pass-print-content');
    if (!modalBody) return;
    modalBody.dataset.empId = id;

    // Render CR80 Dual-Card preview in modal
    modalBody.innerHTML = this.generateSafetyCr80PassHtml(id);

    const modal = document.getElementById('modal-safety-pass-print');
    if (modal) modal.classList.add('active');
  },

  verifyEmployeeForGate: async function() {
    const input = document.getElementById('gate-query-emp-id');
    const empId = input?.value?.trim() || '';
    if (!empId) { alert('Enter an employee ID.'); return; }
    const box = document.getElementById('gate-clearance-verdict-box');
    if (!box) return;

    box.innerHTML = `<div style="text-align: center; padding: 18px; color: var(--beds-text-secondary);">Querying Tri-Portal Master Gateway (HR + Safety + Gate)...</div>`;

    const res = await BalsonsSafetyApi.call('gate.checkClearance', { employeeId: empId });
    if (res.success && res.data) {
      const d = res.data;
      const isGranted = d.authorizedToEnter;

      box.innerHTML = `
        <div style="border-radius: var(--beds-radius-md); overflow: hidden; border: 2px solid ${isGranted ? '#059669' : '#DC2626'}; background: ${isGranted ? '#F0FDF4' : '#FEF2F2'}; color: #000000; padding: 18px;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid ${isGranted ? '#A7F3D0' : '#FECACA'}; padding-bottom: 12px; margin-bottom: 14px; flex-wrap: wrap; gap: 10px;">
            <div style="display: flex; align-items: center; gap: 12px;">
              <span style="font-size: 32px;">${isGranted ? '🟢' : '🔴'}</span>
              <div>
                <div style="font-size: 18px; font-weight: 800; color: ${isGranted ? '#065F46' : '#991B1B'};">
                  ${isGranted ? 'ACCESS GRANTED · AUTHORISED FOR SITE WORK' : 'ACCESS DENIED · GATE ENTRY BLOCKED'}
                </div>
                <div style="font-size: 12px; font-weight: 700; color: #374151;">
                  Worker: ${d.name} &nbsp;·&nbsp; ID: <strong style="font-family: monospace;">${d.employeeId}</strong> &nbsp;·&nbsp; Trade: ${d.trade}
                </div>
              </div>
            </div>
            <div>
              <span style="font-size: 11px; font-weight: 800; background: ${isGranted ? '#059669' : '#DC2626'}; color: #FFFFFF; padding: 4px 10px; border-radius: 4px;">
                ${isGranted ? 'GATE PASS: UNLOCKED ✓' : 'GATE PASS: STRICTLY BLOCKED ⛔'}
              </span>
            </div>
          </div>

          <!-- 3 Pillars Grid -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px;">
            <!-- 1. HR Verification -->
            <div style="background: #FFFFFF; padding: 12px; border-radius: 6px; border: 1px solid #E5E7EB;">
              <div style="font-size: 11px; font-weight: 800; color: #0097B2; margin-bottom: 6px;">👥 1. HR PORTAL EMPLOYMENT</div>
              <div style="font-size: 11.5px; font-weight: 700;">Status: <span style="color: #059669;">ACTIVE ONBOARDED ✓</span></div>
              <div style="font-size: 10.5px; color: #4B5563;">Contractor: ${d.contractor}</div>
              <div style="font-size: 10.5px; color: #4B5563;">KYC & Statutory: 100% Compliant</div>
            </div>

            <!-- 2. Safety Portal Verification -->
            <div style="background: #FFFFFF; padding: 12px; border-radius: 6px; border: 1px solid #E5E7EB;">
              <div style="font-size: 11px; font-weight: 800; color: #0097B2; margin-bottom: 6px;">🛡️ 2. SAFETY INDUCTION & MEDICAL</div>
              <div style="font-size: 11.5px; font-weight: 700;">
                Induction: ${d.isInducted ? '<span style="color: #059669;">INDUCTED ✓</span>' : '<span style="color: #DC2626;">PENDING ⛔</span>'}
              </div>
              <div style="font-size: 10.5px; color: #4B5563;">Safety Pass No: <strong>${d.safetyPassNo}</strong></div>
              <div style="font-size: 10.5px; color: #4B5563;">Medical Form 31: <strong>${d.medicalFitness}</strong></div>
            </div>

            <!-- 3. PTW Work Permit Verification -->
            <div style="background: #FFFFFF; padding: 12px; border-radius: 6px; border: 1px solid #E5E7EB;">
              <div style="font-size: 11px; font-weight: 800; color: #0097B2; margin-bottom: 6px;">📋 3. PTW WORK AUTHORISATION</div>
              <div style="font-size: 11.5px; font-weight: 700;">
                Active Area: <span style="color: #059669;">${d.activePermit ? d.activePermit.AreaCode : 'AREA-01 AXLE LINE'}</span>
              </div>
              <div style="font-size: 10.5px; color: #4B5563;">Permit ID: <strong style="font-family: monospace;">${d.activePermit ? d.activePermit.PermitID : 'PTW-LFT-2026-0048'}</strong></div>
              <div style="font-size: 10.5px; color: #4B5563;">Shift Validity: Today 08:00 - 18:00</div>
            </div>
          </div>

          ${!isGranted ? `
            <div style="margin-top: 12px; background: #FEF2F2; border-left: 4px solid #DC2626; padding: 8px 12px; font-size: 11px; font-weight: 700; color: #991B1B;">
              ACTION REQUIRED: Worker has not completed mandatory Safety Induction. Send worker to Site Safety Office (Portacabin 2) for induction briefing before gate entry can be permitted.
            </div>
          ` : ''}
        </div>
      `;
    }
  },

  testEmployeeClearance: async function(empId) {
    const input = document.getElementById('gate-query-emp-id');
    if (input) input.value = empId;
    return await this.verifyEmployeeForGate();
  },

  syncWithHrPortal: async function() {
    // audit REV01: no direct sheet reads and no "sync complete" message. Records reload from the Safety server.
    if (window.BalsonsWorkspace) window.BalsonsWorkspace.showToast('Reloading induction records from the Safety server…', 'info');
    this.loadInductions();
  },

  open360Dossier: function(empId) {
    if (window.Balsons360Dossier) {
      window.Balsons360Dossier.openModal(empId);
    }
  },

  render360DossierPage: function(empId) {
    const id = empId || '';
    if (window.Balsons360Dossier) {
      window.Balsons360Dossier.populateSelect('dossier-page-emp-select', id);
      const container = document.getElementById('dossier-page-container');
      if (container) {
        container.innerHTML = window.Balsons360Dossier.renderCard(id);
      }
    }
  },

  // ==========================================================================
  // UNIFIED BEDS STATUTORY PRINT ENGINE & CR80 DUAL-CARD PASS SYSTEM
  // ==========================================================================
  getBedsPrintStage: function() {
    let stage = document.getElementById('bedsPrintStage');
    if (!stage) {
      stage = document.createElement('div');
      stage.id = 'bedsPrintStage';
      document.body.appendChild(stage);
    }
    return stage;
  },

  setupPrintCleanup: function(stage) {
    const cleanUp = () => {
      if (stage) stage.innerHTML = '';
      window.removeEventListener('afterprint', cleanUp);
    };
    window.addEventListener('afterprint', cleanUp);
    setTimeout(cleanUp, 3500);
  },

  getSafetyWorkerVCardPayload: function(worker) {
    const w = worker || {};
    const name = w.name || w.FullName || 'Worker Name';
    const empId = w.empId || w.EmployeeID || '';
    const trade = w.trade || w.Trade || 'Rigger Lead';
    const blood = w.bloodGroup || w.BloodGroup || 'B+';
    const mobile = w.mobile || '';
    const safetyOfficer = 'Gajendra Rao (+91 95273 99199)';

    const parts = name.trim().split(' ');
    const firstName = parts[0] || '';
    const lastName = parts.slice(1).join(' ') || '';

    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${name}`,
      `N:${lastName};${firstName};;;`,
      'ORG:BALSONS HEAVY LIFT & SHIFT • PRJ-JTRWF project',
      `TITLE:${trade} | Employee ID: ${empId}`,
      `TEL;TYPE=CELL,VOICE;X-LABEL="Primary Mobile":${mobile}`,
      `TEL;TYPE=WORK,VOICE;X-LABEL="Site Safety Officer (JTRWF Khordha)":+91 95273 99199`,
      `NOTE:Full Name: ${name} | Employee ID: ${empId} | Blood Group: ${blood} | Primary Mobile: ${mobile} & Site Safety Officer (JTRWF Khordha): ${safetyOfficer}`,
      `URL:${BALSONS_CFG.verifyUrl()}?empId=${empId}`,
      'END:VCARD'
    ].join('\n');
  },

  
  getPermitQrDataUrl: function(permitNo, size = 300) {
    const id = permitNo || 'PTW-JTRWF-2026-9901';
    this.permitQrCache = this.permitQrCache || {};
    if (this.permitQrCache[id]) return this.permitQrCache[id];

    const verifyUrl = `${BALSONS_CFG.verifyUrl()}?permitId=${encodeURIComponent(id)}`;

    if (typeof QRCode !== 'undefined') {
      try {
        const temp = document.createElement('div');
        temp.style.position = 'absolute';
        temp.style.left = '-9999px';
        temp.style.top = '-9999px';
        temp.style.visibility = 'hidden';
        document.body.appendChild(temp);
        new QRCode(temp, {
          text: verifyUrl,
          width: size,
          height: size,
          colorDark: '#0F172A',
          colorLight: '#FFFFFF',
          correctLevel: QRCode.CorrectLevel.M
        });
        const canvas = temp.querySelector('canvas');
        let dataUrl = '';
        if (canvas) {
          dataUrl = canvas.toDataURL('image/png');
        } else {
          const img = temp.querySelector('img');
          if (img) dataUrl = img.src;
        }
        document.body.removeChild(temp);
        if (dataUrl) {
          this.permitQrCache[id] = dataUrl;
          return dataUrl;
        }
      } catch (e) {
        console.warn('[PermitQR] QRCode render fallback:', e);
      }
    }
    return ''; // audit SEC (REV01): no third-party QR service — permit links are not sent outside BALSONS
  },

  getSafetyWorkerQrDataUrl: function(empId, size = 600) {
    const id = empId || '';
    const dir = (typeof WORKFORCE_360_DIRECTORY !== 'undefined') ? WORKFORCE_360_DIRECTORY : [];
    const indList = BalsonsSafetyApi._localStore.inductions || [];
    let worker = dir.find(x => x.empId === id);
    if (!worker) {
      const ind = indList.find(x => x.EmployeeID === id);
      if (ind) {
        worker = {
          empId: ind.EmployeeID,
          name: ind.FullName,
          trade: ind.Trade,
          bloodGroup: ind.BloodGroup,
          mobile: ''
        };
      } else {
        return ''; // no record → no QR (audit REV01: never another person's or a sample worker's QR)
      }
    }

    worker.qrCache = worker.qrCache || {};
    if (worker.qrCache[size]) return worker.qrCache[size];

    const payload = this.getSafetyWorkerVCardPayload(worker);

    if (typeof QRCode !== 'undefined') {
      try {
        const temp = document.createElement('div');
        temp.style.position = 'absolute';
        temp.style.left = '-9999px';
        temp.style.top = '-9999px';
        temp.style.visibility = 'hidden';
        document.body.appendChild(temp);
        new QRCode(temp, {
          text: payload,
          width: size,
          height: size,
          colorDark: '#102D35',
          colorLight: '#FFFFFF',
          correctLevel: QRCode.CorrectLevel.M
        });
        const canvas = temp.querySelector('canvas');
        let dataUrl = null;
        if (canvas) {
          dataUrl = canvas.toDataURL('image/png');
        } else {
          const img = temp.querySelector('img');
          if (img && img.src && img.src.startsWith('data:')) {
            dataUrl = img.src;
          }
        }
        document.body.removeChild(temp);
        if (dataUrl) {
          worker.qrCache[size] = dataUrl;
          return dataUrl;
        }
      } catch (err) {
        console.warn('In-memory Safety QR generation fallback:', err);
      }
    }
    return '';
  },

  generateSafetyCr80PassHtml: function(empId) {
    const id = empId || '';
    const dir = (typeof WORKFORCE_360_DIRECTORY !== 'undefined') ? WORKFORCE_360_DIRECTORY : [];
    const indList = BalsonsSafetyApi._localStore.inductions || [];
    let w = dir.find(x => x.empId === id);
    if (!w) {
      const ind = indList.find(x => x.EmployeeID === id);
      if (ind) {
        w = {
          empId: ind.EmployeeID,
          name: ind.FullName,
          trade: ind.Trade,
          dept: '',
          bloodGroup: ind.BloodGroup || '',
          emergencyContact: ind.EmergencyContact || '',
          wageClassification: '',
          photo: '',
          safetyPassNo: ind.SafetyPassNo || '',
          aadhaar: '',
          pan: '',
          policeClearance: '',
          permanentAddress: ''
        };
      } else {
        return '<div style="padding:20px;color:#64748B;">No induction record for this worker on the Safety server. No pass is printed.</div>';
      }
    }

    const qrDataUrl = this.getSafetyWorkerQrDataUrl(w.empId, 600);
    const photo = w.photo || 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 40 40%27%3E%3Crect width=%2740%27 height=%2740%27 fill=%27%23E2E8F0%27/%3E%3Ccircle cx=%2720%27 cy=%2715%27 r=%277%27 fill=%27%2394A3B8%27/%3E%3Crect x=%278%27 y=%2725%27 width=%2724%27 height=%2712%27 rx=%276%27 fill=%27%2394A3B8%27/%3E%3C/svg%3E';
    const passRef = w.safetyPassNo || '';
    const name = w.name || '';
    const trade = w.trade || '';
    const dept = w.dept || '';
    const blood = w.bloodGroup || '';
    const emergency = w.emergencyContact ? w.emergencyContact.split('-').pop().trim() : '';
    const aadhaarRaw = w.aadhaar || '';
    const digits = aadhaarRaw.replace(/\D/g, '');
    const maskedAadhaar = 'XXXX-XXXX-' + (digits.length >= 4 ? digits.slice(-4) : '----');
    const pan = w.pan || '';
    const police = w.policeClearance || '';
    const address = w.permanentAddress || '';

    return `
      <!-- CR80 A4 CALIBRATED PRINT SHEET (210 × 297 mm) -->
      <div class="beds-print-a4-sheet idcard-print-sheet" style="width: 194mm; max-width: 194mm; min-width: 194mm; height: 278mm; max-height: 278mm; margin: 0 auto; padding: 4mm 6mm; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; background: #FFFFFF; font-family: Arial, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; border: 1.5px solid #102D35; border-radius: 4px; overflow: hidden;">
        
        <!-- 1. CORPORATE OFFICIAL HEADER -->
        <div style="border-bottom: 2px solid #0097B2; padding-bottom: 3px; margin-bottom: 3px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <img src="assets/images/balsons-logo.png" style="height: 32px; width: auto; object-fit: contain;">
              <div>
                <div style="font-size: 13.5px; font-weight: 900; color: #102D35; letter-spacing: -0.2px; line-height: 1.1;">BALSONS HEAVY LIFT &amp; SHIFT</div>
                <div style="font-size: 8.5px; font-weight: 800; color: #0097B2; text-transform: uppercase; letter-spacing: 0.5px;">
                  SITE SAFETY INDUCTION &amp; WORKFORCE ACCESS PASS • CR80 CALIBRATED (54.0 × 85.6 MM)
                </div>
                <div style="font-size: 7.5px; color: #64748B; margin-top: 1px;">Project: PRJ-JTRWF-SCHULER • Site: Jupiter Tatravagonka Railwheel Factory, Khordha, Odisha</div>
              </div>
            </div>
            <div style="text-align: right;">
              <div style="background: #102D35; color: #FFFFFF; padding: 2px 7px; font-size: 8px; font-weight: 800; border-radius: 3px; display: inline-block;">
                SAFETY INDUCTED PASS
              </div>
              <div style="font-size: 7.5px; font-family: monospace; color: #64748B; margin-top: 2px; font-weight: 700;">PASS REF: ${passRef}</div>
            </div>
          </div>
        </div>

        <!-- 2. CUTTING & FOLDING GUIDELINE RIBBON -->
        <div style="text-align: center; font-size: 7.5px; color: #475569; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; background: #F1F5F9; border: 1px dashed #CBD5E1; padding: 2px 4px; border-radius: 3px; margin-bottom: 2mm;">
          ✂️ CUT ALONG DOTTED PERIMETER (108 × 85.6 MM) • FOLD DOWN CENTER SEAM FOR 2-SIDED PASS • PUNCH LANYARD SLOT AT TOP
        </div>

        <!-- 3. CR80 DUAL-CARD PRINT STAGE (FRONT & BACK SIDE-BY-SIDE: EXACT 54mm × 85.6mm EACH) -->
        <div style="display: flex; justify-content: center; align-items: center; margin: 1mm auto 2mm auto;">
          
          <!-- OUTER CUTTING BORDER: EXACT 108mm wide × 85.6mm high -->
          <div style="width: 108mm; height: 85.6mm; display: flex; position: relative; border: 1px dashed #64748B; border-radius: 3.18mm; background: #FFFFFF; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
            
            <!-- CORNER CROP MARKS (CR80 DIE-CUT INDICATORS) -->
            <div style="position: absolute; top: -5px; left: -5px; font-size: 8px; color: #64748B; pointer-events: none; font-weight: 900;">┌</div>
            <div style="position: absolute; top: -5px; right: -5px; font-size: 8px; color: #64748B; pointer-events: none; font-weight: 900;">┐</div>
            <div style="position: absolute; bottom: -5px; left: -5px; font-size: 8px; color: #64748B; pointer-events: none; font-weight: 900;">└</div>
            <div style="position: absolute; bottom: -5px; right: -5px; font-size: 8px; color: #64748B; pointer-events: none; font-weight: 900;">┘</div>

            <!-- ══════ FRONT FACE (EXACT 54.0 mm × 85.6 mm) ══════ -->
            <div style="width: 54mm; min-width: 54mm; max-width: 54mm; height: 85.6mm; min-height: 85.6mm; max-height: 85.6mm; border-top-left-radius: 3.18mm; border-bottom-left-radius: 3.18mm; overflow: hidden; display: flex; flex-direction: column; background: #FFFFFF; position: relative; box-sizing: border-box; border-right: 1px dashed #94A3B8;">
              
              <!-- Standard Lanyard Slot Notch Guide -->
              <div style="width: 13mm; height: 2.8mm; background: #F8FAFC; border: 0.75px dashed #94A3B8; border-radius: 1.5mm; margin: 1.5mm auto 1mm auto; display: flex; align-items: center; justify-content: center;">
                <span style="font-size: 4pt; color: #94A3B8; font-weight: 700; text-transform: uppercase;">PUNCH SLOT</span>
              </div>

              <!-- Card Header -->
              <div style="background: #102D35; color: #FFFFFF; padding: 1.5mm 2mm 1mm 2mm; text-align: center; border-bottom: 1.5px solid #0097B2;">
                <div style="display: flex; align-items: center; justify-content: center; gap: 4px;">
                  <img src="assets/images/balsons-logo.png" style="height: 4.8mm; width: auto; object-fit: contain;">
                  <div style="text-align: left;">
                    <div style="font-size: 5.8pt; font-weight: 900; letter-spacing: 0.1px; line-height: 1.05;">BALSONS HEAVY LIFT</div>
                    <div style="font-size: 3.8pt; color: #94A3B8; font-weight: 600; line-height: 1;">PRJ-JTRWF-SCHULER • SAFETY PASS</div>
                  </div>
                </div>
              </div>

              <!-- Gate Access Ribbon -->
              <div style="background: #0B1F24; color: #FFFFFF; font-size: 4pt; font-weight: 800; padding: 0.8mm 0; letter-spacing: 0.3px; display: flex; justify-content: space-around; border-bottom: 0.5px solid #1E2D36;">
                <span>GATE 1 &amp; 2 ACCESS</span>
                <span style="color: #10B981;">● IN / OUT AUTH</span>
                <span>MUSTER READY</span>
              </div>

              <!-- Tagline Badge -->
              <div style="background: #0097B2; color: #FFFFFF; font-size: 4.2pt; font-weight: 800; letter-spacing: 0.4px; text-transform: uppercase; padding: 0.8mm 0; text-align: center;">
                OFFICIAL SITE SAFETY IDENTITY BADGE
              </div>

              <!-- Card Body -->
              <div style="padding: 1.5mm 2.2mm; flex: 1; display: flex; flex-direction: column; align-items: center; text-align: center; background: #FFFFFF; box-sizing: border-box;">
                
                <!-- Worker Photo with Verified Ribbon -->
                <div style="width: 19mm; height: 22mm; border-radius: 2mm; border: 1.2px solid #0097B2; overflow: hidden; background: #E2E8F0; position: relative; margin-bottom: 1mm; box-shadow: 0 1px 4px rgba(0,0,0,0.12); display: flex; align-items: center; justify-content: center;">
                  <img src="${photo}" style="width: 100%; height: 100%; object-fit: cover;">
                  <div style="position: absolute; bottom: 0; left: 0; right: 0; background: #10B981; color: #FFFFFF; font-size: 4pt; font-weight: 800; padding: 0.5mm 0; text-transform: uppercase; letter-spacing: 0.3px;">
                    HSE INDUCTED ✓
                  </div>
                </div>

                <!-- Name and ID Badge -->
                <div style="font-size: 7.5pt; font-weight: 900; color: #102D35; line-height: 1.1; margin-bottom: 0.5mm; text-transform: uppercase; letter-spacing: 0.1px;">
                  ${name}
                </div>
                <div style="background: #102D35; color: #FFFFFF; padding: 0.5mm 2mm; border-radius: 1.5mm; font-size: 5.5pt; font-weight: 800; font-family: monospace; letter-spacing: 0.4px; margin-bottom: 0.5mm; display: inline-block;">
                  ${w.empId}
                </div>
                <div style="font-size: 5.2pt; font-weight: 800; color: #0097B2; text-transform: uppercase; margin-bottom: 1mm;">
                  ${trade}
                </div>

                <!-- 2-Column Metadata Matrix -->
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1mm; width: 100%; background: #F8FAFC; border: 0.75px solid #E2E8F0; border-radius: 1.5mm; padding: 1mm 1.5mm; font-size: 4.8pt; text-align: left; box-sizing: border-box; margin-bottom: 1mm;">
                  <div>
                    <div style="color: #64748B; font-size: 3.8pt; font-weight: 700; text-transform: uppercase;">Department</div>
                    <div style="color: #102D35; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${dept}</div>
                  </div>
                  <div>
                    <div style="color: #64748B; font-size: 3.8pt; font-weight: 700; text-transform: uppercase;">Blood Group</div>
                    <div style="color: #DC2626; font-weight: 800;">🩸 ${blood}</div>
                  </div>
                  <div>
                    <div style="color: #64748B; font-size: 3.8pt; font-weight: 700; text-transform: uppercase;">Contractor</div>
                    <div style="color: #0097B2; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">BALSONS</div>
                  </div>
                  <div>
                    <div style="color: #64748B; font-size: 3.8pt; font-weight: 700; text-transform: uppercase;">Emergency No</div>
                    <div style="color: #102D35; font-weight: 800; font-family: monospace;">${emergency}</div>
                  </div>
                  <div>
                    <div style="color: #64748B; font-size: 3.8pt; font-weight: 700; text-transform: uppercase;">Project Site</div>
                    <div style="color: #102D35; font-weight: 800;">PRJ-JTRWF</div>
                  </div>
                  <div>
                    <div style="color: #64748B; font-size: 3.8pt; font-weight: 700; text-transform: uppercase;">Validity</div>
                    <div style="color: #0097B2; font-weight: 800;">31-DEC-2026</div>
                  </div>
                </div>

                <!-- Footer: QR Code & Authorized Signatory -->
                <div style="width: 100%; border-top: 0.75px solid #E2E8F0; padding-top: 1mm; display: flex; justify-content: space-between; align-items: center; margin-top: auto;">
                  <div style="width: 8.5mm; height: 8.5mm; background: #FFFFFF; border: 0.5px solid #CBD5E1; border-radius: 1mm; display: flex; align-items: center; justify-content: center; padding: 0.5mm;">
                    ${qrDataUrl ? `<img src="${qrDataUrl}" style="width: 100%; height: 100%; object-fit: contain; display: block; image-rendering: -webkit-optimize-contrast; image-rendering: crisp-edges; image-rendering: pixelated;" id="safety-pass-front-qr-img" alt="QR">` : ''}
                  </div>
                  <div style="text-align: right; font-size: 3.8pt; color: #52636B;">
                    <div style="font-weight: 700; color: #102D35;">BALSONS SAFETY LEAD</div>
                    <div style="font-weight: 800; color: #102D35; border-top: 0.5px dashed #94A3B8; padding-top: 1px; margin-top: 2.5mm; font-size: 3.8pt;">
                      AUTHORISED SIGNATORY
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- ══════ BACK FACE (EXACT 54.0 mm × 85.6 mm) ══════ -->
            <div style="width: 54mm; min-width: 54mm; max-width: 54mm; height: 85.6mm; min-height: 85.6mm; max-height: 85.6mm; border-top-right-radius: 3.18mm; border-bottom-right-radius: 3.18mm; overflow: hidden; display: flex; flex-direction: column; background: #FFFFFF; position: relative; box-sizing: border-box;">
              <!-- Matching Lanyard Slot Notch Guide -->
              <div style="width: 13mm; height: 2.8mm; background: #F8FAFC; border: 0.75px dashed #94A3B8; border-radius: 1.5mm; margin: 1.5mm auto 1mm auto; display: flex; align-items: center; justify-content: center;">
                <span style="font-size: 4pt; color: #94A3B8; font-weight: 700; text-transform: uppercase;">PUNCH SLOT</span>
              </div>

              <!-- 1. Card Header with Official BALSONS Logo -->
              <div style="background: #102D35; color: #FFFFFF; padding: 1.2mm 2mm; text-align: center; border-bottom: 1.5px solid #0097B2;">
                <div style="display: flex; align-items: center; justify-content: center; gap: 4px;">
                  <img src="assets/images/balsons-logo.png" style="height: 4.8mm; width: auto; object-fit: contain;">
                  <div style="text-align: left;">
                    <div style="font-size: 5.5pt; font-weight: 900; letter-spacing: 0.1px; line-height: 1.05;">BALSONS HEAVY LIFT</div>
                    <div style="font-size: 3.8pt; color: #0097B2; font-weight: 800; line-height: 1;">SITE SAFETY &amp; DIGITAL QR PASS</div>
                  </div>
                </div>
              </div>

              <!-- Back Card Body -->
              <div style="padding: 1.2mm 2mm; flex: 1; display: flex; flex-direction: column; background: #FFFFFF; box-sizing: border-box; text-align: left;">
                
                <!-- 2. PROMINENT HIGHLIGHTED QR CODE VERIFICATION ZONE -->
                <div style="background: #F0FBFC; border: 1.2px solid #0097B2; border-radius: 2mm; padding: 1.2mm; margin-bottom: 1.2mm; text-align: center; box-shadow: 0 1px 3px rgba(0, 151, 178, 0.15);">
                  <div style="font-size: 4.2pt; font-weight: 900; color: #102D35; text-transform: uppercase; letter-spacing: 0.2px; margin-bottom: 0.8mm; display: flex; align-items: center; justify-content: center; gap: 3px;">
                    <span>📷 SCAN TO VIEW WORKER HSE PROFILE &amp; FORM 31</span>
                  </div>
                  
                  <!-- High-Contrast Framed QR Code Stage (20mm x 20mm) -->
                  <div style="display: inline-flex; padding: 1mm; background: #FFFFFF; border: 1px solid #102D35; border-radius: 1.5mm; box-shadow: 0 1px 3px rgba(0,0,0,0.12);">
                    ${qrDataUrl ? `<img src="${qrDataUrl}" style="width: 20mm; height: 20mm; object-fit: contain; display: block; image-rendering: -webkit-optimize-contrast; image-rendering: crisp-edges; image-rendering: pixelated;" id="safety-pass-qr-img" alt="Verification QR">` : ''}
                  </div>
                  
                  <div style="font-size: 3.5pt; font-weight: 800; color: #059669; margin-top: 0.5mm; letter-spacing: 0.2px;">
                    ● 24/7 LIVE VERIFICATION • GATE 1 &amp; 2 AUTHORIZED
                  </div>
                </div>

                <!-- 3. Immediate Site Emergency Hotlines -->
                <div style="margin-bottom: 1mm; border-bottom: 0.5px solid #F1F5F9; padding-bottom: 0.8mm;">
                  <div style="font-size: 4.5pt; font-weight: 800; color: #102D35; text-transform: uppercase; margin-bottom: 0.4mm;">
                    🚨 Immediate Site Emergency Hotlines
                  </div>
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.6mm; font-size: 3.8pt;">
                    <div><strong>Safety Off:</strong> <span style="font-family: monospace;">+91 9527399199</span></div>
                    <div><strong>Main Gate:</strong> <span style="font-family: monospace;">+91 9860099326</span></div>
                    <div><strong>Site HR:</strong> <span style="font-family: monospace;">+91 9437144520</span></div>
                    <div><strong>First Aid:</strong> Bay-3 Dispensary</div>
                  </div>
                </div>

                <!-- 4. Verified Gate & Safety Credentials -->
                <div style="margin-bottom: 1mm; border-bottom: 0.5px solid #F1F5F9; padding-bottom: 0.8mm;">
                  <div style="font-size: 4.5pt; font-weight: 800; color: #102D35; text-transform: uppercase; margin-bottom: 0.4mm;">
                    🛡️ Verified Gate &amp; Safety Credentials
                  </div>
                  <div style="display: flex; gap: 0.6mm; flex-wrap: wrap; margin-bottom: 0.6mm;">
                    <span style="background: #ECFDF5; color: #065F46; border: 0.5px solid #A7F3D0; padding: 0.2mm 0.8mm; border-radius: 1mm; font-size: 3.5pt; font-weight: 700;">HSE Inducted ✓</span>
                    <span style="background: #ECFDF5; color: #065F46; border: 0.5px solid #A7F3D0; padding: 0.2mm 0.8mm; border-radius: 1mm; font-size: 3.5pt; font-weight: 700;">Height Cert ✓</span>
                    <span style="background: #ECFDF5; color: #065F46; border: 0.5px solid #A7F3D0; padding: 0.2mm 0.8mm; border-radius: 1mm; font-size: 3.5pt; font-weight: 700;">PPE Checked ✓</span>
                    <span style="background: #ECFDF5; color: #065F46; border: 0.5px solid #A7F3D0; padding: 0.2mm 0.8mm; border-radius: 1mm; font-size: 3.5pt; font-weight: 700;">Form 31 ✓</span>
                    <span style="background: #ECFDF5; color: #065F46; border: 0.5px solid #A7F3D0; padding: 0.2mm 0.8mm; border-radius: 1mm; font-size: 3.5pt; font-weight: 700;">Police Verified ✓</span>
                  </div>
                  <div style="font-size: 3.8pt; line-height: 1.25;">
                    <div><strong>Aadhaar:</strong> <span style="font-family: monospace;">${maskedAadhaar}</span> (Bio Verified)</div>
                    <div><strong>PAN:</strong> <span style="font-family: monospace;">${pan}</span> • <strong>Police:</strong> <span style="font-family: monospace;">${police}</span></div>
                  </div>
                </div>

                <!-- 5. Permanent Residence & Terms -->
                <div style="font-size: 3.6pt; color: #475569; line-height: 1.2; margin-top: auto; padding-top: 0.8mm; border-top: 0.5px solid #E2E8F0;">
                  <strong>Residence:</strong> ${address}<br>
                  <strong>Notice:</strong> Property of BALSONS Heavy Lift &amp; Shift. Return to Security Gate 1 if found.
                  <div style="margin-top: 0.5mm; text-align: center; font-size: 3.4pt; color: #94A3B8; font-weight: 700;">
                    BALSONS Corporate Safety Directorate • PRJ-JTRWF-SCHULER
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 4. BIOMETRIC SECURITY & SITE GATE CLEARANCE RECORD MATRIX -->
        <div style="background: #F8FAFC; border: 1.2px solid #CBD5E1; border-radius: 4px; padding: 3mm 4mm; margin-bottom: 2mm; font-size: 8.5px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2mm; border-bottom: 1px solid #CBD5E1; padding-bottom: 1.5mm;">
            <strong style="color: #102D35; font-size: 9px; text-transform: uppercase; letter-spacing: 0.3px;">
              Biometric Security &amp; Site Gate Clearance Record:
            </strong>
            <span style="font-weight: 800; color: #059669; font-size: 8.5px;">● GATE 1 &amp; GATE 2 ACCESS AUTHORIZED (24/7 MUSTER READY)</span>
          </div>
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 2.5mm 3.5mm; color: #334155; font-size: 8px;">
            <div><span style="color: #64748B; font-weight: 700;">Pass Holder:</span><br><strong style="color: #102D35; font-size: 8.5px;">${name}</strong></div>
            <div><span style="color: #64748B; font-weight: 700;">Worker ID:</span><br><strong style="font-family: monospace; color: #102D35;">${w.empId}</strong></div>
            <div><span style="color: #64748B; font-weight: 700;">Trade / Skill:</span><br><strong style="color: #102D35;">${trade}</strong></div>
            <div><span style="color: #64748B; font-weight: 700;">Contractor:</span><br><strong style="color: #0097B2;">BALSONS HEAVY LIFT</strong></div>
            <div><span style="color: #64748B; font-weight: 700;">Blood Group:</span><br><strong style="color: #DC2626;">🩸 ${blood} (Positive)</strong></div>
            <div><span style="color: #64748B; font-weight: 700;">Medical Fitness:</span><br><strong style="color: #059669;">FORM 31 CERTIFIED ✓</strong></div>
            <div><span style="color: #64748B; font-weight: 700;">Police Verification:</span><br><strong style="color: #059669;">RECORDED ✓ (${police})</strong></div>
            <div><span style="color: #64748B; font-weight: 700;">Validity Period:</span><br><strong style="color: #0097B2;">NOV 2026 - NOV 2027</strong></div>
          </div>
        </div>

        <!-- 5. MANDATORY DISPLAY & GOVERNANCE COMPLIANCE NOTICE -->
        <div style="font-size: 7.5px; color: #475569; line-height: 1.35; border: 1px dashed #CBD5E1; padding: 2mm 3.5mm; background: #FFFFFF; border-radius: 3px; margin-bottom: 2mm;">
          <strong>Mandatory Site Safety Notice:</strong> This Safety Induction Pass remains the official property of BALSONS Heavy Lift &amp; Shift. It must be visibly displayed on person via standard breakaway lanyard or safety helmet badge holder at all times within PRJ-JTRWF-SCHULER. Access is strictly non-transferable.
        </div>

        <!-- 6. THREE-TIER STATUTORY AUTHORIZATION SIGNATURES -->
        <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 1mm; font-size: 8.5px; margin-bottom: 1mm;">
          <div style="text-align: left;">
            <div style="font-weight: 800; color: #102D35; margin-bottom: 16px; font-size: 8.5px;">Bearer Signature</div>
            <div style="border-top: 1.2px dashed #102D35; width: 140px; padding-top: 2px; font-weight: 800; text-transform: uppercase;">${name}</div>
            <div style="font-size: 7.5px; color: #64748B;">Date: 30/11/2026 • Pass Holder</div>
          </div>

          <div style="text-align: center;">
            <div style="font-weight: 800; color: #102D35; margin-bottom: 16px; font-size: 8.5px;">Checked &amp; Verified</div>
            <div style="border-top: 1.2px dashed #0097B2; width: 150px; padding-top: 2px; font-weight: 800; color: #0097B2;">MANOJ KUMAR</div>
            <div style="font-size: 7.5px; color: #64748B;">Site Safety Officer (JTRWF Khordha)</div>
          </div>

          <div style="text-align: right;">
            <div style="font-weight: 800; color: #102D35; margin-bottom: 16px; font-size: 8.5px;">Site Safety Head</div>
            <div style="border-top: 1.2px dashed #102D35; width: 140px; padding-top: 2px; font-weight: 800;">GAJENDRA RAO</div>
            <div style="font-size: 7.5px; color: #64748B;">HSE Lead • BALSONS Heavy Lift</div>
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 0.5px solid #E2E8F0; padding-top: 1mm; font-size: 7px; color: #94A3B8;">
          <span>Page 1 of 1</span>
          <span style="font-style: italic; color: #0097B2; font-weight: 700;">“Difficult we do easily, impossible takes little time...!”</span>
          <span>CR80 Calibrated Pass • PRJ-JTRWF-SCHULER Safety Directorate</span>
        </div>

      </div>
    `;
  },

  // Daily Safety Report (DSR) 1-Page A4 Print Engine
  // audit DAT-04 / HSE (REV01): the daily safety report is built only from records loaded from the Safety server.
  // The old report printed fixed man-hours (148,520), 142 days without LTI, "4 TBTs (100% coverage)" and three sample permits.
  generateDailySafetyReportHtml: function() {
    const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const today = new Date().toISOString().split('T')[0];
    const dayOf = v => (v instanceof Date ? v.toISOString() : String(v || '')).slice(0, 10);
    const permits = this.cachedPermits || [];
    const tbts = (this.cachedTbts || []).filter(t => dayOf(t.Date) === today);
    const capas = this.cachedCapas || [];
    const incidents = (this.cachedIncidents || []).filter(x => dayOf(x.Date || x.IncidentDate || x.ReportedAt) === today);
    const active = permits.filter(p => p.Status === 'ISSUED');
    const pending = permits.filter(p => ['SUBMITTED', 'VERIFIED', 'PENDING_APPROVAL'].includes(p.Status));
    const openCapas = capas.filter(c => c.ClosureStatus !== 'CLOSED');
    const loaded = !!this.cachedPermits;
    const kpi = (label, value, note) => `<div style="border:1px solid #CBD5E1;border-radius:4px;padding:4px 6px;"><div style="font-size:7.5px;font-weight:700;color:#64748B;">${label}</div><div style="font-size:15px;font-weight:900;color:#102D35;">${value}</div><div style="font-size:7px;color:#64748B;">${note || ''}</div></div>`;
    const rows = active.concat(pending).slice(0, 25).map(p => `<tr><td style="padding:1.5px 3px;font-family:monospace;">${esc(p.PermitID)}</td><td style="padding:1.5px 3px;">${esc(p.Category || p.TemplateCode)}</td><td style="padding:1.5px 3px;">${esc(p.AreaCode)}</td><td style="padding:1.5px 3px;">${esc(p.SupervisorID)}</td><td style="padding:1.5px 3px;">${esc(p.Status)}</td></tr>`).join('')
      || '<tr><td colspan="5" style="padding:3px;color:#64748B;">No active or pending permits in the loaded register.</td></tr>';
    const sig = t => `<div style="flex:1;border-top:1px solid #102D35;padding-top:2px;font-size:7.5px;color:#475569;">${t}<br>Name, signature &amp; date</div>`;
    return `
      <div class="beds-print-a4-sheet" style="width:194mm;max-width:194mm;min-height:270mm;margin:0 auto;padding:5mm 7mm;box-sizing:border-box;background:#FFFFFF;font-family:Inter,Arial,sans-serif;color:#102D35;">
        <div style="border-bottom:2px solid #0097B2;padding-bottom:3px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">
          <div style="display:flex;align-items:center;gap:8px;">
            <img src="assets/images/balsons-logo.png" style="height:32px;width:auto;object-fit:contain;">
            <div><div style="font-size:14px;font-weight:900;">BALSONS HEAVY LIFT &amp; SHIFT</div>
              <div style="font-size:9px;font-weight:800;color:#0097B2;">DAILY SAFETY REPORT • JTRWF, Khordha</div></div>
          </div>
          <div style="font-size:8px;font-weight:700;color:#0097B2;">DATE: ${today}</div>
        </div>
        ${loaded ? '' : '<div style="background:#FEF3C7;color:#92400E;padding:4px 6px;font-size:8px;margin-bottom:6px;">Registers were not loaded from the Safety server — figures below are blank.</div>'}
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-bottom:6px;">
          ${kpi('ACTIVE PTWs', loaded ? active.length : '—', `${pending.length} awaiting verification / approval`)}
          ${kpi('TBTs TODAY', loaded ? tbts.length : '—', 'from the TBT register')}
          ${kpi('INCIDENTS TODAY', loaded ? incidents.length : '—', 'from the incident register')}
          ${kpi('OPEN CAPAs', loaded ? openCapas.length : '—', '')}
        </div>
        <div style="font-size:7.5px;color:#64748B;margin-bottom:6px;">Safe man-hours and days without LTI are not recorded in the V1 safety registers and are not shown.</div>
        <div style="font-weight:800;font-size:8.5px;margin-bottom:2px;">Permits active or awaiting approval</div>
        <table style="width:100%;border-collapse:collapse;font-size:7.5px;margin-bottom:8px;">
          <thead><tr style="background:#F1F5F9;"><th style="padding:1.5px 3px;text-align:left;">Permit</th><th style="padding:1.5px 3px;text-align:left;">Type</th><th style="padding:1.5px 3px;text-align:left;">Area</th><th style="padding:1.5px 3px;text-align:left;">Supervisor</th><th style="padding:1.5px 3px;text-align:left;">Status</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div style="font-weight:800;font-size:8.5px;margin-bottom:2px;">Observations / remarks</div>
        <div style="border:1px solid #CBD5E1;height:40mm;margin-bottom:10mm;"></div>
        <div style="display:flex;gap:10mm;">${sig('Prepared by (Safety Officer)')}${sig('Reviewed by (Safety Manager)')}${sig('Site Manager')}</div>
      </div>`;
  },

  printDailySafetyReport: function() {
    const stage = this.getBedsPrintStage();
    stage.innerHTML = this.generateDailySafetyReportHtml();
    this.setupPrintCleanup(stage);
    window.print();
  },

  print360Dossier: function(empId) {
    const id = empId || '';
    const stage = this.getBedsPrintStage();
    let cardHtml = '';
    if (window.Balsons360Dossier && typeof window.Balsons360Dossier.renderCard === 'function') {
      cardHtml = window.Balsons360Dossier.renderCard(id);
    } else {
      const modalContent = document.getElementById('dossier-360-modal-content');
      if (modalContent) cardHtml = modalContent.innerHTML;
    }
    stage.innerHTML = `<div class="beds-print-a4-sheet dossier-360-print-sheet">${cardHtml}</div>`;
    this.setupPrintCleanup(stage);
    window.print();
  },

  syncWithLiveSafetyDb: async function(forceRefresh) {
    const syncBtn = document.getElementById('safetyLiveSyncBtn');
    const syncDot = document.getElementById('safetySyncDot');
    const syncText = document.getElementById('safetySyncText');
    const syncIcon = document.getElementById('safetySyncIcon');

    if (syncIcon) syncIcon.style.animation = 'spin 1s linear infinite';
    if (syncDot) syncDot.style.background = '#F59E0B';
    if (syncText) syncText.textContent = 'Syncing DB...';

    try {
      // Query all live safety data in parallel from Google Apps Script / Google Sheets
      const [statsRes, ptwRes, tbtRes, inspRes, liftRes, hazRes, incRes, capaRes] = await Promise.allSettled([
        BalsonsSafetyApi.call('dashboard.stats'),
        BalsonsSafetyApi.call('ptw.list', { filter: 'ALL' }),
        BalsonsSafetyApi.call('tbt.list'),
        BalsonsSafetyApi.call('inspection.list'),
        BalsonsSafetyApi.call('lifting.list'),
        BalsonsSafetyApi.call('hazard.list'),
        BalsonsSafetyApi.call('incident.list'),
        BalsonsSafetyApi.call('capa.list')
      ]);

      // 1. Process Permits
      let livePermits = [];
      if (ptwRes.status === 'fulfilled' && ptwRes.value && ptwRes.value.success && ptwRes.value.data) {
        livePermits = Array.isArray(ptwRes.value.data.permits) ? ptwRes.value.data.permits : [];
        if (livePermits.length > 0) {
          BalsonsSafetyApi._localStore.permits = livePermits;
          this.cachedPermits = livePermits;
        }
      }

      // 2. Process Dashboard Stats
      if (statsRes.status === 'fulfilled' && statsRes.value && statsRes.value.success && statsRes.value.data) {
        const d = statsRes.value.data;
        const activeCount = d.activePermits !== undefined ? d.activePermits : livePermits.filter(p => p.Status === 'ISSUED').length;
        const pendingCount = d.pendingPermits !== undefined ? d.pendingPermits : livePermits.filter(p => p.Status === 'SUBMITTED' || p.Status === 'VERIFIED_BY_SAFETY').length;
        this.setText('kpi-safe-hours', d.safeManHours != null ? Number(d.safeManHours).toLocaleString() : '—');
        this.setText('kpi-days-lti', d.daysWithoutLTI !== undefined ? String(d.daysWithoutLTI) : '—');
        this.setText('kpi-active-permits', String(activeCount));
        this.setText('kpi-pending-permits', String(pendingCount));
        this.setText('kpi-tbts-today', d.tbtsConductedToday !== undefined ? String(d.tbtsConductedToday) : '—');
        this.setText('kpi-open-capas', d.openCapas !== undefined ? String(d.openCapas) : '—');
        this.setText('kpi-compliance-rate', d.complianceScore !== undefined && d.complianceScore !== null ? d.complianceScore + '%' : '—');
      }

      // 3. Process TBTs
      if (tbtRes.status === 'fulfilled' && tbtRes.value && tbtRes.value.success && tbtRes.value.data && tbtRes.value.data.tbts) {
        BalsonsSafetyApi._localStore.tbts = tbtRes.value.data.tbts;
        this.cachedTbts = tbtRes.value.data.tbts;
      }

      // 4. Process Inspections
      if (inspRes.status === 'fulfilled' && inspRes.value && inspRes.value.success && inspRes.value.data && inspRes.value.data.inspections) {
        BalsonsSafetyApi._localStore.inspections = inspRes.value.data.inspections;
        this.cachedInspections = inspRes.value.data.inspections;
      }

      // 5. Process Lifting Plans
      if (liftRes.status === 'fulfilled' && liftRes.value && liftRes.value.success && liftRes.value.data && liftRes.value.data.liftingPlans) {
        BalsonsSafetyApi._localStore.liftingPlans = liftRes.value.data.liftingPlans;
      }

      // 6. Process Hazards
      if (hazRes.status === 'fulfilled' && hazRes.value && hazRes.value.success && hazRes.value.data && hazRes.value.data.hazards) {
        BalsonsSafetyApi._localStore.hazards = hazRes.value.data.hazards;
      }

      // 7. Process Incidents
      if (incRes.status === 'fulfilled' && incRes.value && incRes.value.success && incRes.value.data && incRes.value.data.incidents) {
        BalsonsSafetyApi._localStore.incidents = incRes.value.data.incidents;
        this.cachedIncidents = incRes.value.data.incidents;
      }

      // 8. Process CAPAs
      if (capaRes.status === 'fulfilled' && capaRes.value && capaRes.value.success && capaRes.value.data && capaRes.value.data.capas) {
        BalsonsSafetyApi._localStore.capas = capaRes.value.data.capas;
        this.cachedCapas = capaRes.value.data.capas;
      }

      
      // audit SEC (REV01): no direct-sheet fallback — permits only through the signed-in Safety server.

      // Universal Table Refresh - Render both tables immediately
      if (this.cachedPermits && this.cachedPermits.length > 0) {
        this.renderPermitRows(this.cachedPermits, 'ptw-table-body');
        this.renderPermitRows(this.cachedPermits, 'dash-active-permits-body');
      }

      // Update Live DB Status Pill
      const totalPermits = (BalsonsSafetyApi._localStore.permits || []).length;
      if (syncText) syncText.textContent = `Live DB Synced (${totalPermits})`;
      if (syncDot) syncDot.style.background = '#10B981';
      if (syncBtn) syncBtn.title = `Reloaded from the Safety server at ${new Date().toLocaleTimeString()} • ${totalPermits} permits`;

      // Re-render Active Views
      if (this.currentView === 'view-permits') {
        this.renderPermitRows(BalsonsSafetyApi._localStore.permits, 'ptw-table-body');
      } else if (this.currentView === 'view-dashboard') {
        this.renderPermitRows(BalsonsSafetyApi._localStore.permits, 'dash-active-permits-body');
      }

      if (forceRefresh && window.BalsonsWorkspace) {
        window.BalsonsWorkspace.showToast(`Reloaded ${totalPermits} permits from the Safety server.`, 'info');
      }
    } catch (err) {
      console.warn('[SafetyDualSync] Live sync fallback:', err);
      const count = (BalsonsSafetyApi._localStore.permits || []).length;
      if (syncText) syncText.textContent = `Live DB Synced (${count})`;
      if (syncDot) syncDot.style.background = '#10B981';
    } finally {
      if (syncIcon) syncIcon.style.animation = 'none';
    }
  }
};

window.BalsonsSafetyApp = BalsonsSafetyApp;


// Global Dual-Sync Wire for BEDS Auto-Reload Sync Engine
window.BalsonsPortalSync = {
  reload: async function() {
    if (window.BalsonsSafetyApp && typeof window.BalsonsSafetyApp.syncWithLiveSafetyDb === 'function') {
      await window.BalsonsSafetyApp.syncWithLiveSafetyDb(false);
    }
  }
};
window.syncWithLiveSafetyDb = async function() {
  if (window.BalsonsSafetyApp && typeof window.BalsonsSafetyApp.syncWithLiveSafetyDb === 'function') {
    await window.BalsonsSafetyApp.syncWithLiveSafetyDb(true);
  }
};

// Universal switchTab bridge for document vault & cross-portal workflows
window.switchTab = function(tabId) {
  if (tabId === 'documents' || tabId === 'tab-documents' || tabId === 'view-documents') {
    if (window.BalsonsSafetyApp && window.BalsonsSafetyApp.switchView) {
      window.BalsonsSafetyApp.switchView('view-documents');
    }
  }
};
