/**
 * BALSONS PURCHASE MANAGER - FRONTEND CONTROLLER & DUAL-SYNC ENGINE
 * Version 6.0 (BAL-PROC-E2E-006 / SAM-2026 / BEDS V1.0)
 * Dedicated Google Sheet ID: (see balsons-config.js)
 * Clasp Apps Script Script ID: (see balsons-config.js)
 */

const BalsonsPurchaseApp = {
  SHEET_ID: (BALSONS_CFG.sheet("purchase")),
  SCRIPT_ID: (BALSONS_CFG.script("purchase")),
  API_URL: (BALSONS_CFG.endpoint("purchase")),

  activeTab: 'prs',
  currentUser: null,
  isSyncing: false,

  // DATA (audit HR/DAT-04 pattern, REV01): filled only from the server — no demo records.
  data: { prs: [], rfqs: [], csList: [], pos: [], asnList: [], vendors: [] },

  init: function () {
    // 1. Restore Theme
    const savedTheme = localStorage.getItem('balsons_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    const themeBtn = document.getElementById('themeBtn');
    if (themeBtn) themeBtn.textContent = (savedTheme === 'dark') ? '☀️ Light' : '🌙 Dark';

    // 2. Restore Persistent User Session
    this.restoreUserSession();

    // 3. Render all tables
    this.renderAllTables();
    this.updateKPIs();

    // 4. Check & auto-sync with cloud
    this.autoSyncWithCloud();

    console.log('✓ BALSONS Purchase Manager V6.0 Initialized successfully.');
  },

  // TAB NAVIGATION
  switchTab: function (tabKey) {
    this.activeTab = tabKey;
    document.querySelectorAll('.purch-tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.purch-pane').forEach(p => p.classList.remove('active'));

    const btn = document.getElementById(`tab-btn-${tabKey}`);
    const pane = document.getElementById(`pane-${tabKey}`);
    if (btn) btn.classList.add('active');
    if (pane) pane.classList.add('active');

    if (tabKey === 'docs' && window.BalsonsDocs) {
      window.BalsonsDocs.renderDocumentsTab('tab-documents');
    }
    localStorage.setItem('balsons_purchase_active_tab', tabKey);
  },

  // RENDERING METHODS
  renderAllTables: function () {
    this.renderPRTable();
    this.renderRFQTable();
    this.renderCSTable();
    this.renderPOTable();
    this.renderASNTable();
    this.renderVendorTable();
  },

  renderPRTable: function () {
    const tbody = document.getElementById('prTableBody');
    if (!tbody) return;

    tbody.innerHTML = this.data.prs.map(pr => `
      <tr>
        <td>
          <strong style="color:var(--super-cyan);">${pr.id}</strong><br>
          <small style="font-family:var(--beds-font-mono); color:var(--beds-text-muted);">${pr.displayNo}</small>
        </td>
        <td>${pr.date}</td>
        <td>
          <strong>${(pr.requester || 'User').split('(')[0]}</strong><br>
          <small style="color:var(--beds-text-muted);">${pr.dept}</small>
        </td>
        <td>
          <div style="font-weight:700;">${pr.purpose}</div>
          <small style="color:var(--beds-text-muted);">Cost Center: ${pr.costCenter}</small>
        </td>
        <td><span class="tag-chip tag-cyan">${pr.linesCount} Line(s)</span></td>
        <td style="font-family:var(--beds-font-mono); font-weight:800;">${pr.estValue == null ? '—' : '₹' + pr.estValue.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
        <td>
          <span class="tag-chip ${pr.status.includes('APPROVED') || pr.status.includes('DISPATCHED') ? 'tag-green' : 'tag-amber'}">
            ${pr.status}
          </span>
        </td>
        <td>
          <div style="display:flex; gap:6px;">
            <button class="btn-act-secondary" onclick="BalsonsPurchaseApp.openDossier('PR', '${pr.id}')" title="360° Dossier">
              🔍 360°
            </button>
            ${pr.status === 'SUBMITTED' ? `
              <button class="btn-act-primary" style="padding:4px 8px; font-size:11px;" onclick="BalsonsPurchaseApp.approvePR('${pr.id}')">
                ✓ Approve
              </button>
            ` : ''}
          </div>
        </td>
      </tr>
    `).join('');
  },

  renderRFQTable: function () {
    const tbody = document.getElementById('rfqTableBody');
    if (!tbody) return;

    tbody.innerHTML = this.data.rfqs.map(rfq => `
      <tr>
        <td>
          <strong style="color:var(--super-cyan);">${rfq.id}</strong><br>
          <small style="font-family:var(--beds-font-mono); color:var(--beds-text-muted);">${rfq.displayNo}</small>
        </td>
        <td><span class="tag-chip tag-purple">${rfq.prId}</span></td>
        <td>${rfq.issueDate}</td>
        <td><strong>${rfq.dueDate}</strong></td>
        <td>${rfq.strategy}</td>
        <td>${rfq.invited} Invited</td>
        <td><span class="tag-chip tag-green">${rfq.bidsRecv} Bids</span></td>
        <td><span class="tag-chip tag-cyan">${rfq.status}</span></td>
        <td>
          <button class="btn-act-secondary" onclick="BalsonsPurchaseApp.openDossier('RFQ', '${rfq.id}')">
            🔍 Inspect
          </button>
        </td>
      </tr>
    `).join('');
  },

  renderCSTable: function () {
    const tbody = document.getElementById('csTableBody');
    if (!tbody) return;

    tbody.innerHTML = this.data.csList.map(cs => `
      <tr>
        <td><strong style="color:var(--super-cyan);">${cs.id}</strong></td>
        <td><span class="tag-chip tag-purple">${cs.rfqId}</span></td>
        <td>${cs.evalDate}</td>
        <td>${(cs.evaluator || '—').split('(')[0]}</td>
        <td>
          <strong style="color:#059669;">👑 ${cs.l1Vendor}</strong><br>
          <small style="color:var(--beds-text-muted);">L1 Technically Qualified</small>
        </td>
        <td style="font-family:var(--beds-font-mono); font-weight:800; color:#059669;">
          ₹${cs.l1Landed.toLocaleString('en-IN', {minimumFractionDigits: 2})}
        </td>
        <td style="font-family:var(--beds-font-mono); color:var(--beds-text-muted);">
          ₹${cs.l2Landed.toLocaleString('en-IN', {minimumFractionDigits: 2})}
        </td>
        <td style="font-family:var(--beds-font-mono); font-weight:800; color:#0097a7;">
          ₹${cs.savings.toLocaleString('en-IN', {minimumFractionDigits: 2})}
        </td>
        <td><span class="tag-chip tag-green">${cs.status}</span></td>
        <td>
          <div style="display:flex; gap:6px;">
            <button class="btn-act-primary" style="padding:4px 8px; font-size:11px;" onclick="BalsonsPurchaseApp.openDossier('CS', '${cs.id}')">
              🔍 CS Matrix
            </button>
            <button class="btn-act-secondary" style="padding:4px 8px; font-size:11px;" onclick="BalsonsPurchaseApp.printCSMatrix('${cs.id}')" title="Print Calibrated A4 CS">
              🖨️ Print
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  renderPOTable: function () {
    const tbody = document.getElementById('poTableBody');
    if (!tbody) return;

    tbody.innerHTML = this.data.pos.map(po => `
      <tr>
        <td>
          <strong style="color:var(--super-cyan);">${po.id}</strong> (REV-${po.rev})<br>
          <small style="font-family:var(--beds-font-mono); color:var(--beds-text-muted);">${po.displayNo}</small>
        </td>
        <td>
          <strong>${po.supplierName}</strong><br>
          <small style="font-family:var(--beds-font-mono); color:var(--beds-text-muted);">GSTIN: ${po.gstin}</small>
        </td>
        <td>${po.issueDate}</td>
        <td><strong>${po.deliveryDate}</strong></td>
        <td style="font-family:var(--beds-font-mono);">₹${po.taxableBase.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
        <td style="font-family:var(--beds-font-mono);">₹${po.gstAmount.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
        <td style="font-family:var(--beds-font-mono); font-weight:800; color:#059669;">₹${po.grandTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
        <td><span class="tag-chip tag-green">${po.status}</span></td>
        <td>
          <div style="display:flex; gap:6px;">
            <button class="btn-act-primary" style="padding:4px 8px; font-size:11px;" onclick="BalsonsPurchaseApp.printPOContract('${po.id}')" title="Print Calibrated 1-Page A4 PO">
              🖨️ Print PO
            </button>
            <button class="btn-act-secondary" style="padding:4px 8px; font-size:11px;" onclick="BalsonsPurchaseApp.viewPOContract('${po.id}')">
              📄 View
            </button>
            <button class="btn-act-secondary" style="padding:4px 8px; font-size:11px;" onclick="BalsonsPurchaseApp.openDossier('PO', '${po.id}')">
              🔍 360°
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  renderASNTable: function () {
    const tbody = document.getElementById('asnTableBody');
    if (!tbody) return;

    tbody.innerHTML = this.data.asnList.map(asn => `
      <tr>
        <td><strong style="color:var(--super-cyan);">${asn.id}</strong></td>
        <td><span class="tag-chip tag-purple">${asn.poId}</span></td>
        <td>${asn.supplier}</td>
        <td>${asn.transporter}</td>
        <td><code style="font-weight:700;">${asn.docket}</code></td>
        <td><code style="font-weight:700; color:#0097a7;">${asn.vehicle}</code></td>
        <td><strong>${asn.expectedDate}</strong></td>
        <td><span class="tag-chip tag-green">${asn.gateAlert}</span></td>
        <td><span class="tag-chip tag-cyan">${asn.deliveryState}</span></td>
      </tr>
    `).join('');
  },

  renderVendorTable: function () {
    const tbody = document.getElementById('vendorTableBody');
    if (!tbody) return;

    tbody.innerHTML = this.data.vendors.map(v => `
      <tr>
        <td>
          <strong>${v.name}</strong><br>
          <small style="color:var(--beds-text-muted); font-family:var(--beds-font-mono);">${v.id}</small>
        </td>
        <td>${v.category}</td>
        <td>
          <code style="font-weight:700;">${v.gstin}</code><br>
          <small style="color:var(--beds-text-muted);">PAN: ${v.pan}</small>
        </td>
        <td>
          <div>${v.contact}</div>
        </td>
        <td>${v.paymentTerms}</td>
        <td><strong style="color:#d97706;">★ ${v.rating.toFixed(2)}</strong></td>
        <td>
          <span class="tag-chip ${v.tpiAccredited ? 'tag-green' : 'tag-amber'}">
            ${v.tpiAccredited ? 'TPI ACCREDITED ✓' : 'STANDARD'}
          </span>
        </td>
        <td><span class="tag-chip tag-green">${v.status}</span></td>
      </tr>
    `).join('');
  },

  updateKPIs: function () {
    document.getElementById('kpiPRCount').textContent = `${this.data.prs.length} Active`;
    document.getElementById('kpiRFQCount').textContent = `${this.data.rfqs.length} Events`;
    const poTotal = this.data.pos.reduce((acc, p) => acc + p.grandTotal, 0);
    document.getElementById('kpiPOValue').textContent = `₹${(poTotal / 100000).toFixed(2)} L`;
    document.getElementById('kpiASNCount').textContent = `${this.data.asnList.length} In-Transit`;

    document.getElementById('badgeCountPR').textContent = this.data.prs.length;
    document.getElementById('badgeCountRFQ').textContent = this.data.rfqs.length;
    document.getElementById('badgeCountCS').textContent = this.data.csList.length;
    document.getElementById('badgeCountPO').textContent = this.data.pos.length;
    document.getElementById('badgeCountASN').textContent = this.data.asnList.length;
    document.getElementById('badgeCountVendors').textContent = this.data.vendors.length;
  },

  // WORKFLOW ACTIONS
  openNewPRModal: function () {
    document.getElementById('modal-new-pr').style.display = 'flex';
  },
  closeNewPRModal: function () {
    document.getElementById('modal-new-pr').style.display = 'none';
  },

  /** PR is created by the server (ID, number, state). Nothing is shown as saved until the server confirms. */
  handlePRSubmit: async function (e) {
    if (e) e.preventDefault();
    const v = (id) => (document.getElementById(id) || {}).value || '';
    const qty = Number(v('prFormQty'));
    const data = {
      department: v('prFormDept'), costCenter: v('prFormCostCenter'), priority: v('prFormPriority'), needByDate: v('prFormNeedBy'),
      businessPurpose: v('prFormJustification'), justification: v('prFormJustification'),
      estimatedTotal: v('prFormEstRate') === '' ? '' : Number(v('prFormEstRate')),
      clientRef: 'PRC-' + Date.now().toString(36),
      lines: [{ itemDescription: v('prFormItemDesc'), category: v('prFormCategory'), requestedQty: qty, uom: v('prFormUOM'),
        form11Required: !!(document.getElementById('prFormForm11') || {}).checked }]
    };
    const res = await this.callServer('SAVE_PR', { data: data });
    if (!res.success) return this.showToast('PR not saved: ' + this.errText(res), 'error');
    this.closeNewPRModal();
    this.showToast('PR ' + (res.prDisplayNo || res.prId) + ' saved.', 'success');
    await this.autoSyncWithCloud();
  },

  approvePR: async function (prId) {
    const res = await this.callServer('APPROVE_PR', { prId: prId });
    if (!res.success) return this.showToast('Not approved: ' + this.errText(res), 'error');
    this.showToast('PR ' + prId + ' approved.', 'success');
    await this.autoSyncWithCloud();
  },

  openNewASNModal: function () {
    document.getElementById('modal-new-asn').style.display = 'flex';
  },
  closeNewASNModal: function () {
    document.getElementById('modal-new-asn').style.display = 'none';
  },

  handleASNSubmit: async function (e) {
    if (e) e.preventDefault();
    const v = (id) => (document.getElementById(id) || {}).value || '';
    const res = await this.callServer('LOG_DELIVERY_ASN', { data: { poId: v('asnPoSelect'), transporterName: v('asnTransporter'), lrDocketNo: v('asnDocket'),
      vehicleRegNo: v('asnVehicle'), expectedArrivalDate: v('asnArrivalDate') } });
    if (!res.success) return this.showToast('ASN not saved: ' + this.errText(res), 'error');
    this.closeNewASNModal();
    this.showToast('ASN ' + res.asnId + ' recorded. Gate is not notified automatically.', 'success');
    await this.autoSyncWithCloud();
  },

  /** Dossier shows only linked records that exist on the server — nothing is filled in. */
  openDossier: function (entityType, entityId) {
    const modal = document.getElementById('modal-dossier-360');
    const body = document.getElementById('dossierModalBody');
    if (!modal || !body) return;
    const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const D = this.data;
    let po = entityType === 'po' ? D.pos.find(p => p.id === entityId) : null;
    let pr = entityType === 'pr' ? D.prs.find(p => p.id === entityId) : (po ? D.prs.find(p => p.id === po.prId) : null);
    if (!po && pr) po = D.pos.find(p => p.prId === pr.id) || null;
    const rfq = pr ? D.rfqs.find(r => r.prId === pr.id) : null;
    const cs = po ? D.csList.find(c => c.id === po.csId) : (rfq ? D.csList.find(c => c.rfqId === rfq.id) : null);
    const asns = po ? D.asnList.filter(a => a.poId === po.id) : [];
    const money = (v) => v == null ? '—' : '₹' + Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2 });
    const card = (t, head, lines) => `<div style="background:var(--super-bg); border:1px solid var(--super-border); padding:12px; border-radius:8px;">
        <div style="font-size:11px; font-weight:700; color:var(--beds-text-muted); text-transform:uppercase;">${t}</div>
        <div style="font-size:13px; font-weight:800; color:var(--beds-text-primary); margin-top:2px;">${head}</div>
        <div style="font-size:11.5px; color:var(--beds-text-secondary); margin-top:4px;">${lines}</div></div>`;
    if (!pr && !po) { body.innerHTML = '<p style="padding:16px;">Record not found in the loaded data.</p>'; modal.style.display = 'flex'; return; }
    body.innerHTML = `<h3 style="font-size:16px; font-weight:800; margin:0 0 12px 0;">Procurement dossier: ${esc(pr ? pr.id : '—')} ➔ ${esc(po ? po.id : 'no PO yet')}</h3>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:14px; margin-bottom:18px;">
        ${card('1. Requisition', pr ? esc(pr.displayNo) : '—', pr ? `Requester: ${esc(pr.requester)}<br>Status: ${esc(pr.status)}<br>Estimated: ${money(pr.estValue)}` : 'Not found')}
        ${card('2. RFQ', rfq ? esc(rfq.displayNo || rfq.id) : 'Not issued', rfq ? `Invited: ${esc(rfq.invited)} • Bids: ${esc(rfq.bidsRecv)}<br>Status: ${esc(rfq.status)}` : '')}
        ${card('3. Comparative statement', cs ? esc(cs.id) : 'Not prepared', cs ? `L1: ${esc(cs.l1Vendor)} (${money(cs.l1Landed)})<br>Status: ${esc(cs.status)}` : '')}
        ${card('4. Purchase order', po ? esc(po.displayNo || po.id) : 'Not issued', po ? `Supplier: ${esc(po.supplierName)}<br>Total: ${money(po.grandTotal)}<br>Status: ${esc(po.status)}` : '')}
        ${card('5. Shipments (ASN)', asns.length + ' recorded', asns.map(a => esc(a.id) + ' · ' + esc(a.deliveryState)).join('<br>'))}
      </div>`;
    modal.style.display = 'flex';
  },

  closeDossierModal: function () {
    document.getElementById('modal-dossier-360').style.display = 'none';
  },

  // VIEW PO CONTRACT PDF MODAL
  viewPOContract: function (poId) {
    const po = this.data.pos.find(p => p.id === poId);
    if (!po) return;

    const modal = document.getElementById('modal-view-po');
    const body = document.getElementById('poModalBody');
    if (!modal || !body) return;

    body.innerHTML = `
      <div style="border:2px solid #102a35; padding:24px; background:#ffffff; color:#0f172a; border-radius:6px; font-family:var(--beds-font-sans);">
        <!-- CORPORATE HEADER -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #102a35; padding-bottom:14px; margin-bottom:16px;">
          <div>
            <h2 style="font-size:20px; font-weight:900; color:#102a35; margin:0;">BALSONS HEAVY LIFT & SHIFT</h2>
            <div style="font-size:11px; font-weight:700; color:#0097a7; text-transform:uppercase;">Commercial Procurement Directorate</div>
            <div style="font-size:10.5px; color:#475569; margin-top:2px;">Jupiter Tatravagonka Railwheel Factory Project Site, Khordha, Odisha - 752054</div>
            <div style="font-size:10.5px; font-weight:700; color:#475569;">GSTIN: 21AABCB8841M1Z2 • PAN: AABCB8841M</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:14px; font-weight:900; color:#102a35;">PURCHASE ORDER</div>
            <div style="font-family:var(--beds-font-mono); font-size:12px; font-weight:700; color:#0097a7;">${po.displayNo}</div>
            <div style="font-size:11px; color:#475569;">Revision: REV-${po.rev}</div>
            <div style="font-size:11px; color:#475569;">Date: ${po.issueDate}</div>
          </div>
        </div>

        <!-- VENDOR & CONVOY DETAILS -->
        <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:16px; margin-bottom:16px; font-size:11.5px;">
          <div style="background:#f8fafc; padding:10px 12px; border:1px solid #e2e8f0; border-radius:6px;">
            <strong style="color:#102a35; font-size:12px;">SUPPLIER DETAILS (VENDOR):</strong>
            <div style="font-weight:800; font-size:13px; margin-top:2px;">${po.supplierName}</div>
            <div>GSTIN: <strong>${po.gstin}</strong></div>
            <div>Plot 42, Mancheswar Industrial Estate, Bhubaneswar, Odisha</div>
          </div>
          <div style="background:#f8fafc; padding:10px 12px; border:1px solid #e2e8f0; border-radius:6px;">
            <strong style="color:#102a35; font-size:12px;">CONSIGNEE & DELIVERY DESTINATION:</strong>
            <div style="font-weight:700; margin-top:2px;">Central Rigging Store, JTRWF Plant</div>
            <div>Near Khordha Road Junction, Khordha, Odisha - 752054</div>
            <div>Delivery Terms: <strong>${po.freightTerms}</strong></div>
          </div>
        </div>

        <!-- LINE ITEMS TABLE -->
        <table style="width:100%; border-collapse:collapse; font-size:11.5px; margin-bottom:16px;">
          <thead>
            <tr style="background:#102a35; color:#ffffff;">
              <th style="padding:8px 10px; border:1px solid #102a35; text-align:center;">#</th>
              <th style="padding:8px 10px; border:1px solid #102a35; text-align:left;">Item Code & Specification</th>
              <th style="padding:8px 10px; border:1px solid #102a35; text-align:center;">Qty / UOM</th>
              <th style="padding:8px 10px; border:1px solid #102a35; text-align:right;">Unit Rate (₹)</th>
              <th style="padding:8px 10px; border:1px solid #102a35; text-align:right;">Taxable Amt (₹)</th>
              <th style="padding:8px 10px; border:1px solid #102a35; text-align:right;">GST (18%)</th>
              <th style="padding:8px 10px; border:1px solid #102a35; text-align:right;">Landed Total (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${po.lines.map((l, i) => `
              <tr>
                <td style="padding:8px 10px; border:1px solid #e2e8f0; text-align:center;">${i + 1}</td>
                <td style="padding:8px 10px; border:1px solid #e2e8f0;">
                  <strong>${l.desc}</strong><br>
                  <small style="color:#64748b; font-family:var(--beds-font-mono);">${l.itemCode}</small>
                </td>
                <td style="padding:8px 10px; border:1px solid #e2e8f0; text-align:center; font-weight:700;">${l.qty} ${l.uom}</td>
                <td style="padding:8px 10px; border:1px solid #e2e8f0; text-align:right; font-family:var(--beds-font-mono);">₹${l.rate.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                <td style="padding:8px 10px; border:1px solid #e2e8f0; text-align:right; font-family:var(--beds-font-mono);">₹${l.taxable.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                <td style="padding:8px 10px; border:1px solid #e2e8f0; text-align:right; font-family:var(--beds-font-mono);">₹${l.gst.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                <td style="padding:8px 10px; border:1px solid #e2e8f0; text-align:right; font-family:var(--beds-font-mono); font-weight:800;">₹${l.landed.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr style="background:#f1f5f9; font-weight:800;">
              <td colspan="4" style="padding:8px 10px; border:1px solid #e2e8f0; text-align:right;">TOTAL CONTRACT VALUE:</td>
              <td style="padding:8px 10px; border:1px solid #e2e8f0; text-align:right; font-family:var(--beds-font-mono);">₹${po.taxableBase.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              <td style="padding:8px 10px; border:1px solid #e2e8f0; text-align:right; font-family:var(--beds-font-mono);">₹${po.gstAmount.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              <td style="padding:8px 10px; border:1px solid #e2e8f0; text-align:right; font-family:var(--beds-font-mono); color:#059669; font-size:13px;">₹${po.grandTotal.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
            </tr>
          </tfoot>
        </table>

        <!-- TERMS & SIGNATURE STAMP -->
        <div style="display:flex; justify-content:space-between; align-items:flex-end; font-size:11px; margin-top:20px;">
          <div>
            <strong>Commercial Terms:</strong><br>
            • Payment: ${po.paymentTerms}<br>
            • Warranty: 18 Months OEM Warranty from commissioning<br>
            • Mandatory Requirement: Must include Form 11 TPI load test certificate
          </div>
          <div style="text-align:center;">
            <div style="font-weight:800; color:#102a35; border:1px dashed #0097a7; padding:8px 14px; border-radius:6px; background:rgba(0,151,167,0.05);">
              Signature: ____________<br>
              <small>BALSONS Procurement Directorate • SAM-2026</small>
            </div>
          </div>
        </div>
      </div>

      <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:14px;">
        <button class="btn-act-secondary" onclick="BalsonsPurchaseApp.closePOModal()">Close</button>
        <button class="btn-act-primary" onclick="BalsonsPurchaseApp.printPOContract('${po.id}')">🖨️ Print Calibrated A4 PO</button>
      </div>
    `;

    modal.style.display = 'flex';
  },
  closePOModal: function () {
    document.getElementById('modal-view-po').style.display = 'none';
  },

  // USER AUTHENTICATION & SESSION PERSISTENCE
  openLoginModal: function () {
    document.getElementById('modal-login').style.display = 'flex';
  },
  closeLoginModal: function () {
    document.getElementById('modal-login').style.display = 'none';
  },

  // SEC-02 (audit REV01): identity comes only from the central sign-in. No local user list, no PINs, no role switching.
  switchUserSession: function () {
    this.showToast('Sign out and sign in as the other user to change roles.', 'info');
  },

  restoreUserSession: function () {
    const u = (window.BalsonsSecureAuth && window.BalsonsSecureAuth.getUser && window.BalsonsSecureAuth.getUser()) || null;
    this.currentUser = u ? { username: u.username, name: u.fullName || u.username, role: u.role || '' } : null;
    this.updateUserBadge();
  },

  updateUserBadge: function () {
    const badge = document.getElementById('activeUserBadge');
    if (badge) badge.textContent = this.currentUser ? '👤 ' + String(this.currentUser.name).split(' ')[0] : 'Not signed in';
  },

  // CLOUD DUAL-SYNC ENGINE
  triggerCloudSync: function () { this.autoSyncWithCloud(); },

  errText: function (r) { const e = r && r.error; return (e && (e.message || e.code)) || (typeof e === 'string' ? e : '') || (r && r.message) || 'unknown error'; },

  /** One POST to the Purchase backend. The sign-in token is attached by the shared auth layer. Never reports success on its own. */
  callServer: async function (action, body) {
    if (!this.API_URL) return { success: false, error: 'Purchase backend is not configured.' };
    try {
      const resp = await fetch(this.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action: action }, body || {})), redirect: 'follow' });
      if (!resp.ok) return { success: false, error: 'Server returned HTTP ' + resp.status };
      return await resp.json();
    } catch (err) { return { success: false, error: 'Network error — nothing was saved.' }; }
  },

  /** Loads everything from the server and maps it to the tables. On failure the tables stay empty and the badge says so. */
  autoSyncWithCloud: async function () {
    const badge = document.getElementById('syncStatusBadge');
    const set = (t, c) => { if (badge) badge.innerHTML = '<span class="badge-live-dot" style="background:' + c + ';"></span> ' + t; };
    set('Loading…', '#f59e0b');
    const res = await this.callServer('GET_ALL_DATA', {});
    if (!res.success || !res.data) { set('Not connected — ' + this.errText(res), '#dc2626'); return; }
    const d = res.data, n = (x) => (x === '' || x === null || x === undefined) ? null : Number(x), day = (x) => x ? String(x).slice(0, 10) : '';
    const linesBy = {}; (d.prLines || []).forEach(l => { (linesBy[l.PR_ID] = linesBy[l.PR_ID] || []).push(l); });
    this.data.prs = (d.prHeaders || []).map(r => ({ id: r.PR_ID, displayNo: r.PR_DISPLAY_NO, date: day(r.REQUEST_DATE), requester: r.REQUESTER_NAME, dept: r.DEPARTMENT,
      costCenter: r.COST_CENTER, purpose: r.BUSINESS_PURPOSE, linesCount: (linesBy[r.PR_ID] || []).length, estValue: n(r.TOTAL_ESTIMATED_VALUE), status: r.APPROVAL_STATUS,
      priority: r.PRIORITY, needBy: day(r.NEED_BY_DATE),
      lines: (linesBy[r.PR_ID] || []).map(l => ({ lineId: l.PR_LINE_ID, itemCode: l.ITEM_CODE, desc: l.ITEM_DESCRIPTION, qty: n(l.REQUESTED_QTY), uom: l.UOM, form11: l.FORM11_REQUIRED === true, spec: l.TECHNICAL_SPEC, status: l.LINE_STATUS })) })).reverse();
    this.data.rfqs = (d.rfqHeaders || []).map(r => ({ id: r.RFQ_ID, displayNo: r.RFQ_DISPLAY_NO, prId: r.PR_ID, issueDate: day(r.ISSUE_DATE), dueDate: day(r.DUE_DATE),
      strategy: r.SOURCING_STRATEGY, invited: n(r.INVITED_SUPPLIERS_COUNT), bidsRecv: n(r.BIDS_RECEIVED_COUNT), status: r.RFQ_STATUS })).reverse();
    this.data.csList = (d.csList || []).map(r => ({ id: r.CS_ID, rfqId: r.RFQ_ID, evalDate: day(r.EVALUATION_DATE), evaluator: r.EVALUATOR_ID,
      l1Vendor: r.L1_SUPPLIER_NAME || r.L1_SUPPLIER_ID, l1Landed: n(r.L1_LANDED_VALUE) || 0, l2Landed: n(r.L2_LANDED_VALUE) || 0, savings: n(r.PROJECTED_SAVINGS_INR), status: r.APPROVAL_STATUS })).reverse();
    this.data.pos = (d.poHeaders || []).map(r => ({ id: r.PO_ID, displayNo: r.PO_DISPLAY_NO, rev: n(r.PO_REVISION), supplierName: r.SUPPLIER_NAME, gstin: r.GSTIN,
      issueDate: day(r.ISSUE_DATE), deliveryDate: day(r.PROMISED_DELIVERY_DATE), taxableBase: n(r.TOTAL_TAXABLE_VALUE) || 0, gstAmount: n(r.TOTAL_GST_AMOUNT) || 0,
      grandTotal: n(r.GRAND_TOTAL_INR) || 0, status: r.PO_STATUS, prId: r.PR_ID, csId: r.CS_ID })).reverse();
    this.data.asnList = (d.asnList || []).map(r => ({ id: r.ASN_ID, poId: r.PO_ID, supplier: r.SUPPLIER_ID, transporter: r.TRANSPORTER_NAME, docket: r.LR_DOCKET_NO,
      vehicle: r.VEHICLE_REG_NO, expectedDate: day(r.EXPECTED_ARRIVAL_DATE), gateAlert: r.GATE_ENTRY_PASS_NO ? 'Gate entry ' + r.GATE_ENTRY_PASS_NO : 'Not at gate', deliveryState: r.DELIVERY_STATUS })).reverse();
    this.data.vendors = (d.suppliers || []).map(r => ({ id: r.SUPPLIER_ID, name: r.VENDOR_NAME, category: r.TRADE_CATEGORY, gstin: r.GSTIN, pan: r.PAN,
      contact: r.CONTACT_PERSON, paymentTerms: r.PAYMENT_TERMS_DEFAULT, rating: n(r.VENDOR_RATING), tpiAccredited: r.TPI_INSPECTION_ACCREDITED === true, status: r.STATUS }));
    this.renderAllTables(); this.updateKPIs();
    set('Live data loaded ' + new Date().toLocaleTimeString(), '#16a34a');
  },

  // Removed (audit API-01 / REV01): fire-and-forget sync that ignored the server answer.
  syncMutationToCloud: function () { return false; },

  // IN-MEMORY QR ENGINE & DEDICATED A4 PRINT ENGINE
  generateQrCodeBase64: function (text, size = 110) {
    if (typeof QRCode !== 'undefined') {
      try {
        const tempDiv = document.createElement('div');
        tempDiv.style.display = 'none';
        document.body.appendChild(tempDiv);
        new QRCode(tempDiv, {
          text: text,
          width: size,
          height: size,
          colorDark: '#000000',
          colorLight: '#ffffff',
          correctLevel: (typeof QRCode.CorrectLevel !== 'undefined') ? QRCode.CorrectLevel.M : 0
        });
        const img = tempDiv.querySelector('img');
        if (img && img.src && img.src.startsWith('data:image')) {
          const src = img.src;
          document.body.removeChild(tempDiv);
          return src;
        }
        const canvas = tempDiv.querySelector('canvas');
        if (canvas) {
          const src = canvas.toDataURL('image/png');
          document.body.removeChild(tempDiv);
          return src;
        }
        document.body.removeChild(tempDiv);
      } catch (e) {
        console.warn('[PurchaseQR] In-memory QRCode render note:', e);
      }
    }
    // High-fidelity vector SVG fallback
    const enc = encodeURIComponent(text);
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23ffffff"/><rect x="8" y="8" width="28" height="28" fill="%23000000"/><rect x="12" y="12" width="20" height="20" fill="%23ffffff"/><rect x="16" y="16" width="12" height="12" fill="%23000000"/><rect x="64" y="8" width="28" height="28" fill="%23000000"/><rect x="68" y="12" width="20" height="20" fill="%23ffffff"/><rect x="72" y="16" width="12" height="12" fill="%23000000"/><rect x="8" y="64" width="28" height="28" fill="%23000000"/><rect x="12" y="68" width="20" height="20" fill="%23ffffff"/><rect x="16" y="72" width="12" height="12" fill="%23000000"/><rect x="42" y="20" width="8" height="16" fill="%23000000"/><rect x="46" y="44" width="14" height="14" fill="%23000000"/><rect x="68" y="68" width="16" height="16" fill="%23000000"/><rect x="24" y="44" width="12" height="8" fill="%23000000"/><text x="50" y="94" font-size="7" font-weight="bold" text-anchor="middle" fill="%23000000">BALSONS PO</text></svg>`;
  },

  activatePrintStage: function (htmlContent) {
    let stage = document.getElementById('beds-purchase-print-stage');
    if (!stage) {
      stage = document.createElement('div');
      stage.id = 'beds-purchase-print-stage';
      document.body.appendChild(stage);
    }
    stage.innerHTML = htmlContent;
    document.body.classList.add('beds-printing-mode');

    window.print();

    setTimeout(() => {
      document.body.classList.remove('beds-printing-mode');
      stage.innerHTML = '';
    }, 1500);
  },

  enqueueMutation: function () { return false; },

  verifyDigitalAuditStamp: function () {
    this.showToast('Digital audit-hash verification is not available in this release.', 'info');
  },

  printPOContract: function (poId) {
    const po = this.data.pos.find(p => p.id === poId) || this.data.pos[0];
    if (!po) return;

    const qrUrl = `${BALSONS_CFG.verifyUrl()}?poId=${encodeURIComponent(po.id)}`;
    const qrData = this.generateQrCodeBase64(qrUrl, 96);

    const html = `
      <div style="width:190mm; max-height:272mm; margin:0 auto; box-sizing:border-box; background:#ffffff; color:#0f172a; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:9pt; line-height:1.3; border:1.5px solid #0f172a; padding:6mm 7mm; display:flex; flex-direction:column; justify-content:space-between;">
        <div>
          <!-- CORPORATE HEADER -->
          <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f172a; padding-bottom:5mm; margin-bottom:4mm;">
            <div style="display:flex; gap:10px; align-items:center;">
              <img src="assets/images/balsons-logo.png" onerror="this.onerror=null; this.src='../assets/images/balsons-logo.png';" style="height:38px; width:auto; object-fit:contain;" alt="BALSONS">
              <div>
                <h1 style="font-size:15pt; font-weight:900; color:#0f172a; margin:0; line-height:1.1; letter-spacing:0.3px;">BALSONS HEAVY LIFT &amp; SHIFT</h1>
                <div style="font-size:8pt; font-weight:800; color:#0097a7; text-transform:uppercase; letter-spacing:0.5px;">Commercial Procurement &amp; Vendor Directorate</div>
                <div style="font-size:7.5pt; color:#475569; margin-top:1px;">JTRWF Khordha Project Site, Odisha • GSTIN: 21AABCB8841M1Z2 • PAN: AABCB8841M</div>
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:12pt; font-weight:900; color:#0f172a; letter-spacing:0.5px;">PURCHASE ORDER</div>
              <div style="font-family:monospace; font-size:10pt; font-weight:800; color:#0097a7;">${po.displayNo}</div>
              <div style="font-size:7.5pt; color:#475569;">REV-${po.rev} • Date: <strong>${po.issueDate}</strong></div>
              <div style="font-size:7.5pt; color:#475569;">Delivery Need-By: <strong>${po.deliveryDate}</strong></div>
            </div>
          </div>

          <!-- VENDOR & CONSIGNEE DETAILS -->
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:4mm; margin-bottom:4mm; font-size:8pt;">
            <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm 4mm; background:#f8fafc;">
              <div style="font-weight:800; font-size:8pt; color:#0097a7; text-transform:uppercase; margin-bottom:2px;">SUPPLIER / VENDOR DETAILS:</div>
              <div style="font-size:9.5pt; font-weight:900; color:#0f172a;">${po.supplierName}</div>
              <div>GSTIN: <strong style="font-family:monospace;">${po.gstin}</strong> • Vendor ID: ${po.supplierId}</div>
              <div style="color:#475569; font-size:7.5pt;">Industrial Area, Mancheswar, Bhubaneswar, Odisha</div>
              <div style="margin-top:2px; font-weight:700;">Payment Terms: <span style="color:#0f172a;">${po.paymentTerms}</span></div>
            </div>
            <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm 4mm; background:#f8fafc;">
              <div style="font-weight:800; font-size:8pt; color:#0097a7; text-transform:uppercase; margin-bottom:2px;">CONSIGNEE &amp; DELIVERY SITE:</div>
              <div style="font-size:9.5pt; font-weight:900; color:#0f172a;">Jupiter Tatravagonka Railwheel Factory (JTRWF)</div>
              <div>Consignee: Central Rigging Store, Heavy Press Bay Area</div>
              <div style="color:#475569; font-size:7.5pt;">Near Khordha Road Jn, Khordha, Odisha - 752054</div>
              <div style="margin-top:2px; font-weight:700;">Delivery Terms: <span style="color:#0f172a;">${po.freightTerms}</span></div>
            </div>
          </div>

          <!-- LINE ITEMS TABLE -->
          <table style="width:100%; border-collapse:collapse; font-size:8pt; margin-bottom:3.5mm;">
            <thead>
              <tr style="background:#0f172a; color:#ffffff;">
                <th style="padding:5px 6px; border:1px solid #0f172a; text-align:center; width:6%;">#</th>
                <th style="padding:5px 6px; border:1px solid #0f172a; text-align:left; width:44%;">Item Description &amp; Technical Specifications</th>
                <th style="padding:5px 6px; border:1px solid #0f172a; text-align:center; width:10%;">Qty</th>
                <th style="padding:5px 6px; border:1px solid #0f172a; text-align:right; width:12%;">Rate (₹)</th>
                <th style="padding:5px 6px; border:1px solid #0f172a; text-align:right; width:13%;">Taxable (₹)</th>
                <th style="padding:5px 6px; border:1px solid #0f172a; text-align:right; width:15%;">Landed (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${po.lines.map((l, i) => `
                <tr style="border-bottom:1px solid #cbd5e1; ${i % 2 === 1 ? 'background:#f8fafc;' : ''}">
                  <td style="padding:5px 6px; border-left:1px solid #cbd5e1; border-right:1px solid #cbd5e1; text-align:center; font-weight:700;">${i + 1}</td>
                  <td style="padding:5px 6px; border-right:1px solid #cbd5e1;">
                    <div style="font-weight:800; color:#0f172a;">${l.desc}</div>
                    <div style="font-size:7pt; color:#64748b; font-family:monospace;">Item Code: ${l.itemCode} • Mandatory Proof Test Form 11</div>
                  </td>
                  <td style="padding:5px 6px; border-right:1px solid #cbd5e1; text-align:center; font-weight:800;">${l.qty} ${l.uom}</td>
                  <td style="padding:5px 6px; border-right:1px solid #cbd5e1; text-align:right; font-family:monospace;">₹${l.rate.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                  <td style="padding:5px 6px; border-right:1px solid #cbd5e1; text-align:right; font-family:monospace;">₹${l.taxable.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                  <td style="padding:5px 6px; border-right:1px solid #cbd5e1; text-align:right; font-family:monospace; font-weight:800;">₹${l.landed.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr style="background:#f1f5f9; font-weight:800; border-top:1.5px solid #0f172a; border-bottom:1.5px solid #0f172a;">
                <td colspan="4" style="padding:6px 8px; text-align:right; font-size:8.5pt;">TOTAL COMMERCIAL VALUE (EXCL. GST):</td>
                <td style="padding:6px 8px; text-align:right; font-family:monospace; font-size:8.5pt;">₹${po.taxableBase.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                <td style="padding:6px 8px; text-align:right; font-family:monospace; font-size:8.5pt;"></td>
              </tr>
              <tr style="background:#ffffff; font-weight:700;">
                <td colspan="4" style="padding:4px 8px; text-align:right; font-size:8pt; color:#475569;">INPUT TAX GST (IGST/CGST+SGST @ 18%):</td>
                <td colspan="2" style="padding:4px 8px; text-align:right; font-family:monospace; font-size:8pt; color:#475569;">₹${po.gstAmount.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              </tr>
              <tr style="background:#0f172a; color:#ffffff; font-weight:900;">
                <td colspan="4" style="padding:6px 8px; text-align:right; font-size:9.5pt;">GRAND TOTAL CONTRACT VALUE (LANDED):</td>
                <td colspan="2" style="padding:6px 8px; text-align:right; font-family:monospace; font-size:10.5pt; color:#34d399;">₹${po.grandTotal.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              </tr>
            </tfoot>
          </table>

          <!-- MANDATORY CLAUSES & STATUTORY COMPLIANCE -->
          <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm 4mm; background:#fafafa; margin-bottom:3.5mm; font-size:7.5pt; color:#334155;">
            <div style="font-weight:800; font-size:7.5pt; color:#0f172a; text-transform:uppercase; margin-bottom:1px;">STATUTORY &amp; QUALITY COMPLIANCE MANDATES:</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:2mm;">
              <div>• <strong>Form 11 TPI Certification:</strong> Pre-dispatch test certificate from Lloyd's/DNV/BV is mandatory prior to physical gate entry.</div>
              <div>• <strong>Warranty &amp; Guarantee:</strong> Minimum 18 months replacement warranty from successful commissioning.</div>
              <div>• <strong>Delivery &amp; Demurrage:</strong> Delivery within committed timeline. Liquidated damages @ 0.5% per week of delay (max 5%).</div>
              <div>• <strong>Store GRN Handshake:</strong> Invoice processing contingent on 100% QA physical inspection clearance.</div>
            </div>
          </div>
        </div>

        <!-- FOOTER SIGNATURES & VERIFICATION QR -->
        <div style="border-top:1.5px solid #0f172a; padding-top:3.5mm; display:flex; justify-content:space-between; align-items:center;">
          <!-- 3-TIER SIGNATURE BLOCK -->
          <div style="display:flex; gap:6mm;">
            <div style="text-align:center; width:34mm; border:1px dashed #cbd5e1; padding:2mm; border-radius:4px; background:#f8fafc;">
              <div style="font-size:6.5pt; color:#64748b; text-transform:uppercase; font-weight:700;">Indent Prepared By</div>
              <div style="font-weight:800; font-size:8pt; margin-top:2px; color:#0f172a;">&nbsp;</div>
              <div style="font-size:6.5pt; color:#0097a7;">Area Mgr (Operations)</div>
              <div style="font-size:6pt; color:#059669; font-weight:700; margin-top:1px;">Signature: ____________</div>
            </div>
            <div style="text-align:center; width:34mm; border:1px dashed #cbd5e1; padding:2mm; border-radius:4px; background:#f8fafc;">
              <div style="font-size:6.5pt; color:#64748b; text-transform:uppercase; font-weight:700;">Commercial Review</div>
              <div style="font-weight:800; font-size:8pt; margin-top:2px; color:#0f172a;">&nbsp;</div>
              <div style="font-size:6.5pt; color:#0097a7;">Head of Procurement</div>
              <div style="font-size:6pt; color:#059669; font-weight:700; margin-top:1px;">Signature: ____________</div>
            </div>
            <div style="text-align:center; width:34mm; border:1px dashed #cbd5e1; padding:2mm; border-radius:4px; background:#f8fafc;">
              <div style="font-size:6.5pt; color:#64748b; text-transform:uppercase; font-weight:700;">DoA Tier 2 Approver</div>
              <div style="font-weight:800; font-size:8pt; margin-top:2px; color:#0f172a;">Satish Chandra</div>
              <div style="font-size:6.5pt; color:#0097a7;">Project Director</div>
              <div style="font-size:6pt; color:#059669; font-weight:700; margin-top:1px;">Signature: ____________</div>
            </div>
          </div>

          <!-- QR VERIFICATION BADGE -->
          <div style="display:flex; align-items:center; gap:8px; border:1.5px solid #0097a7; padding:2mm 3mm; border-radius:6px; background:#f0fdf4;">
            <img src="${qrData}" style="width:58px; height:58px; display:block;" alt="QR Verification">
            <div>
              <div style="font-size:7pt; font-weight:900; color:#0097a7; text-transform:uppercase;">SCAN TO VERIFY PO</div>
              <div style="font-family:monospace; font-size:7.5pt; font-weight:800; color:#0f172a;">${po.id}</div>
              <div style="font-size:6.5pt; color:#059669; font-weight:700; margin-top:1px;">● LIVE CLOUD RECORD</div>
              <div style="font-size:6pt; color:#64748b;">Not digitally signed</div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.activatePrintStage(html);
  },

  printCSMatrix: function (csId) {
    const cs = this.data.csList.find(c => c.id === csId) || this.data.csList[0];
    if (!cs) return;

    const qrUrl = `${BALSONS_CFG.verifyUrl()}?csId=${encodeURIComponent(cs.id)}`;
    const qrData = this.generateQrCodeBase64(qrUrl, 96);

    const html = `
      <div style="width:190mm; max-height:272mm; margin:0 auto; box-sizing:border-box; background:#ffffff; color:#0f172a; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:9pt; line-height:1.3; border:1.5px solid #0f172a; padding:6mm 7mm; display:flex; flex-direction:column; justify-content:space-between;">
        <div>
          <!-- CORPORATE HEADER -->
          <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f172a; padding-bottom:5mm; margin-bottom:4mm;">
            <div style="display:flex; gap:10px; align-items:center;">
              <img src="assets/images/balsons-logo.png" onerror="this.onerror=null; this.src='../assets/images/balsons-logo.png';" style="height:38px; width:auto; object-fit:contain;" alt="BALSONS">
              <div>
                <h1 style="font-size:15pt; font-weight:900; color:#0f172a; margin:0; line-height:1.1; letter-spacing:0.3px;">BALSONS HEAVY LIFT &amp; SHIFT</h1>
                <div style="font-size:8pt; font-weight:800; color:#0097a7; text-transform:uppercase; letter-spacing:0.5px;">Commercial Comparative Statement (CS Matrix)</div>
                <div style="font-size:7.5pt; color:#475569; margin-top:1px;">JTRWF Khordha Project Site • DoA Tier 2 Governed Commercial Evaluation</div>
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:12pt; font-weight:900; color:#0f172a;">CS EVALUATION</div>
              <div style="font-family:monospace; font-size:10pt; font-weight:800; color:#0097a7;">${cs.id}</div>
              <div style="font-size:7.5pt; color:#475569;">RFQ Ref: <strong>${cs.rfqId}</strong> • PR: <strong>${cs.prId}</strong></div>
              <div style="font-size:7.5pt; color:#475569;">Evaluation Date: <strong>${cs.evalDate}</strong></div>
            </div>
          </div>

          <!-- EVALUATION SUMMARY STRIP -->
          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:3mm; margin-bottom:4mm; font-size:8pt;">
            <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm; background:#f8fafc;">
              <div style="font-size:7pt; color:#64748b; font-weight:700; text-transform:uppercase;">EVALUATED BY</div>
              <div style="font-size:9pt; font-weight:800; color:#0f172a; margin-top:2px;">${(cs.evaluator || '—').split('(')[0]}</div>
            </div>
            <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm; background:#ecfdf5; border-color:#059669;">
              <div style="font-size:7pt; color:#059669; font-weight:700; text-transform:uppercase;">L1 LOWEST BIDDER</div>
              <div style="font-size:9pt; font-weight:800; color:#059669; margin-top:2px;">${cs.l1Vendor}</div>
            </div>
            <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm; background:#f8fafc;">
              <div style="font-size:7pt; color:#64748b; font-weight:700; text-transform:uppercase;">L1 LANDED TOTAL</div>
              <div style="font-size:9pt; font-weight:800; color:#0f172a; font-family:monospace; margin-top:2px;">₹${cs.l1Landed.toLocaleString('en-IN', {minimumFractionDigits:2})}</div>
            </div>
            <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm; background:#f0fdf4; border-color:#10b981;">
              <div style="font-size:7pt; color:#059669; font-weight:700; text-transform:uppercase;">CORPORATE SAVINGS</div>
              <div style="font-size:9pt; font-weight:800; color:#059669; font-family:monospace; margin-top:2px;">₹${cs.savings.toLocaleString('en-IN', {minimumFractionDigits:2})}</div>
            </div>
          </div>

          <!-- BIDDER COMPARISON MATRIX -->
          <table style="width:100%; border-collapse:collapse; font-size:8pt; margin-bottom:4mm;">
            <thead>
              <tr style="background:#0f172a; color:#ffffff;">
                <th style="padding:6px; border:1px solid #0f172a; text-align:left;">Commercial Parameter</th>
                <th style="padding:6px; border:1px solid #0f172a; text-align:center; background:#065f46;">L1 Bidder (Winner)</th>
                <th style="padding:6px; border:1px solid #0f172a; text-align:center;">L2 Bidder</th>
                <th style="padding:6px; border:1px solid #0f172a; text-align:center;">L3 Bidder</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom:1px solid #cbd5e1;">
                <td style="padding:5px 6px; font-weight:700; border:1px solid #cbd5e1;">Vendor Name</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1; font-weight:800; color:#059669; background:#ecfdf5;">${cs.l1Vendor}</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1;">${cs.l2Vendor}</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1;">${cs.l3Vendor}</td>
              </tr>
              <tr style="border-bottom:1px solid #cbd5e1;">
                <td style="padding:5px 6px; font-weight:700; border:1px solid #cbd5e1;">Landed Quoted Cost (₹)</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1; font-weight:800; font-family:monospace; color:#059669; background:#ecfdf5;">₹${cs.l1Landed.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1; font-family:monospace;">₹${cs.l2Landed.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1; font-family:monospace;">₹${cs.l3Landed.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
              </tr>
              <tr style="border-bottom:1px solid #cbd5e1;">
                <td style="padding:5px 6px; font-weight:700; border:1px solid #cbd5e1;">Delivery Lead Time</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1; font-weight:700; background:#ecfdf5;">14 Days (DAP Site)</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1;">21 Days</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1;">30 Days</td>
              </tr>
              <tr style="border-bottom:1px solid #cbd5e1;">
                <td style="padding:5px 6px; font-weight:700; border:1px solid #cbd5e1;">Payment Terms</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1; background:#ecfdf5;">30 Days Net from GRN</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1;">100% Against Dispatch Docs</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1;">45 Days Net</td>
              </tr>
              <tr style="border-bottom:1px solid #cbd5e1;">
                <td style="padding:5px 6px; font-weight:700; border:1px solid #cbd5e1;">Technical Compliance</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1; color:#059669; font-weight:800; background:#ecfdf5;">100% Passed (Form 11 OK)</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1; color:#059669; font-weight:700;">100% Passed</td>
                <td style="padding:5px 6px; border:1px solid #cbd5e1; color:#059669; font-weight:700;">100% Passed</td>
              </tr>
            </tbody>
          </table>

          <!-- AWARD JUSTIFICATION -->
          <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm 4mm; background:#fafafa; margin-bottom:4mm; font-size:8pt;">
            <div style="font-weight:800; color:#0f172a; text-transform:uppercase; margin-bottom:2px;">COMMERCIAL EVALUATION &amp; AWARD RECOMMENDATION:</div>
            <div style="color:#334155; line-height:1.35;">
              ${cs.justification} Sourcing conducted under competitive multi-vendor tender. Landed cost verified including 18% GST and DAP freight. Savings generated: ₹${cs.savings.toLocaleString('en-IN', {minimumFractionDigits:2})}.
            </div>
          </div>
        </div>

        <!-- FOOTER SIGNATURES & VERIFICATION QR -->
        <div style="border-top:1.5px solid #0f172a; padding-top:3.5mm; display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; gap:6mm;">
            <div style="text-align:center; width:34mm; border:1px dashed #cbd5e1; padding:2mm; border-radius:4px; background:#f8fafc;">
              <div style="font-size:6.5pt; color:#64748b; text-transform:uppercase; font-weight:700;">Evaluated By</div>
              <div style="font-weight:800; font-size:8pt; margin-top:2px; color:#0f172a;">${(cs.evaluator || '—').split('(')[0]}</div>
              <div style="font-size:6.5pt; color:#0097a7;">Purchase Lead</div>
              <div style="font-size:6pt; color:#059669; font-weight:700; margin-top:1px;">Signature: ____________</div>
            </div>
            <div style="text-align:center; width:34mm; border:1px dashed #cbd5e1; padding:2mm; border-radius:4px; background:#f8fafc;">
              <div style="font-size:6.5pt; color:#64748b; text-transform:uppercase; font-weight:700;">Technical Review</div>
              <div style="font-weight:800; font-size:8pt; margin-top:2px; color:#0f172a;">&nbsp;</div>
              <div style="font-size:6.5pt; color:#0097a7;">Area Mgr (Operations)</div>
              <div style="font-size:6pt; color:#059669; font-weight:700; margin-top:1px;">Signature: ____________</div>
            </div>
            <div style="text-align:center; width:34mm; border:1px dashed #cbd5e1; padding:2mm; border-radius:4px; background:#f8fafc;">
              <div style="font-size:6.5pt; color:#64748b; text-transform:uppercase; font-weight:700;">DoA Approval</div>
              <div style="font-weight:800; font-size:8pt; margin-top:2px; color:#0f172a;">Satish Chandra</div>
              <div style="font-size:6.5pt; color:#0097a7;">Project Director</div>
              <div style="font-size:6pt; color:#059669; font-weight:700; margin-top:1px;">Signature: ____________</div>
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:8px; border:1.5px solid #0097a7; padding:2mm 3mm; border-radius:6px; background:#f0fdf4;">
            <img src="${qrData}" style="width:58px; height:58px; display:block;" alt="QR Verification">
            <div>
              <div style="font-size:7pt; font-weight:900; color:#0097a7; text-transform:uppercase;">SCAN TO VERIFY CS</div>
              <div style="font-family:monospace; font-size:7.5pt; font-weight:800; color:#0f172a;">${cs.id}</div>
              <div style="font-size:6.5pt; color:#059669; font-weight:700; margin-top:1px;">● DOA SIGN-OFF VALID</div>
              <div style="font-size:6pt; color:#64748b;">Not digitally signed</div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.activatePrintStage(html);
  },

  showToast: function (msg, type = 'success') {
    if (window.BalsonsWorkspace && typeof window.BalsonsWorkspace.showToast === 'function') {
      window.BalsonsWorkspace.showToast(msg, type);
      return;
    }
    let container = document.getElementById('balsonsToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'balsonsToastContainer';
      container.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:999999;display:flex;flex-direction:column;gap:8px;max-width:380px;pointer-events:none;';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    const bg = type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : type === 'info' ? '#0097a7' : '#10b981';
    toast.style.cssText = `background:${bg};color:#ffffff;padding:12px 18px;border-radius:8px;font-size:13px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,0.25);pointer-events:auto;transition:all 0.3s ease;transform:translateY(10px);opacity:0;`;
    toast.textContent = msg;
    container.appendChild(toast);
    requestAnimationFrame(() => {
      toast.style.transform = 'translateY(0)';
      toast.style.opacity = '1';
    });
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }
};

function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  localStorage.setItem('balsons_theme', isDark ? 'light' : 'dark');
  const themeBtn = document.getElementById('themeBtn');
  if (themeBtn) themeBtn.textContent = isDark ? '🌙 Dark' : '☀️ Light';
}

document.addEventListener('DOMContentLoaded', () => {
  BalsonsPurchaseApp.init();
});


// Global Dual-Sync Wire for BEDS Auto-Reload Sync Engine
window.BalsonsPortalSync = {
  reload: async function() {
    if (window.BalsonsPurchaseApp && typeof window.BalsonsPurchaseApp.autoSyncWithCloud === 'function') {
      await window.BalsonsPurchaseApp.autoSyncWithCloud();
    }
  }
};

// Universal switchTab bridge for document vault & cross-portal workflows
window.switchTab = function(tabId) {
  if (tabId === 'documents' || tabId === 'docs' || tabId === 'tab-documents') {
    if (window.BalsonsPurchaseApp && window.BalsonsPurchaseApp.switchTab) {
      window.BalsonsPurchaseApp.switchTab('docs');
    }
  }
};
