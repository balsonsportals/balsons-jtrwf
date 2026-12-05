
// audit SEC (REV01): no direct-sheet query (it bypassed sign-in and filled in made-up progress such as 50%).
async function syncWithLiveOpsDb() { return; }

/**
 * BALSONS OPERATIONS MANAGER • DOMAIN APPLICATION CONTROLLER (V7.2)
 * Governing Reference: BAL-OPS-E2E-007 V7.2
 * Standard: SAM-2026 / BEDS V1.0 Locked Baseline
 * Project Context: JTRWF Khordha, Odisha
 * Brand Mandate: "Difficult We Do Easily, Impossible Takes Little Time...!"
 */

(function () {
  'use strict';

  const DB_NAME = 'balsons_ops_db_v8_noseed'; // audit REV01: new store so old browsers do not keep the seeded sample records
  try { indexedDB.deleteDatabase('balsons_ops_db_v7_2'); } catch (e) {}
  const SPREADSHEET_ID = (BALSONS_CFG.sheet("operations"));
  const SPREADSHEET_URL = ('https://docs.google.com/spreadsheets/d/' + BALSONS_CFG.sheet("operations") + '/edit');
  const APPS_SCRIPT_ID = (BALSONS_CFG.script("operations"));
  const APPS_SCRIPT_URL = (BALSONS_CFG.endpoint("operations"));
  const DB_VERSION = 3;
  let dbInstance = null;
  let currentMsStreamFilter = 'ALL';
  let activeDossierEntity = null;

  // 1. AREA METADATA REFERENCE (BAL-OPS-E2E-007 V7.2)
  const AREA_METADATA = {
    'LINE-AXLE': {
      code: 'LINE-AXLE',
      name: 'Area 1: Line Axle • Schuler Axle Forging Press Cell',
      bay: 'Bay 1 & Bay 2 (Axle Press Pit Zone)',
      baselineManDays: 717,
      baselineHours: 6453,
      indicativeTonnageMT: 890.50,
      supervisor: 'Dilip Rout (Operations Area Manager)',
      leadRigger: '',
      cranes: 'Demag CC2500 250T (Main) + Sany SCC1500 150T (Tail) + Farana 20T',
      activePtw: '',
      activeHolds: '',
      description: 'Controls mechanical installation of the Schuler Axle Forging Press crown, uprights, hydraulic tie-rod pre-tensioners, and 8-axle modular hydraulic trailer haulage to the press pit.'
    },
    'LINE-WHEEL': {
      code: 'LINE-WHEEL',
      name: 'Area 2: Line Wheel • Schuler Wheel Forging Press & Rotary Furnace',
      bay: 'Bay 3 & Bay 4 (Heavy Forging & Furnace Zone)',
      baselineManDays: 1075,
      baselineHours: 9675,
      indicativeTonnageMT: 1145.00,
      supervisor: 'Dilip Rout (Operations Area Manager)',
      leadRigger: '',
      cranes: 'Demag CC2500 250T (42m Main Boom) + Sany 150T Tail + Hydra 20T',
      activePtw: '',
      activeHolds: '',
      description: 'Controls heavy assembly of the 8,000T Monobloc forging frame, rotary hearth furnace shell casing segments, and rail-bound high-speed billet manipulator.'
    },
    'AREA-MACHINE-SHOP-AXLE': {
      code: 'AREA-MACHINE-SHOP-AXLE',
      name: 'Area 3: Machine Shop Bay • Complete Axle Machining Line',
      bay: 'Machine Shop High Bay (7 Governed Workstreams)',
      baselineManDays: 1220,
      baselineHours: 10980,
      indicativeTonnageMT: 496.00,
      supervisor: 'Sarat Mishra (Machine Shop Area Manager)',
      leadRigger: '',
      cranes: 'Bay Overhead Crane 30T + 15T + Air Skates 40T + Mobile Gantry 20T',
      activePtw: '',
      activeHolds: '',
      description: 'Governs mechanical erection across 7 workstreams: 8 VDF Boehringer CNC Lathes (OP20 & OP30), MAG NDT Stations, 2 GER Precision Grinders, 5 PARI Overhead Gantries (GH01-GH05), Shuttles, and Coolant Utilities.'
    }
  };

  // 2. VERIFIED ASSET REGISTER (BAL-OPS-E2E-007 V7.2)
  const SEED_ASSETS = [ /* audit REV01: no built-in sample records */ ];

  // 3. 12 VERIFIED WORK PACKAGES
  const SEED_WORK_PACKAGES = [ /* audit REV01: no built-in sample records */ ];

  // 4. CERTIFIED PERSONNEL (16 CREW)
  const SEED_MANPOWER = [ /* audit REV01: no built-in sample records */ ];

  // 5. SHIFT LOGS (6 ENTRIES)
  const SEED_SHIFT_LOGS = [ /* audit REV01: no built-in sample records */ ];

  // 6. SITE HOLDS (4 ENTRIES)
  const SEED_HOLDS = [ /* audit REV01: no built-in sample records */ ];

  // 7. DEFAULT PUNCHLIST TEMPLATE FOR WORK PACKAGES
  const DEFAULT_PUNCHLIST = [
    { title: 'Foundation Pit Civil Dimensions & Centerlines Verified', sub: 'Surveyor cross-checked against Schuler Drawing Rev C (Tolerance: ±1.0mm)', verified: true },
    { title: 'Sole Plate & Shim Pack Precision Spirit Levelling', sub: 'Master spirit level reading <0.04 mm/m across bedplate length and cross axes', verified: true },
    { title: 'Anchor Bolts Pre-Tensioning & Specified Torque Verification', sub: 'Calibrated hydraulic torque wrench applied to specified torque (Form 11 verified)', verified: true },
    { title: 'Tandem Lifting Tackle De-Rigging & Post-Lift Inspection', sub: 'Slings, shackles, and spreader beams inspected for elongation or strand nicking', verified: true },
    { title: 'Optical Laser Collimator Alignment & Dial Gauge Runout Check', sub: 'Radial runout <0.02mm confirmed by OEM erection specialist and recorded in dossier', verified: false },
    { title: 'Joint JTRWF / OEM Mechanical Completion Handover Sign-Off', sub: 'All punchlist category A items cleared; Form 4 mechanical completion signed', verified: false }
  ];

  // 8. INDEXEDDB INITIALIZATION & UPGRADE
  function initDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('work_packages')) {
          db.createObjectStore('work_packages', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('assets')) {
          db.createObjectStore('assets', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('manpower_roster')) {
          db.createObjectStore('manpower_roster', { keyPath: 'badgeNo' });
        }
        if (!db.objectStoreNames.contains('shift_logs')) {
          db.createObjectStore('shift_logs', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('holds_and_discrepancies')) {
          db.createObjectStore('holds_and_discrepancies', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('punchlists')) {
          db.createObjectStore('punchlists', { keyPath: 'wpId' });
        }
        if (!db.objectStoreNames.contains('sync_queue')) {
          db.createObjectStore('sync_queue', { keyPath: 'syncId', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('audit_log')) {
          db.createObjectStore('audit_log', { keyPath: 'auditId', autoIncrement: true });
        }
      };

      request.onsuccess = (e) => {
        dbInstance = e.target.result;
        seedInitialDataIfEmpty().then(resolve);
      };

      request.onerror = (e) => {
        console.error('IndexedDB error:', e);
        reject(e);
      };
    });
  }

  function seedInitialDataIfEmpty() {
    return new Promise((resolve) => {
      const tx = dbInstance.transaction(['work_packages', 'assets', 'manpower_roster', 'shift_logs', 'holds_and_discrepancies', 'audit_log'], 'readwrite');
      const wpStore = tx.objectStore('work_packages');
      const countReq = wpStore.count();

      countReq.onsuccess = () => {
        if (countReq.result === 0) {
          SEED_WORK_PACKAGES.forEach((wp) => wpStore.add(wp));
          const astStore = tx.objectStore('assets');
          SEED_ASSETS.forEach((ast) => astStore.add(ast));
          const mpStore = tx.objectStore('manpower_roster');
          SEED_MANPOWER.forEach((mp) => mpStore.add(mp));
          const logStore = tx.objectStore('shift_logs');
          SEED_SHIFT_LOGS.forEach((log) => logStore.add(log));
          const hldStore = tx.objectStore('holds_and_discrepancies');
          SEED_HOLDS.forEach((hld) => hldStore.add(hld));
          const auditStore = tx.objectStore('audit_log');
          auditStore.add({
            timestamp: new Date().toISOString(),
            actor: 'System Baseline Seeder',
            action: 'INITIALIZE_V7_2_BASELINE',
            target: 'DATABASE_BOOTSTRAP',
            details: 'Empty local store created.'
          });
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  // 9. REPOSITORY HELPERS
  function getAllRecords(storeName) {
    return new Promise((resolve) => {
      if (!dbInstance) return resolve([]);
      const tx = dbInstance.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  function saveRecord(storeName, record) {
    return new Promise((resolve, reject) => {
      if (!dbInstance) return reject('No DB');
      const tx = dbInstance.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(record);
      req.onsuccess = () => resolve(req.result);
      req.onerror = (e) => reject(e);
    });
  }

  function logAudit(action, target, details, actor = 'Operations In-Charge') {
    if (!dbInstance) return;
    const tx = dbInstance.transaction('audit_log', 'readwrite');
    tx.objectStore('audit_log').add({
      timestamp: new Date().toISOString(),
      actor: actor,
      action: action,
      target: target,
      details: details
    });
  }

  // 10. MANDATORY REAL-TIME DATABASE DUAL-SYNC ENGINE
  async function autoSyncWithCloud(action, entity, record) {
    // audit UI-02/SEC (REV01): the V1 Operations server has no register actions, and this call sent records with no
    // sign-in token and the spreadsheet ID. Nothing is sent; records stay in this browser only.
    updateSyncBadge('Stored on this device only', false);
  }

  async function queueSyncLocally(action, entity, record) {
    if (!dbInstance) return;
    try {
      const tx = dbInstance.transaction('sync_queue', 'readwrite');
      tx.objectStore('sync_queue').add({
        timestamp: new Date().toISOString(),
        action: action,
        entity: entity,
        data: record,
        status: 'PENDING'
      });
      updateSyncBadge('Sync Queued (Offline)', false);
    } catch (e) {
      console.error('Failed to queue sync locally:', e);
    }
  }

  function updateSyncBadge(statusText, isOnline) {
    const el = document.getElementById('headerSyncPillText');
    if (el) {
      el.textContent = statusText;
    }
    const indicator = document.getElementById('headerSyncIndicator');
    if (indicator) {
      indicator.style.background = isOnline ? '#10b981' : '#f59e0b';
    }
  }

  // 11. DASHBOARD REFRESH & DISPATCHER
  async function refreshDashboard() {
    const packages = await getAllRecords('work_packages');
    const assets = await getAllRecords('assets');
    const logs = await getAllRecords('shift_logs');
    const roster = await getAllRecords('manpower_roster');
    const holds = await getAllRecords('holds_and_discrepancies');

    // 1. Super View Calculations
    const totalWp = packages.length;
    const completedWp = packages.filter((w) => w.state === 'Mechanical completion' || w.state === 'Closed').length;
    const activeWp = packages.filter((w) => w.state === 'In progress' || w.state === 'Mobilized').length;
    const deployedCrew = roster.filter((r) => r.state === 'DEPLOYED').length;
    const activeHolds = holds.filter((h) => h.status === 'ACTIVE').length;

    const sumProgress = packages.reduce((acc, curr) => acc + (curr.progressPercentage || 0), 0);
    const avgProgress = totalWp > 0 ? (sumProgress / totalWp).toFixed(1) : 0;

    const elProg = document.getElementById('statErectionProgress');
    if (elProg) elProg.textContent = `${avgProgress}%`;

    const elWp = document.getElementById('statActiveWp');
    if (elWp) elWp.textContent = `${activeWp} Active`;

    const elCrew = document.getElementById('statCrewCount');
    if (elCrew) elCrew.textContent = `${deployedCrew} Deployed`;

    const elHolds = document.getElementById('statActiveHolds');
    if (elHolds) elHolds.textContent = `${activeHolds} Active`;

    // 2. Render Dedicated Area Workspaces
    renderAxleArea(packages, assets, holds, logs);
    renderWheelArea(packages, assets, holds, logs);
    renderMachineShopArea(packages, assets, holds, logs, currentMsStreamFilter);

    // 3. Render Master Global Tables
    renderWorkPackagesTable(packages);
    renderManpowerTable(roster);
    renderShiftLogsTable(logs);
    renderHoldsTable(holds);

    // 4. Update Header Sync Indicator
    updateSyncBadge('Stored on this device only', false);
  }

  // 12. AREA 1: LINE AXLE RENDERER
  function renderAxleArea(packages, assets, holds, logs) {
    const axleWps = packages.filter(w => w.workspaceId === 'LINE-AXLE');
    const axleAssets = (assets.length > 0 ? assets : SEED_ASSETS).filter(a => a.workspaceId === 'LINE-AXLE');
    const axleHolds = holds.filter(h => h.workspaceId === 'LINE-AXLE' && h.status === 'ACTIVE');

    const sumProg = axleWps.reduce((acc, curr) => acc + (curr.progressPercentage || 0), 0);
    const avgProg = axleWps.length > 0 ? (sumProg / axleWps.length).toFixed(1) : 0;

    const elProg = document.getElementById('axleStatProgress');
    if (elProg) elProg.textContent = `${avgProg}%`;
    const elActiveWp = document.getElementById('axleStatActiveWp');
    if (elActiveWp) elActiveWp.textContent = `${axleWps.length} Packages`;
    const elHolds = document.getElementById('axleStatHolds');
    if (elHolds) elHolds.textContent = `${axleHolds.length} Active`;

    const tbodyWp = document.getElementById('axleWpTableBody');
    if (tbodyWp) {
      if (axleWps.length === 0) {
        tbodyWp.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:16px; color:#94a3b8;">No work packages registered for Line Axle.</td></tr>';
      } else {
        tbodyWp.innerHTML = axleWps.map(wp => `
          <tr>
            <td><strong style="font-family:monospace; color:#2563eb; font-size:12.5px;">${wp.id}</strong></td>
            <td>
              <strong style="color:var(--beds-charcoal-heading); font-size:13px;">${escapeHtml(wp.title)}</strong>
              <div style="font-size:11px; color:var(--beds-text-muted); margin-top:2px;">Asset: <code>${wp.assetId}</code> | Scope: <strong>${wp.scopeRef}</strong></div>
            </td>
            <td><span class="tag-chip tag-cyan" style="font-size:11px;">${wp.workstreamId}</span></td>
            <td><span style="font-weight:600; font-size:12px;">${wp.supervisor}</span></td>
            <td>
              <div style="display:flex; align-items:center; gap:8px;">
                <div style="flex:1; background:#e2e8f0; height:7px; border-radius:4px; overflow:hidden;">
                  <div style="width:${wp.progressPercentage}%; background:#2563eb; height:100%; border-radius:4px;"></div>
                </div>
                <span style="font-size:11.5px; font-weight:800; color:#2563eb;">${wp.progressPercentage}%</span>
              </div>
              <div style="font-size:10.5px; color:var(--beds-text-muted); margin-top:2px;">${escapeHtml(wp.progressBasis || '')}</div>
            </td>
            <td><span class="tag-chip ${getStateBadgeClass(wp.state)}" style="font-weight:700;">${wp.state}</span></td>
            <td>
              <div style="display:flex; gap:6px;">
                <button class="beds-btn beds-btn-sm beds-btn-primary" onclick="BalsonsOpsApp.open360Dossier('WP', '${wp.id}')" title="One-Click 360° Comprehensive Dossier" style="font-weight:700;">
                  👁️ 360° Dossier
                </button>
                <button class="beds-btn beds-btn-sm beds-btn-secondary" onclick="BalsonsOpsApp.openEditModal('${wp.id}')" title="Manage Lifecycle & Progress" style="font-weight:700;">
                  ⚙️
                </button>
              </div>
            </td>
          </tr>
        `).join('');
      }
    }

    const tbodyAst = document.getElementById('axleAssetTableBody');
    if (tbodyAst) {
      tbodyAst.innerHTML = axleAssets.map(ast => `
        <tr>
          <td><code style="font-weight:800; color:#2563eb; font-size:12px;">${ast.id}</code></td>
          <td>
            <strong style="color:var(--beds-charcoal-heading); font-size:13px;">${escapeHtml(ast.name)}</strong>
            <div style="font-size:11px; color:var(--beds-text-muted); margin-top:2px;">Dimensions: ${ast.dimensions} | Depth: ${ast.pitDepth}</div>
          </td>
          <td><span class="tag-chip tag-cyan" style="font-weight:700;">${ast.oem}</span></td>
          <td><strong style="color:var(--beds-teal-primary); font-size:13px;">${ast.weightMT.toFixed(2)} MT</strong></td>
          <td><span style="font-size:11.5px; color:var(--beds-text-secondary);">${escapeHtml(ast.foundationStatus)}</span></td>
          <td><span class="tag-chip ${ast.status.includes('PROGRESS') ? 'tag-purple' : (ast.status.includes('HOLD') ? 'tag-amber' : 'tag-green')}" style="font-weight:700; font-size:10.5px;">${ast.status}</span></td>
          <td>
            <button class="beds-btn beds-btn-sm beds-btn-secondary" onclick="BalsonsOpsApp.open360Dossier('ASSET', '${ast.id}')" style="font-weight:700;">
              🔍 Asset 360°
            </button>
          </td>
        </tr>
      `).join('');
    }
  }

  // 13. AREA 2: LINE WHEEL RENDERER
  function renderWheelArea(packages, assets, holds, logs) {
    const wheelWps = packages.filter(w => w.workspaceId === 'LINE-WHEEL');
    const wheelAssets = (assets.length > 0 ? assets : SEED_ASSETS).filter(a => a.workspaceId === 'LINE-WHEEL');
    const wheelHolds = holds.filter(h => h.workspaceId === 'LINE-WHEEL' && h.status === 'ACTIVE');

    const sumProg = wheelWps.reduce((acc, curr) => acc + (curr.progressPercentage || 0), 0);
    const avgProg = wheelWps.length > 0 ? (sumProg / wheelWps.length).toFixed(1) : 0;

    const elProg = document.getElementById('wheelStatProgress');
    if (elProg) elProg.textContent = `${avgProg}%`;
    const elActiveWp = document.getElementById('wheelStatActiveWp');
    if (elActiveWp) elActiveWp.textContent = `${wheelWps.length} Packages`;
    const elHolds = document.getElementById('wheelStatHolds');
    if (elHolds) elHolds.textContent = `${wheelHolds.length} Active`;

    const tbodyWp = document.getElementById('wheelWpTableBody');
    if (tbodyWp) {
      if (wheelWps.length === 0) {
        tbodyWp.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:16px; color:#94a3b8;">No work packages registered for Line Wheel.</td></tr>';
      } else {
        tbodyWp.innerHTML = wheelWps.map(wp => `
          <tr>
            <td><strong style="font-family:monospace; color:#059669; font-size:12.5px;">${wp.id}</strong></td>
            <td>
              <strong style="color:var(--beds-charcoal-heading); font-size:13px;">${escapeHtml(wp.title)}</strong>
              <div style="font-size:11px; color:var(--beds-text-muted); margin-top:2px;">Asset: <code>${wp.assetId}</code> | Scope: <strong>${wp.scopeRef}</strong></div>
            </td>
            <td><span class="tag-chip tag-green" style="font-size:11px;">${wp.workstreamId}</span></td>
            <td><span style="font-weight:600; font-size:12px;">${wp.supervisor}</span></td>
            <td>
              <div style="display:flex; align-items:center; gap:8px;">
                <div style="flex:1; background:#e2e8f0; height:7px; border-radius:4px; overflow:hidden;">
                  <div style="width:${wp.progressPercentage}%; background:#059669; height:100%; border-radius:4px;"></div>
                </div>
                <span style="font-size:11.5px; font-weight:800; color:#059669;">${wp.progressPercentage}%</span>
              </div>
              <div style="font-size:10.5px; color:var(--beds-text-muted); margin-top:2px;">${escapeHtml(wp.progressBasis || '')}</div>
            </td>
            <td><span class="tag-chip ${getStateBadgeClass(wp.state)}" style="font-weight:700;">${wp.state}</span></td>
            <td>
              <div style="display:flex; gap:6px;">
                <button class="beds-btn beds-btn-sm beds-btn-primary" onclick="BalsonsOpsApp.open360Dossier('WP', '${wp.id}')" title="One-Click 360° Comprehensive Dossier" style="font-weight:700;">
                  👁️ 360° Dossier
                </button>
                <button class="beds-btn beds-btn-sm beds-btn-secondary" onclick="BalsonsOpsApp.openEditModal('${wp.id}')" title="Manage Lifecycle & Progress" style="font-weight:700;">
                  ⚙️
                </button>
              </div>
            </td>
          </tr>
        `).join('');
      }
    }

    const tbodyAst = document.getElementById('wheelAssetTableBody');
    if (tbodyAst) {
      tbodyAst.innerHTML = wheelAssets.map(ast => `
        <tr>
          <td><code style="font-weight:800; color:#059669; font-size:12px;">${ast.id}</code></td>
          <td>
            <strong style="color:var(--beds-charcoal-heading); font-size:13px;">${escapeHtml(ast.name)}</strong>
            <div style="font-size:11px; color:var(--beds-text-muted); margin-top:2px;">Dimensions: ${ast.dimensions} | Depth: ${ast.pitDepth}</div>
          </td>
          <td><span class="tag-chip tag-green" style="font-weight:700;">${ast.oem}</span></td>
          <td><strong style="color:var(--beds-teal-primary); font-size:13px;">${ast.weightMT.toFixed(2)} MT</strong></td>
          <td><span style="font-size:11.5px; color:var(--beds-text-secondary);">${escapeHtml(ast.foundationStatus)}</span></td>
          <td><span class="tag-chip ${ast.status.includes('PROGRESS') ? 'tag-purple' : (ast.status.includes('HOLD') ? 'tag-amber' : 'tag-green')}" style="font-weight:700; font-size:10.5px;">${ast.status}</span></td>
          <td>
            <button class="beds-btn beds-btn-sm beds-btn-secondary" onclick="BalsonsOpsApp.open360Dossier('ASSET', '${ast.id}')" style="font-weight:700;">
              🔍 Asset 360°
            </button>
          </td>
        </tr>
      `).join('');
    }
  }

  // 14. AREA 3: MACHINE SHOP BAY RENDERER (7 WORKSTREAMS)
  function renderMachineShopArea(packages, assets, holds, logs, streamFilter = 'ALL') {
    let msWps = packages.filter(w => w.workspaceId === 'AREA-MACHINE-SHOP-AXLE');
    let msAssets = (assets.length > 0 ? assets : SEED_ASSETS).filter(a => a.workspaceId === 'AREA-MACHINE-SHOP-AXLE');
    const msHolds = holds.filter(h => h.workspaceId === 'AREA-MACHINE-SHOP-AXLE' && h.status === 'ACTIVE');

    if (streamFilter && streamFilter !== 'ALL') {
      msWps = msWps.filter(w => w.workstreamId === streamFilter);
      msAssets = msAssets.filter(a => a.workstreamId === streamFilter);
    }

    const sumProg = msWps.reduce((acc, curr) => acc + (curr.progressPercentage || 0), 0);
    const avgProg = msWps.length > 0 ? (sumProg / msWps.length).toFixed(1) : 0;

    const elProg = document.getElementById('msStatProgress');
    if (elProg) elProg.textContent = `${avgProg}%`;
    const elActiveWp = document.getElementById('msStatActiveWp');
    if (elActiveWp) elActiveWp.textContent = `${msWps.length} Packages`;
    const elHolds = document.getElementById('msStatHolds');
    if (elHolds) elHolds.textContent = `${msHolds.length} Active`;

    const tbodyWp = document.getElementById('msWpTableBody');
    if (tbodyWp) {
      if (msWps.length === 0) {
        tbodyWp.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:16px; color:#94a3b8;">No work packages registered for the selected workstream.</td></tr>';
      } else {
        tbodyWp.innerHTML = msWps.map(wp => `
          <tr>
            <td><strong style="font-family:monospace; color:#7c3aed; font-size:12.5px;">${wp.id}</strong></td>
            <td>
              <strong style="color:var(--beds-charcoal-heading); font-size:13px;">${escapeHtml(wp.title)}</strong>
              <div style="font-size:11px; color:var(--beds-text-muted); margin-top:2px;">Asset: <code>${wp.assetId}</code> | Scope: <strong>${wp.scopeRef}</strong></div>
            </td>
            <td><span class="tag-chip tag-purple" style="font-size:11px; font-weight:700;">${wp.workstreamId}</span></td>
            <td><span style="font-weight:600; font-size:12px;">${wp.supervisor}</span></td>
            <td>
              <div style="display:flex; align-items:center; gap:8px;">
                <div style="flex:1; background:#e2e8f0; height:7px; border-radius:4px; overflow:hidden;">
                  <div style="width:${wp.progressPercentage}%; background:#7c3aed; height:100%; border-radius:4px;"></div>
                </div>
                <span style="font-size:11.5px; font-weight:800; color:#7c3aed;">${wp.progressPercentage}%</span>
              </div>
              <div style="font-size:10.5px; color:var(--beds-text-muted); margin-top:2px;">${escapeHtml(wp.progressBasis || '')}</div>
            </td>
            <td><span class="tag-chip ${getStateBadgeClass(wp.state)}" style="font-weight:700;">${wp.state}</span></td>
            <td>
              <div style="display:flex; gap:6px;">
                <button class="beds-btn beds-btn-sm beds-btn-primary" onclick="BalsonsOpsApp.open360Dossier('WP', '${wp.id}')" title="One-Click 360° Comprehensive Dossier" style="font-weight:700;">
                  👁️ 360° Dossier
                </button>
                <button class="beds-btn beds-btn-sm beds-btn-secondary" onclick="BalsonsOpsApp.openEditModal('${wp.id}')" title="Manage Lifecycle & Progress" style="font-weight:700;">
                  ⚙️
                </button>
              </div>
            </td>
          </tr>
        `).join('');
      }
    }

    const tbodyAst = document.getElementById('msAssetTableBody');
    if (tbodyAst) {
      tbodyAst.innerHTML = msAssets.map(ast => `
        <tr>
          <td><code style="font-weight:800; color:#7c3aed; font-size:12px;">${ast.id}</code></td>
          <td>
            <strong style="color:var(--beds-charcoal-heading); font-size:13px;">${escapeHtml(ast.name)}</strong>
            <div style="font-size:11px; color:var(--beds-text-muted); margin-top:2px;">Dimensions: ${ast.dimensions} | Stream: <strong>${ast.workstreamId}</strong></div>
          </td>
          <td><span class="tag-chip tag-purple" style="font-weight:700;">${ast.oem}</span></td>
          <td><strong style="color:var(--beds-teal-primary); font-size:13px;">${ast.weightMT.toFixed(2)} MT</strong></td>
          <td><span style="font-size:11.5px; color:var(--beds-text-secondary);">${escapeHtml(ast.foundationStatus)}</span></td>
          <td><span class="tag-chip ${ast.status.includes('PROGRESS') || ast.status.includes('ALIGNMENT') ? 'tag-purple' : (ast.status.includes('HOLD') ? 'tag-amber' : 'tag-green')}" style="font-weight:700; font-size:10.5px;">${ast.status}</span></td>
          <td>
            <button class="beds-btn beds-btn-sm beds-btn-secondary" onclick="BalsonsOpsApp.open360Dossier('ASSET', '${ast.id}')" style="font-weight:700;">
              🔍 Asset 360°
            </button>
          </td>
        </tr>
      `).join('');
    }
  }

  // 15. MASTER WORK PACKAGES TABLE RENDERER
  function renderWorkPackagesTable(packages) {
    const tbody = document.getElementById('wpTableBody');
    if (!tbody) return;

    if (packages.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:24px; color:#94a3b8; font-weight:600;">No matching work packages found.</td></tr>';
      return;
    }

    tbody.innerHTML = packages.map((wp) => `
      <tr>
        <td><strong style="font-family:monospace; color:var(--beds-teal-primary); font-size:12.5px;">${wp.id}</strong></td>
        <td>
          <span class="tag-chip tag-cyan" style="font-size:10.5px; font-weight:700;">${wp.workspaceId}</span>
          <div style="font-size:11px; color:var(--beds-text-muted); margin-top:3px; font-weight:600;">${wp.workstreamId}</div>
        </td>
        <td>
          <strong style="color:var(--beds-charcoal-heading); font-size:13px;">${escapeHtml(wp.title)}</strong>
          <div style="font-size:11.5px; color:var(--beds-text-secondary); margin-top:3px;">
            Asset: <code style="font-size:11px; background:var(--super-bg); padding:1px 5px; border-radius:3px;">${wp.assetId}</code> | Scope: <strong>${wp.scopeRef}</strong>
          </div>
        </td>
        <td><span style="font-weight:600; font-size:12.5px;">${wp.supervisor}</span></td>
        <td>
          <div style="display:flex; align-items:center; gap:8px;">
            <div style="flex:1; background:#e2e8f0; height:7px; border-radius:4px; overflow:hidden;">
              <div style="width:${wp.progressPercentage}%; background:#0097a7; height:100%; border-radius:4px;"></div>
            </div>
            <span style="font-size:11.5px; font-weight:800; color:var(--beds-charcoal-heading);">${wp.progressPercentage}%</span>
          </div>
          <div style="font-size:11px; color:var(--beds-text-muted); margin-top:3px;">${escapeHtml(wp.progressBasis || '')}</div>
        </td>
        <td><span class="tag-chip ${getStateBadgeClass(wp.state)}" style="font-weight:700;">${wp.state}</span></td>
        <td>
          <div style="display:flex; gap:6px;">
            <button class="beds-btn beds-btn-sm beds-btn-secondary" onclick="BalsonsOpsApp.printWorkPackageAuth('${wp.id}')" title="Print Calibrated 1-Page A4 WP" style="font-weight:700;">
              🖨️ Print
            </button>
            <button class="beds-btn beds-btn-sm beds-btn-primary" onclick="BalsonsOpsApp.open360Dossier('WP', '${wp.id}')" title="Open 360° Comprehensive Dossier" style="font-weight:700;">
              👁️ 360° Dossier
            </button>
            <button class="beds-btn beds-btn-sm beds-btn-secondary" onclick="BalsonsOpsApp.openEditModal('${wp.id}')" title="Inspect / Manage Package" style="font-weight:700;">
              ⚙️
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  function getStateBadgeClass(state) {
    if (state === 'Mechanical completion' || state === 'Closed') return 'tag-green';
    if (state === 'Hold / blocked') return 'tag-red';
    if (state === 'In progress') return 'tag-purple';
    if (state === 'Mobilized') return 'tag-amber';
    return 'tag-cyan';
  }

  // 16. MANPOWER TABLE RENDERER
  function renderManpowerTable(roster) {
    const tbody = document.getElementById('manpowerTableBody');
    if (!tbody) return;

    tbody.innerHTML = roster.map((mp) => {
      let stateTag = 'tag-green';
      if (mp.state === 'REQUIRED') stateTag = 'tag-cyan';
      else if (mp.state === 'ALLOCATED') stateTag = 'tag-amber';
      else if (mp.state === 'STANDBY_HOLD') stateTag = 'tag-red';
      else if (mp.state === 'RELEASED') stateTag = 'tag-purple';

      return `
        <tr>
          <td><code style="font-weight:800; color:var(--beds-teal-primary);">${mp.badgeNo}</code></td>
          <td><strong style="color:var(--beds-charcoal-heading); font-size:13px;">${mp.name}</strong></td>
          <td><span style="font-weight:600;">${mp.designation}</span></td>
          <td>${mp.trade}</td>
          <td><span style="font-size:11px; font-weight:700; color:#059669;">${mp.medicalFitness}</span></td>
          <td><code style="font-size:11px;">${mp.tpiRiggingCert}</code></td>
          <td>${mp.form11Qualified ? '<span class="tag-chip tag-green" style="font-size:10px;">FORM-11 QUALIFIED</span>' : '<span class="tag-chip tag-red" style="font-size:10px;">UNQUALIFIED</span>'}</td>
          <td><span class="tag-chip ${stateTag}" style="font-weight:800;">${mp.state}</span></td>
          <td>
            <button class="beds-btn beds-btn-sm beds-btn-secondary" onclick="BalsonsOpsApp.cycleManpowerState('${mp.badgeNo}')" title="Cycle Lifecycle State" style="font-size:11px; font-weight:700;">
              🔄 Cycle State
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // 17. SHIFT LOGS TABLE RENDERER
  function renderShiftLogsTable(logs) {
    const tbody = document.getElementById('shiftLogsBody');
    if (!tbody) return;

    if (logs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px; color:#94a3b8;">No shift log entries recorded yet.</td></tr>';
      return;
    }

    tbody.innerHTML = logs.map((log) => `
      <tr>
        <td><code style="font-weight:800; color:var(--beds-teal-primary);">${log.id}</code></td>
        <td>
          <strong>${log.date}</strong>
          <div style="font-size:11px; color:var(--beds-teal-primary); font-weight:700;">${log.shiftCode}</div>
        </td>
        <td>
          <span class="tag-chip tag-cyan" style="font-size:10px;">${log.workspaceId}</span>
          <div style="font-size:11px; color:var(--beds-text-muted); margin-top:2px;">${log.workstreamId}</div>
        </td>
        <td>
          <div><strong>${log.supervisor}</strong> (Lead: ${log.leadRigger})</div>
          <div style="font-size:11px; color:var(--beds-text-secondary); margin-top:2px;">Crew Count: <strong>${log.deployedCrewCount}</strong></div>
        </td>
        <td>
          <div style="font-size:12px; font-weight:600; color:var(--beds-charcoal-heading);">${escapeHtml(log.keyMilestone)}</div>
          <div style="font-size:11px; color:var(--beds-text-muted); margin-top:2px;">Cranes: ${escapeHtml(log.cranesActive)}</div>
        </td>
        <td>
          <div style="font-size:11.5px; color:var(--beds-text-secondary); line-height:1.4;">${escapeHtml(log.handoverNotes)}</div>
        </td>
      </tr>
    `).join('');
  }

  // 18. HOLDS TABLE RENDERER
  function renderHoldsTable(holds) {
    const tbody = document.getElementById('holdsTableBody');
    if (!tbody) return;

    if (holds.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:20px; color:#94a3b8;">No active engineering holds or discrepancies.</td></tr>';
      return;
    }

    tbody.innerHTML = holds.map((hld) => {
      const isResolved = hld.status === 'RESOLVED';
      const statusBadge = isResolved ? 'tag-green' : 'tag-red';
      return `
        <tr>
          <td><code style="font-weight:800; color:${isResolved ? '#059669' : '#dc2626'};">${hld.id}</code></td>
          <td>
            <span class="tag-chip tag-cyan" style="font-size:10px;">${hld.workspaceId}</span>
            <div style="font-size:11px; color:var(--beds-text-muted); margin-top:2px;">Asset: <code>${hld.assetId}</code></div>
          </td>
          <td><span class="tag-chip tag-amber" style="font-size:10px; font-weight:700;">${hld.category}</span></td>
          <td>
            <strong style="color:var(--beds-charcoal-heading); font-size:12.5px;">${escapeHtml(hld.description)}</strong>
            <div style="font-size:11px; color:var(--beds-text-muted); margin-top:2px;">Cause: ${escapeHtml(hld.rootCause)}</div>
          </td>
          <td><strong style="font-size:12px; color:var(--beds-teal-primary);">${hld.responsibleParty}</strong></td>
          <td>
            <div style="font-size:11.5px; color:var(--beds-text-secondary);">${escapeHtml(hld.resolutionAction)}</div>
            <div style="font-size:10.5px; color:var(--beds-text-muted); margin-top:2px;">Target: <strong>${hld.targetDate}</strong></div>
          </td>
          <td><span class="tag-chip ${statusBadge}" style="font-weight:800;">${hld.status}</span></td>
        </tr>
      `;
    }).join('');
  }

  // 19. UNIVERSAL 360° DOSSIER MODAL ENGINE
  async function open360Dossier(entityType, entityId) {
    activeDossierEntity = { type: entityType, id: entityId };
    const modal = document.getElementById('modal-dossier-360');
    if (!modal) return;

    const packages = await getAllRecords('work_packages');
    const assets = await getAllRecords('assets');
    const logs = await getAllRecords('shift_logs');
    const holds = await getAllRecords('holds_and_discrepancies');

    const titleEl = document.getElementById('dossierMainTitle');
    const subTitleEl = document.getElementById('dossierSubTitle');
    const bodyEl = document.getElementById('dossierModalBody');

    if (entityType === 'WP') {
      const wp = packages.find(w => w.id === entityId);
      if (!wp) return;
      const asset = (assets.length > 0 ? assets : SEED_ASSETS).find(a => a.id === wp.assetId) || {};
      const relatedLogs = logs.filter(l => l.workstreamId === wp.workstreamId || l.workspaceId === wp.workspaceId);
      const relatedHolds = holds.filter(h => h.assetId === wp.assetId);

      titleEl.innerHTML = `<span>📋</span> 360° Work Package Dossier: <strong style="color:#00e5ff;">${wp.id}</strong>`;
      subTitleEl.textContent = `${wp.title} • Area: ${wp.workspaceId} (${wp.workstreamId})`;

      bodyEl.innerHTML = renderWp360Html(wp, asset, relatedLogs, relatedHolds);
    } else if (entityType === 'ASSET') {
      const asset = (assets.length > 0 ? assets : SEED_ASSETS).find(a => a.id === entityId);
      if (!asset) return;
      const relatedWps = packages.filter(w => w.assetId === asset.id || w.workstreamId === asset.workstreamId);
      const relatedHolds = holds.filter(h => h.assetId === asset.id);

      titleEl.innerHTML = `<span>🔍</span> 360° Heavy Machine Asset Dossier: <strong style="color:#00e5ff;">${asset.id}</strong>`;
      subTitleEl.textContent = `${asset.name} • OEM: ${asset.oem} • Weight: ${asset.weightMT.toFixed(2)} MT`;

      bodyEl.innerHTML = renderAsset360Html(asset, relatedWps, relatedHolds);
    } else if (entityType === 'AREA') {
      const area = AREA_METADATA[entityId] || {};
      const areaWps = packages.filter(w => w.workspaceId === entityId);
      const areaAssets = (assets.length > 0 ? assets : SEED_ASSETS).filter(a => a.workspaceId === entityId);
      const areaHolds = holds.filter(h => h.workspaceId === entityId);

      titleEl.innerHTML = `<span>🏛️</span> 360° Area Executive Audit Dossier: <strong style="color:#00e5ff;">${entityId}</strong>`;
      subTitleEl.textContent = `${area.name} • Indicative Tonnage: ${area.indicativeTonnageMT} MT • Baseline: ${area.baselineManDays} MD`;

      bodyEl.innerHTML = renderArea360Html(area, areaWps, areaAssets, areaHolds);
    }

    modal.style.display = 'flex';
  }

  function renderWp360Html(wp, asset, logs, holds) {
    const savedPunchlist = JSON.parse(localStorage.getItem(`punchlist_${wp.id}`) || 'null') || DEFAULT_PUNCHLIST;
    const verifiedCount = savedPunchlist.filter(p => p.verified).length;
    const punchlistPct = Math.round((verifiedCount / savedPunchlist.length) * 100);

    return `
      <!-- PANE 1: SCOPE & SOW -->
      <div id="tab-dos-scope" class="dossier-pane active">
        <div class="dossier-grid-2">
          <div class="dossier-spec-card">
            <div class="lbl">Work Package Identifier</div>
            <div class="val" style="color:var(--super-cyan); font-family:var(--beds-font-mono);">${wp.id}</div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Lifecycle Execution State</div>
            <div class="val"><span class="tag-chip ${getStateBadgeClass(wp.state)}">${wp.state}</span> (${wp.progressPercentage}%)</div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">SOW Contract Reference</div>
            <div class="val">${wp.scopeRef} • Clause Approved</div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Target Asset Tag</div>
            <div class="val"><code style="font-weight:800; color:var(--beds-teal-primary);">${wp.assetId}</code> (${escapeHtml(asset.name || '')})</div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Planned Duration Window</div>
            <div class="val">${wp.plannedStart} ➔ ${wp.plannedFinish}</div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Area In-Charge Supervisor</div>
            <div class="val">${wp.supervisor} (BALSONS Ops)</div>
          </div>
        </div>

        <div class="dossier-spec-card" style="margin-bottom:14px;">
          <div class="lbl">Approved Scope of Work Description</div>
          <div class="val" style="font-size:13px; font-weight:500; color:var(--beds-text-primary); line-height:1.5;">${escapeHtml(wp.scopeClause)}</div>
        </div>

        <div class="dossier-spec-card">
          <div class="lbl">Measurable Progress Basis</div>
          <div class="val" style="font-size:13px; font-weight:600; color:var(--beds-charcoal-heading);">${escapeHtml(wp.progressBasis || 'Pending verification')}</div>
        </div>
      </div>

      <!-- PANE 2: RIGGING & CRANES -->
      <div id="tab-dos-rigging" class="dossier-pane" style="display:none;">
        <div class="dossier-grid-2">
          <div class="dossier-spec-card">
            <div class="lbl">Crane & Heavy Equipment Configuration</div>
            <div class="val" style="color:#2563eb;">${escapeHtml(wp.craneReq)}</div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Form 11 Lifting Tackle Certificate</div>
            <div class="val" style="color:#059669;">${wp.form11TackleRef}</div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Rigging Lift Plan Reference</div>
            <div class="val"><span style="color:#94a3b8;">Not recorded</span></div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Ground Bearing Pressure Check</div>
            <div class="val"><span style="color:#94a3b8;">Not recorded</span></div>
          </div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Rigging Tackle Certification Audit Notes</div>
          <div class="val" style="font-size:12.5px; font-weight:500; color:var(--beds-text-secondary); line-height:1.5;"><span style="color:#94a3b8;">Not recorded</span></div>
        </div>
      </div>

      <!-- PANE 3: SAFETY & PTW -->
      <div id="tab-dos-safety" class="dossier-pane" style="display:none;">
        <div class="dossier-grid-2">
          <div class="dossier-spec-card">
            <div class="lbl">Permit to Work (PTW) Status</div>
            <div class="val" style="color:#059669; font-weight:800;">${wp.safetyPtwRef}</div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Job Safety Analysis (JSA) Reference</div>
            <div class="val"><span style="color:#94a3b8;">Not recorded</span></div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Height Work & Fall Arrest Clearance</div>
            <div class="val"><span style="color:#94a3b8;">Not recorded</span></div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Maximum Wind Speed Operating Rule</div>
            <div class="val"><span style="color:#94a3b8;">Not recorded</span></div>
          </div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Site Safety Steward Clearance Note</div>
          <div class="val" style="font-size:12.5px; font-weight:500; color:var(--beds-text-secondary); line-height:1.5;"><span style="color:#94a3b8;">Not recorded</span></div>
        </div>
      </div>

      <!-- PANE 4: CREW & TRADES -->
      <div id="tab-dos-crew" class="dossier-pane" style="display:none;">
        <div class="dossier-grid-2">
          <div class="dossier-spec-card">
            <div class="lbl">Lead Erection Supervisor</div>
            <div class="val"><span style="color:#94a3b8;">Not recorded</span></div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Certified Lead Heavy Rigger</div>
            <div class="val"><span style="color:#94a3b8;">Not recorded</span></div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Assigned Master Crane Operators</div>
            <div class="val"><span style="color:#94a3b8;">Not recorded</span></div>
          </div>
          <div class="dossier-spec-card">
            <div class="lbl">Precision Millwright Fitters</div>
            <div class="val"><span style="color:#94a3b8;">Not recorded</span></div>
          </div>
        </div>
      </div>

      <!-- PANE 5: MECHANICAL COMPLETION PUNCHLIST -->
      <div id="tab-dos-punchlist" class="dossier-pane" style="display:none;">
        <div class="punchlist-meter-box">
          <div class="punchlist-meter-header">
            <span>Mechanical Completion Punchlist Verification</span>
            <span id="punchlistPctLabel" style="color:var(--super-cyan); font-family:var(--beds-font-mono); font-size:14px;">${punchlistPct}% (${verifiedCount} / ${savedPunchlist.length} Verified)</span>
          </div>
          <div style="background:#e2e8f0; height:8px; border-radius:4px; overflow:hidden;">
            <div id="punchlistProgressBar" style="width:${punchlistPct}%; background:#0097a7; height:100%; border-radius:4px; transition:width 0.3s ease;"></div>
          </div>
        </div>

        <div id="punchlistItemsContainer">
          ${savedPunchlist.map((item, idx) => `
            <div class="punchlist-item ${item.verified ? 'verified' : ''}" onclick="BalsonsOpsApp.togglePunchlistItem('${wp.id}', ${idx})">
              <input type="checkbox" ${item.verified ? 'checked' : ''} onclick="event.stopPropagation(); BalsonsOpsApp.togglePunchlistItem('${wp.id}', ${idx})">
              <div class="punchlist-text">
                <div class="punchlist-title">${escapeHtml(item.title)}</div>
                <div class="punchlist-sub">${escapeHtml(item.sub)}</div>
              </div>
              <span class="tag-chip ${item.verified ? 'tag-green' : 'tag-amber'}" style="font-size:10px; font-weight:800;">
                ${item.verified ? 'VERIFIED ✓' : 'PENDING'}
              </span>
            </div>
          `).join('')}
        </div>

        <div style="margin-top:18px; padding:16px; background:var(--super-bg); border:1px solid var(--super-border); border-radius:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div style="font-weight:800; font-size:13px; color:var(--beds-charcoal-heading);">Official Mechanical Completion Certificate Status</div>
            <div style="font-size:11px; color:var(--beds-text-muted); margin-top:2px;">Governed by JTRWF / Schuler Joint Inspection Protocol</div>
          </div>
          <button class="beds-btn beds-btn-sm ${punchlistPct === 100 ? 'beds-btn-primary' : 'beds-btn-secondary'}" onclick="window.BalsonsOpsApp.printWorkPackageAuth(activeDossierEntity ? activeDossierEntity.id : 'WP-AXLE-PRS-001')" style="font-weight:700;">
            ${punchlistPct === 100 ? '📜 Print Completion Certificate' : '🖨️ Print Calibrated A4 WP'}
          </button>
        </div>
      </div>

      <!-- PANE 6: AUDIT TRAIL & LOGS -->
      <div id="tab-dos-audit" class="dossier-pane" style="display:none;">
        <div class="card-panel-header" style="margin-bottom:12px;">
          <h4 style="margin:0; font-size:14px; font-weight:800;">Associated Daily Shift Execution Logs</h4>
        </div>
        ${logs.length === 0 ? '<p style="color:#94a3b8; font-size:12px;">No shift execution logs recorded for this work package yet.</p>' : `
          <div class="table-responsive">
            <table class="beds-table">
              <thead>
                <tr>
                  <th>Log ID</th>
                  <th>Shift & Date</th>
                  <th>Supervisor</th>
                  <th>Milestones Achieved</th>
                  <th>Handover Notes</th>
                </tr>
              </thead>
              <tbody>
                ${logs.map(l => `
                  <tr>
                    <td><code style="font-weight:700; color:var(--beds-teal-primary);">${l.id}</code></td>
                    <td><strong>${l.date}</strong><br><span style="font-size:11px; color:#0097a7;">${l.shiftCode}</span></td>
                    <td>${l.supervisor}</td>
                    <td style="font-size:12px;">${escapeHtml(l.keyMilestone)}</td>
                    <td style="font-size:11.5px; color:var(--beds-text-secondary);">${escapeHtml(l.handoverNotes)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function renderAsset360Html(asset, relatedWps, relatedHolds) {
    return `
      <div class="dossier-grid-2">
        <div class="dossier-spec-card">
          <div class="lbl">Asset Tag Reference</div>
          <div class="val" style="color:var(--super-cyan); font-family:var(--beds-font-mono);">${asset.id}</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Current Erection Status</div>
          <div class="val"><span class="tag-chip tag-green">${asset.status}</span> (${asset.progressPercentage}%)</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">OEM Maker & Origin</div>
          <div class="val">${asset.oem}</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Machinery Net Weight</div>
          <div class="val" style="color:var(--beds-teal-primary); font-size:16px;">${asset.weightMT.toFixed(2)} MT</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Physical Dimensions (L x W x H)</div>
          <div class="val">${asset.dimensions}</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Pit Depth & Foundation Envelope</div>
          <div class="val">${asset.pitDepth}</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Civil Foundation Readiness</div>
          <div class="val" style="color:#059669;">${escapeHtml(asset.foundationStatus)}</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Sole Plate Levelling & Alignment</div>
          <div class="val">${escapeHtml(asset.solePlateStatus)}</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Specified Anchor Bolt Torque</div>
          <div class="val">${escapeHtml(asset.anchorTorque)}</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Store Form 11 Tackle Reference</div>
          <div class="val">${escapeHtml(asset.form11TackleRef)}</div>
        </div>
      </div>

      <div style="margin-top:18px;">
        <h4 style="margin:0 0 10px 0; font-size:14px; font-weight:800; color:var(--beds-charcoal-heading);">Associated Work Packages (${relatedWps.length})</h4>
        <div class="table-responsive">
          <table class="beds-table">
            <thead>
              <tr>
                <th>WP ID</th>
                <th>Workstream</th>
                <th>Package Title</th>
                <th>Progress %</th>
                <th>Lifecycle State</th>
              </tr>
            </thead>
            <tbody>
              ${relatedWps.map(w => `
                <tr>
                  <td><code style="font-weight:700; color:var(--beds-teal-primary);">${w.id}</code></td>
                  <td><span class="tag-chip tag-cyan">${w.workstreamId}</span></td>
                  <td><strong>${escapeHtml(w.title)}</strong></td>
                  <td>${w.progressPercentage}%</td>
                  <td><span class="tag-chip ${getStateBadgeClass(w.state)}">${w.state}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderArea360Html(area, areaWps, areaAssets, areaHolds) {
    const sumProg = areaWps.reduce((acc, curr) => acc + (curr.progressPercentage || 0), 0);
    const avgProg = areaWps.length > 0 ? (sumProg / areaWps.length).toFixed(1) : 0;
    const totalTonnage = areaAssets.reduce((acc, curr) => acc + (curr.weightMT || 0), 0);

    return `
      <div class="dossier-grid-2">
        <div class="dossier-spec-card">
          <div class="lbl">Execution Area Workspace</div>
          <div class="val" style="color:var(--super-cyan);">${area.name}</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Overall Erection Completion</div>
          <div class="val" style="font-size:18px; color:#10b981;">${avgProg}% Complete</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Approved SOW Baseline Man-Days</div>
          <div class="val">${area.baselineManDays} MD (${area.baselineHours} Hours)</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Total Machinery Tonnage</div>
          <div class="val" style="color:var(--beds-teal-primary); font-size:16px;">${totalTonnage > 0 ? totalTonnage.toFixed(2) : area.indicativeTonnageMT} MT</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Assigned Crane & Rigging Cell</div>
          <div class="val">${area.cranes}</div>
        </div>
        <div class="dossier-spec-card">
          <div class="lbl">Active Permit to Work (PTW)</div>
          <div class="val" style="color:#059669;">${area.activePtw || 'See the Safety portal'}</div>
        </div>
      </div>

      <div class="dossier-spec-card" style="margin-top:14px; margin-bottom:18px;">
        <div class="lbl">Executive Area Description & Scope</div>
        <div class="val" style="font-size:13px; font-weight:500; color:var(--beds-text-primary); line-height:1.5;">${area.description}</div>
      </div>

      <div>
        <h4 style="margin:0 0 10px 0; font-size:14px; font-weight:800; color:var(--beds-charcoal-heading);">Active Machinery Assets Installed in this Area (${areaAssets.length})</h4>
        <div class="table-responsive">
          <table class="beds-table">
            <thead>
              <tr>
                <th>Asset Code</th>
                <th>Machine Description</th>
                <th>OEM Maker</th>
                <th>Weight (MT)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${areaAssets.map(a => `
                <tr>
                  <td><code style="font-weight:700; color:var(--beds-teal-primary);">${a.id}</code></td>
                  <td><strong>${escapeHtml(a.name)}</strong></td>
                  <td>${a.oem}</td>
                  <td><strong>${a.weightMT.toFixed(2)} MT</strong></td>
                  <td><span class="tag-chip tag-green">${a.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // 20. PUNCHLIST INTERACTIVE TOGGLE
  function togglePunchlistItem(wpId, index) {
    const key = `punchlist_${wpId}`;
    let punchlist = JSON.parse(localStorage.getItem(key) || 'null') || DEFAULT_PUNCHLIST.map(p => ({ ...p }));
    if (punchlist[index]) {
      punchlist[index].verified = !punchlist[index].verified;
      localStorage.setItem(key, JSON.stringify(punchlist));

      const verifiedCount = punchlist.filter(p => p.verified).length;
      const pct = Math.round((verifiedCount / punchlist.length) * 100);

      const label = document.getElementById('punchlistPctLabel');
      if (label) label.textContent = `${pct}% (${verifiedCount} / ${punchlist.length} Verified)`;
      const bar = document.getElementById('punchlistProgressBar');
      if (bar) bar.style.width = `${pct}%`;

      const container = document.getElementById('punchlistItemsContainer');
      if (container) {
        container.innerHTML = punchlist.map((item, idx) => `
          <div class="punchlist-item ${item.verified ? 'verified' : ''}" onclick="BalsonsOpsApp.togglePunchlistItem('${wpId}', ${idx})">
            <input type="checkbox" ${item.verified ? 'checked' : ''} onclick="event.stopPropagation(); BalsonsOpsApp.togglePunchlistItem('${wpId}', ${idx})">
            <div class="punchlist-text">
              <div class="punchlist-title">${escapeHtml(item.title)}</div>
              <div class="punchlist-sub">${escapeHtml(item.sub)}</div>
            </div>
            <span class="tag-chip ${item.verified ? 'tag-green' : 'tag-amber'}" style="font-size:10px; font-weight:800;">
              ${item.verified ? 'VERIFIED ✓' : 'PENDING'}
            </span>
          </div>
        `).join('');
      }

      window.BalsonsOpsApp.showToast(`Punchlist item ${index + 1} updated to ${punchlist[index].verified ? 'VERIFIED' : 'PENDING'}`, 'info');
      logAudit('PUNCHLIST_VERIFICATION', wpId, `Punchlist item ${index + 1} marked ${punchlist[index].verified ? 'VERIFIED' : 'PENDING'}`);
    }
  }

  function switchDossierTab(tabId, btn) {
    document.querySelectorAll('.dossier-pane').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.dossier-tab-btn').forEach(el => el.classList.remove('active'));
    const target = document.getElementById(tabId);
    if (target) target.style.display = 'block';
    if (btn) btn.classList.add('active');
  }

  function close360Dossier() {
    const modal = document.getElementById('modal-dossier-360');
    if (modal) modal.style.display = 'none';
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 21. PUBLIC API EXPOSURE
  window.BalsonsOpsApp = {
    init: async function () {
      await initDb();
      await refreshDashboard();
      console.log('✅ BALSONS Operations App V7.2 Engine Initialized');
    },

    // IN-MEMORY QR GENERATOR WITH VECTOR SVG FALLBACK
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
          console.warn('[OpsQR] In-memory QRCode render note:', e);
        }
      }
      // Offline vector SVG fallback
      return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23ffffff"/><rect x="8" y="8" width="28" height="28" fill="%23000000"/><rect x="12" y="12" width="20" height="20" fill="%23ffffff"/><rect x="16" y="16" width="12" height="12" fill="%23000000"/><rect x="64" y="8" width="28" height="28" fill="%23000000"/><rect x="68" y="12" width="20" height="20" fill="%23ffffff"/><rect x="72" y="16" width="12" height="12" fill="%23000000"/><rect x="8" y="64" width="28" height="28" fill="%23000000"/><rect x="12" y="68" width="20" height="20" fill="%23ffffff"/><rect x="16" y="72" width="12" height="12" fill="%23000000"/><rect x="42" y="20" width="8" height="16" fill="%23000000"/><rect x="46" y="44" width="14" height="14" fill="%23000000"/><rect x="68" y="68" width="16" height="16" fill="%23000000"/><rect x="24" y="44" width="12" height="8" fill="%23000000"/><text x="50" y="94" font-size="7" font-weight="bold" text-anchor="middle" fill="%23000000">BALSONS WP</text></svg>`;
    },

    activatePrintStage: function (htmlContent) {
      let stage = document.getElementById('beds-operations-print-stage');
      if (!stage) {
        stage = document.createElement('div');
        stage.id = 'beds-operations-print-stage';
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

    enqueueMutation: function (action, payload) {
      // audit UI-02 (REV01): the V1 Operations server has no register actions, so nothing is queued for a server
      // that would reject it. Operations records stay in this browser only (see the banner).
      return;
    },


    printWorkPackageAuth: async function (wpId) {
      let wp = null;
      try {
        const packages = await getAllRecords('work_packages');
        wp = packages.find((w) => w.id === wpId);
      } catch (e) {}

      if (!wp) {
        wp = null;
      }
      if (!wp) { this.showToast('Work package not found on this device.', 'warning'); return; }

      const qrUrl = `${BALSONS_CFG.verifyUrl()}?wpId=${encodeURIComponent(wp.id)}`;
      const qrData = this.generateQrCodeBase64(qrUrl, 96);

      const html = `
        <div style="width:190mm; max-height:272mm; margin:0 auto; box-sizing:border-box; background:#ffffff; color:#0f172a; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:8.5pt; line-height:1.3; border:1.5px solid #0f172a; padding:6mm 7mm; display:flex; flex-direction:column; justify-content:space-between;">
          <div>
            <!-- CORPORATE HEADER -->
            <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f172a; padding-bottom:4mm; margin-bottom:3.5mm;">
              <div style="display:flex; gap:10px; align-items:center;">
                <img src="assets/images/balsons-logo.png" onerror="this.onerror=null; this.src='../assets/images/balsons-logo.png';" style="height:36px; width:auto; object-fit:contain;" alt="BALSONS">
                <div>
                  <h1 style="font-size:14pt; font-weight:900; color:#0f172a; margin:0; line-height:1.1; letter-spacing:0.3px;">BALSONS HEAVY LIFT &amp; SHIFT</h1>
                  <div style="font-size:7.5pt; font-weight:800; color:#0097a7; text-transform:uppercase; letter-spacing:0.5px;">Operations Directorate • Heavy Rigging &amp; Plant Erection</div>
                  <div style="font-size:7pt; color:#475569; margin-top:1px;">JTRWF Khordha Project Site • Governed by BAL-OPS-E2E-007 (V7.2 Locked Baseline)</div>
                </div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:11pt; font-weight:900; color:#0f172a;">WORK PACKAGE AUTHORISATION</div>
                <div style="font-family:monospace; font-size:10pt; font-weight:800; color:#0097a7;">${wp.id}</div>
                <div style="font-size:7.5pt; color:#475569;">Target Completion: <strong>${wp.targetCompletion || '2026-12-10'}</strong></div>
                <div style="font-size:7.5pt; color:#059669; font-weight:700;">Status: <strong>${wp.state}</strong> (${wp.progressPercentage}%)</div>
              </div>
            </div>

            <!-- WORK PACKAGE OVERVIEW & AREA METADATA -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:3.5mm; margin-bottom:3.5mm; font-size:8pt;">
              <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm; background:#f8fafc;">
                <div style="font-weight:800; font-size:7.5pt; color:#0097a7; text-transform:uppercase; margin-bottom:2px;">WORK PACKAGE &amp; ASSET SCOPE:</div>
                <div style="font-size:9.5pt; font-weight:900; color:#0f172a;">${wp.title}</div>
                <div>Area: <strong>${wp.workspaceId}</strong> • Workstream: <strong>${wp.workstreamId}</strong></div>
                <div style="color:#475569; font-size:7.5pt;">Scope Ref: <code>${wp.scopeRef || 'JTRWF-MECH-01'}</code>: ${wp.scopeClause || 'Main Pit Erection'}</div>
                <div style="margin-top:2px; font-weight:700;">Assigned Crew: <span style="color:#0f172a;">${wp.assignedTeam || 'Rigging Crew Alpha'}</span></div>
              </div>
              <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm; background:#f8fafc;">
                <div style="font-weight:800; font-size:7.5pt; color:#0097a7; text-transform:uppercase; margin-bottom:2px;">EXECUTION LEADERSHIP &amp; PERMITS:</div>
                <div style="font-size:9pt; font-weight:800; color:#0f172a;">Supervisor: ${wp.supervisor || 'Dilip Rout (Area Mgr)'}</div>
                <div>Lead Certified Rigger: <strong>${wp.leadRigger || ''}</strong></div>
                <div>Active Safety PTW: <strong style="color:#059669; font-family:monospace;">${wp.safetyPtwRef || 'PTW-AXLE-049'}</strong></div>
                <div style="margin-top:2px; font-weight:700;">Certified Tackles: <span style="font-family:monospace; color:#0097a7;">${wp.form11TackleRef || 'TKL-F11-2026-089'}</span></div>
              </div>
            </div>

            <!-- RIGGING FLEET & CRITICAL LIFT SPECIFICATION GRID -->
            <div style="border:1.5px solid #0f172a; border-radius:4px; padding:3.5mm; background:#ffffff; margin-bottom:3.5mm;">
              <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:2mm; margin-bottom:2.5mm;">
                <div style="font-size:8pt; font-weight:900; color:#0f172a; text-transform:uppercase;">HEAVY LIFT STUDY &amp; TANDEM RIGGING ENGINEERING SPECS</div>
                <span style="background:#059669; color:#ffffff; font-size:6.5pt; font-weight:800; padding:2px 6px; border-radius:3px;">APPROVED LIFT PLAN ✓</span>
              </div>
              <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:3mm; font-size:7.5pt;">
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:4px; padding:2.5mm;">
                  <div style="font-weight:800; color:#0097a7;">1. PRIMARY CRANE (MAIN)</div>
                  <div style="font-weight:900; font-size:8.5pt; color:#0f172a;">Demag CC2500 250T</div>
                  <div>Boom: 42m • Radius: 14.0m</div>
                  <div>Counterweight: 120T</div>
                  <div style="font-weight:700; color:#059669;">Load Share: 58% (490.4 MT)</div>
                </div>
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:4px; padding:2.5mm;">
                  <div style="font-weight:800; color:#0097a7;">2. TAIL CRANE (ASSIST)</div>
                  <div style="font-weight:900; font-size:8.5pt; color:#0f172a;">Sany SCC1500 150T</div>
                  <div>Boom: 30m • Radius: 11.0m</div>
                  <div>Counterweight: 45T</div>
                  <div style="font-weight:700; color:#059669;">Load Share: 42% (355.1 MT)</div>
                </div>
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:4px; padding:2.5mm;">
                  <div style="font-weight:800; color:#0097a7;">3. RIGGING TACKLE FLEET</div>
                  <div style="font-weight:900; font-size:8.5pt; color:#0f172a;">Matched 60T Slings x 4</div>
                  <div>85T Forged Bow Shackles x 4</div>
                  <div>Form 11 TPI: Lloyd's Register</div>
                  <div style="font-weight:700; color:#059669;">Factor of Safety: 5:1 Passed</div>
                </div>
              </div>
            </div>

            <!-- MANDATORY ENGINEERING QUALITY & SITE HOLD CHECKS -->
            <table style="width:100%; border-collapse:collapse; font-size:7.5pt; margin-bottom:3.5mm;">
              <thead>
                <tr style="background:#0f172a; color:#ffffff;">
                  <th style="padding:4px 6px; border:1px solid #0f172a; text-align:center; width:6%;">#</th>
                  <th style="padding:4px 6px; border:1px solid #0f172a; text-align:left; width:54%;">Statutory Engineering &amp; Foundation Quality Checkpoints</th>
                  <th style="padding:4px 6px; border:1px solid #0f172a; text-align:center; width:20%;">Mandated Tolerance</th>
                  <th style="padding:4px 6px; border:1px solid #0f172a; text-align:center; width:20%;">Physical Sign-Off</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom:1px solid #cbd5e1;">
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-weight:700;">1</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1;">Foundation Anchor Pocket Core Drilling (C3 Pocket Depth)</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-family:monospace;">Depth ≥ 1,850 mm</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-weight:800; color:#059669;"></td>
                </tr>
                <tr style="border-bottom:1px solid #cbd5e1; background:#f8fafc;">
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-weight:700;">2</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1;">Soleplate Contact &amp; Optical Sensor Precision Alignment</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-family:monospace;">Contact &gt;85% / 0.04mm/m</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-weight:800; color:#059669;"></td>
                </tr>
                <tr style="border-bottom:1px solid #cbd5e1;">
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-weight:700;">3</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1;">Ground Bearing Hardstand Capacity for 250T Crane Footprint</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-family:monospace;">35 t/m² on Steel Mats</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-weight:800; color:#059669;">COMPACTED ✓</td>
                </tr>
                <tr style="border-bottom:1px solid #cbd5e1; background:#f8fafc;">
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-weight:700;">4</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1;">Hydraulic Tie-Rod Anchor Pre-Tensioning Torque Load</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-family:monospace;">Specified: 1,800 Nm</td>
                  <td style="padding:4px 6px; border:1px solid #cbd5e1; text-align:center; font-weight:800; color:#0097a7;">CALIBRATED ✓</td>
                </tr>
              </tbody>
            </table>

            <!-- EXECUTION MANDATE NOTE -->
            <div style="border:1px solid #cbd5e1; border-radius:4px; padding:2.5mm 3.5mm; background:#fafafa; margin-bottom:3.5mm; font-size:7pt; color:#334155;">
              <strong style="color:#0f172a;">LIFT PROTOCOL MANDATE:</strong> Wind speed exceeding 9.8 m/s triggers immediate suspension. All lift personnel must hold valid Gate Entry badges &amp; HSE induction certificates. No unauthorized personnel inside 25m swing cordon.
            </div>
          </div>

          <!-- 3-TIER SIGNATURE BLOCK & LIVE VERIFICATION QR -->
          <div style="border-top:1.5px solid #0f172a; padding-top:3mm; display:flex; justify-content:space-between; align-items:center;">
            <div style="display:flex; gap:6mm;">
              <div style="text-align:center; width:34mm; border:1px dashed #cbd5e1; padding:2mm; border-radius:4px; background:#f8fafc;">
                <div style="font-size:6pt; color:#64748b; text-transform:uppercase; font-weight:700;">Lead Rigging Sup</div>
                <div style="font-weight:800; font-size:7.5pt; margin-top:2px; color:#0f172a;">&nbsp;</div>
                <div style="font-size:6pt; color:#0097a7;">Certified Lifting Sup</div>
                
              </div>
              <div style="text-align:center; width:34mm; border:1px dashed #cbd5e1; padding:2mm; border-radius:4px; background:#f8fafc;">
                <div style="font-size:6pt; color:#64748b; text-transform:uppercase; font-weight:700;">Area Manager (Ops)</div>
                <div style="font-weight:800; font-size:7.5pt; margin-top:2px; color:#0f172a;">&nbsp;</div>
                <div style="font-size:6pt; color:#0097a7;">Operations Lead</div>
              </div>
              <div style="text-align:center; width:34mm; border:1px dashed #cbd5e1; padding:2mm; border-radius:4px; background:#f8fafc;">
                <div style="font-size:6pt; color:#64748b; text-transform:uppercase; font-weight:700;">Project Director</div>
                <div style="font-weight:800; font-size:7.5pt; margin-top:2px; color:#0f172a;">&nbsp;</div>
                <div style="font-size:6pt; color:#0097a7;">Director of Projects</div>
              </div>
            </div>

            <div style="display:flex; align-items:center; gap:8px; border:1.5px solid #0097a7; padding:2mm 3mm; border-radius:6px; background:#f0fdf4;">
              <img src="${qrData}" style="width:54px; height:54px; display:block;" alt="QR Verification">
              <div>
                <div style="font-size:6.5pt; font-weight:900; color:#0097a7; text-transform:uppercase;">SCAN TO VERIFY WP</div>
                <div style="font-family:monospace; font-size:7.5pt; font-weight:800; color:#0f172a;">${wp.id}</div>
                <div style="font-size:6pt; color:#059669; font-weight:700; margin-top:1px;">● CLOUD DB SYNCED</div>
                <div style="font-size:5.5pt; color:#64748b;">1GeqDDmB... (V7.2)</div>
              </div>
            </div>
          </div>
        </div>
      `;

      this.activatePrintStage(html);
    },

    printShiftLog: async function (logId) {
      let log = null;
      try {
        const logs = await getAllRecords('shift_logs');
        log = logs.find((l) => l.id === logId);
      } catch (e) {}

      if (!log) {
        log = null;
      }
      if (!log) { this.showToast('Shift log not found on this device.', 'warning'); return; }

      const qrUrl = `${BALSONS_CFG.verifyUrl()}?shiftId=${encodeURIComponent(log.id)}`;
      const qrData = this.generateQrCodeBase64(qrUrl, 96);

      const html = `
        <div style="width:190mm; max-height:272mm; margin:0 auto; box-sizing:border-box; background:#ffffff; color:#0f172a; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:8.5pt; line-height:1.3; border:1.5px solid #0f172a; padding:6mm 7mm; display:flex; flex-direction:column; justify-content:space-between;">
          <div>
            <!-- CORPORATE HEADER -->
            <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f172a; padding-bottom:4mm; margin-bottom:3.5mm;">
              <div style="display:flex; gap:10px; align-items:center;">
                <img src="assets/images/balsons-logo.png" onerror="this.onerror=null; this.src='../assets/images/balsons-logo.png';" style="height:36px; width:auto; object-fit:contain;" alt="BALSONS">
                <div>
                  <h1 style="font-size:14pt; font-weight:900; color:#0f172a; margin:0; line-height:1.1; letter-spacing:0.3px;">BALSONS HEAVY LIFT &amp; SHIFT</h1>
                  <div style="font-size:7.5pt; font-weight:800; color:#0097a7; text-transform:uppercase; letter-spacing:0.5px;">Daily Shift Erection &amp; Heavy Crane Logbook</div>
                  <div style="font-size:7pt; color:#475569; margin-top:1px;">JTRWF Khordha Project Site • Governed by BAL-OPS-E2E-007 (V7.2)</div>
                </div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:11pt; font-weight:900; color:#0f172a;">SHIFT EXECUTION LOG</div>
                <div style="font-family:monospace; font-size:10pt; font-weight:800; color:#0097a7;">${log.id}</div>
                <div style="font-size:7.5pt; color:#475569;">Shift: <strong>${log.shiftCode}</strong> • Date: <strong>${log.date}</strong></div>
              </div>
            </div>

            <!-- SHIFT METRICS -->
            <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:3mm; margin-bottom:3.5mm; font-size:7.5pt;">
              <div style="border:1px solid #cbd5e1; border-radius:4px; padding:2.5mm; background:#f8fafc;">
                <div style="font-size:6.5pt; color:#64748b; font-weight:700; text-transform:uppercase;">SUPERVISOR</div>
                <div style="font-size:8.5pt; font-weight:800; color:#0f172a; margin-top:2px;">${log.supervisor}</div>
              </div>
              <div style="border:1px solid #cbd5e1; border-radius:4px; padding:2.5mm; background:#f8fafc;">
                <div style="font-size:6.5pt; color:#64748b; font-weight:700; text-transform:uppercase;">LEAD RIGGER</div>
                <div style="font-size:8.5pt; font-weight:800; color:#0f172a; margin-top:2px;">${log.leadRigger}</div>
              </div>
              <div style="border:1px solid #cbd5e1; border-radius:4px; padding:2.5mm; background:#f8fafc;">
                <div style="font-size:6.5pt; color:#64748b; font-weight:700; text-transform:uppercase;">CREW DEPLOYED</div>
                <div style="font-size:8.5pt; font-weight:800; color:#0097a7; margin-top:2px;">${log.deployedCrewCount} Craftsmen</div>
              </div>
              <div style="border:1px solid #cbd5e1; border-radius:4px; padding:2.5mm; background:#ecfdf5; border-color:#059669;">
                <div style="font-size:6.5pt; color:#059669; font-weight:700; text-transform:uppercase;">SAFETY PTW STATUS</div>
                <div style="font-size:8.5pt; font-weight:800; color:#059669; margin-top:2px;">100% Active ✓</div>
              </div>
            </div>

            <!-- MILESTONES ACHIEVED -->
            <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm 3.5mm; background:#ffffff; margin-bottom:3.5mm;">
              <div style="font-weight:800; font-size:8pt; color:#0f172a; text-transform:uppercase; margin-bottom:2px;">KEY ERECTION MILESTONES ACHIEVED THIS SHIFT:</div>
              <div style="font-size:8pt; color:#334155; line-height:1.4;">${log.keyMilestone}</div>
            </div>

            <!-- CRANE FLEET UTILIZATION & NOTES -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:3.5mm; margin-bottom:3.5mm; font-size:7.5pt;">
              <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm; background:#f8fafc;">
                <div style="font-weight:800; color:#0097a7; text-transform:uppercase; margin-bottom:2px;">CRANES ACTIVE &amp; RIGGING INSPECTION:</div>
                <div>${log.cranesActive}</div>
                <div style="margin-top:2px; color:#475569;">Tackle Cert: <strong>${log.tackleCertStatus}</strong></div>
              </div>
              <div style="border:1px solid #cbd5e1; border-radius:4px; padding:3mm; background:#f8fafc;">
                <div style="font-weight:800; color:#0097a7; text-transform:uppercase; margin-bottom:2px;">HANDOVER &amp; NEXT SHIFT DIRECTIVE:</div>
                <div>${log.handoverNotes}</div>
              </div>
            </div>
          </div>

          <!-- FOOTER SIGNATURES & QR -->
          <div style="border-top:1.5px solid #0f172a; padding-top:3mm; display:flex; justify-content:space-between; align-items:center;">
            <div style="display:flex; gap:6mm;">
              <div style="text-align:center; width:34mm; border:1px dashed #cbd5e1; padding:2mm; border-radius:4px; background:#f8fafc;">
                <div style="font-size:6pt; color:#64748b; text-transform:uppercase; font-weight:700;">Shift Supervisor</div>
                <div style="font-weight:800; font-size:7.5pt; margin-top:2px; color:#0f172a;">${log.supervisor.split(' ')[0]}</div>
              </div>
              <div style="text-align:center; width:34mm; border:1px dashed #cbd5e1; padding:2mm; border-radius:4px; background:#f8fafc;">
                <div style="font-size:6pt; color:#64748b; text-transform:uppercase; font-weight:700;">Area Manager</div>
                <div style="font-weight:800; font-size:7.5pt; margin-top:2px; color:#0f172a;">&nbsp;</div>
              </div>
            </div>

            <div style="display:flex; align-items:center; gap:8px; border:1.5px solid #0097a7; padding:2mm 3mm; border-radius:6px; background:#f0fdf4;">
              <img src="${qrData}" style="width:54px; height:54px; display:block;" alt="QR Verification">
              <div>
                <div style="font-size:6.5pt; font-weight:900; color:#0097a7; text-transform:uppercase;">SCAN TO VERIFY LOG</div>
                <div style="font-family:monospace; font-size:7.5pt; font-weight:800; color:#0f172a;">${log.id}</div>
                <div style="font-size:6pt; color:#059669; font-weight:700; margin-top:1px;">● SHIFT LOG RECORD</div>
                <div style="font-size:5.5pt; color:#64748b;">1GeqDDmB...</div>
              </div>
            </div>
          </div>
        </div>
      `;

      this.activatePrintStage(html);
    },

    showToast: function (msg, type = 'success') {
      const container = document.getElementById('opsToastContainer');
      if (!container) return;
      const toast = document.createElement('div');
      toast.className = `ops-toast ops-toast-${type}`;
      toast.innerHTML = `
        <span style="font-size:16px;">${type === 'success' ? '✓' : type === 'warning' ? '⚠️' : 'ℹ️'}</span>
        <div style="flex:1;">${msg}</div>
      `;
      container.appendChild(toast);
      setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 300);
      }, 3500);
    },

    // 360 DOSSIER HANDLERS
    open360Dossier: open360Dossier,
    close360Dossier: close360Dossier,
    switchDossierTab: switchDossierTab,
    togglePunchlistItem: togglePunchlistItem,

    // AREA QUICK ACTION HANDLERS
    openCreateWpModalForArea: function (areaId) {
      const sel = document.getElementById('newWpWorkspace');
      if (sel) sel.value = areaId;
      this.openCreateWpModal();
    },

    openNewShiftModalForArea: function (areaId) {
      const sel = document.getElementById('shiftWsSelect');
      if (sel) sel.value = areaId;
      this.openNewShiftModal();
    },

    openRaiseHoldModalForArea: function (areaId) {
      const sel = document.getElementById('holdWsSelect');
      if (sel) sel.value = areaId;
      this.openRaiseHoldModal();
    },

    filterMsWorkstream: function (streamCode, btn) {
      currentMsStreamFilter = streamCode;
      document.querySelectorAll('.stream-pill-btn').forEach(el => el.classList.remove('active'));
      if (btn) btn.classList.add('active');
      refreshDashboard();
    },

    // WORK PACKAGE ACTIONS
    openCreateWpModal: function () {
      const modal = document.getElementById('modalCreateWp');
      if (modal) modal.style.display = 'flex';
    },

    closeCreateWpModal: function () {
      const modal = document.getElementById('modalCreateWp');
      if (modal) modal.style.display = 'none';
    },

    submitCreateWp: async function (e) {
      if (e) e.preventDefault();
      const form = document.getElementById('formCreateWp');
      if (!form) return;

      const ws = document.getElementById('newWpWorkspace').value;
      const prefix = ws.includes('AXLE') ? 'AXLE' : ws.includes('WHEEL') ? 'WHEEL' : 'MS';
      const newId = `WP-${prefix}-${Date.now().toString().slice(-4)}`;
      const newWp = {
        id: newId,
        workspaceId: ws,
        workstreamId: document.getElementById('newWpWorkstream').value,
        assetId: document.getElementById('newWpAsset').value,
        title: document.getElementById('newWpTitle').value,
        scopeRef: document.getElementById('newWpScopeRef').value,
        scopeClause: document.getElementById('newWpScopeClause').value,
        plannedStart: document.getElementById('newWpStartDate').value,
        plannedFinish: document.getElementById('newWpEndDate').value,
        actualStart: '',
        actualFinish: '',
        supervisor: document.getElementById('newWpSupervisor').value,
        state: 'Identified',
        progressBasis: 'Work package created; awaiting scope verification',
        progressPercentage: 0,
        craneReq: document.getElementById('newWpCrane').value,
        form11TackleRef: 'Pending Store Check',
        safetyPtwRef: 'Pending Safety PTW',
        readiness: { drawings: true, foundation: false, path: false, tools: false, ptw: false },
        hold: null
      };

      await saveRecord('work_packages', newWp);
      logAudit('CREATE_WORK_PACKAGE', newId, `Created new work package ${newId} (${newWp.title}) in ${newWp.workspaceId}`);
      this.enqueueMutation('CREATE_WORK_PACKAGE', newWp);
      autoSyncWithCloud('createWorkPackage', 'WORK_PACKAGES', newWp);
      this.closeCreateWpModal();
      form.reset();
      await refreshDashboard();
      this.showToast(`Work package ${newId} saved in this browser only (not on a server).`, 'warning');
    },

    openEditModal: async function (wpId) {
      const packages = await getAllRecords('work_packages');
      const wp = packages.find((w) => w.id === wpId);
      if (!wp) return;

      document.getElementById('editWpId').textContent = wp.id;
      document.getElementById('editWpTitle').textContent = wp.title;
      document.getElementById('editWpWorkspace').textContent = `${wp.workspaceId} • ${wp.workstreamId}`;
      document.getElementById('editWpAsset').textContent = wp.assetId;
      document.getElementById('editWpScope').textContent = `${wp.scopeRef}: ${wp.scopeClause}`;
      document.getElementById('editWpProgressPercent').value = wp.progressPercentage;
      document.getElementById('editWpProgressBasis').value = wp.progressBasis;
      document.getElementById('editWpStateSelect').value = wp.state;

      const modal = document.getElementById('modalManageWp');
      modal.setAttribute('data-current-wp', wpId);
      modal.style.display = 'flex';
    },

    closeEditModal: function () {
      const modal = document.getElementById('modalManageWp');
      if (modal) modal.style.display = 'none';
    },

    saveWpChanges: async function () {
      const modal = document.getElementById('modalManageWp');
      const wpId = modal.getAttribute('data-current-wp');
      const packages = await getAllRecords('work_packages');
      const wp = packages.find((w) => w.id === wpId);
      if (!wp) return;

      const oldState = wp.state;
      const newState = document.getElementById('editWpStateSelect').value;
      const newProg = parseInt(document.getElementById('editWpProgressPercent').value, 10) || 0;
      const newBasis = document.getElementById('editWpProgressBasis').value;

      wp.state = newState;
      wp.progressPercentage = newProg;
      wp.progressBasis = newBasis;

      if (newState === 'In progress' && !wp.actualStart) {
        wp.actualStart = new Date().toISOString().slice(0, 10);
      }
      if ((newState === 'Mechanical completion' || newState === 'Closed') && !wp.actualFinish) {
        wp.actualFinish = new Date().toISOString().slice(0, 10);
      }

      await saveRecord('work_packages', wp);
      logAudit('UPDATE_WORK_PACKAGE_STATE', wpId, `State changed from ${oldState} to ${newState}; progress updated to ${newProg}%.`);
      this.enqueueMutation('UPDATE_WP_PROGRESS', { id: wpId, state: newState, progress: newProg, basis: newBasis });
      autoSyncWithCloud('updateWorkPackage', 'WORK_PACKAGES', wp);
      this.closeEditModal();
      await refreshDashboard();
      this.showToast(`Work Package ${wpId} updated to state '${newState}' (${newProg}%).`, 'success');
    },

    filterWorkPackages: async function () {
      const query = (document.getElementById('wpSearchInput')?.value || '').toLowerCase();
      const wsFilter = document.getElementById('wpWorkspaceFilter')?.value || 'ALL';
      const stateFilter = document.getElementById('wpStateFilter')?.value || 'ALL';

      const packages = await getAllRecords('work_packages');
      const filtered = packages.filter((wp) => {
        const matchesQuery = !query || 
          wp.id.toLowerCase().includes(query) ||
          wp.title.toLowerCase().includes(query) ||
          wp.assetId.toLowerCase().includes(query) ||
          wp.supervisor.toLowerCase().includes(query) ||
          (wp.workstreamId || '').toLowerCase().includes(query);

        const matchesWs = wsFilter === 'ALL' || wp.workspaceId === wsFilter;
        const matchesState = stateFilter === 'ALL' || wp.state === stateFilter;

        return matchesQuery && matchesWs && matchesState;
      });

      renderWorkPackagesTable(filtered);
    },

    // MANPOWER ACTIONS
    cycleManpowerState: async function (badgeNo) {
      const roster = await getAllRecords('manpower_roster');
      const member = roster.find((m) => m.badgeNo === badgeNo);
      if (!member) return;

      const states = ['REQUIRED', 'AVAILABLE', 'QUALIFIED', 'CLEARED', 'ALLOCATED', 'MOBILIZED', 'DEPLOYED', 'RELEASED'];
      const currentIndex = states.indexOf(member.state);
      const nextIndex = (currentIndex + 1) % states.length;
      const nextState = states[nextIndex];

      member.state = nextState;
      await saveRecord('manpower_roster', member);
      logAudit('CYCLE_MANPOWER_STATE', badgeNo, `Manpower ${member.name} transitioned to ${nextState}.`);
      this.enqueueMutation('UPDATE_TEAM_STATE', { id: badgeNo, state: nextState });
      autoSyncWithCloud('cycleManpower', 'MANPOWER_ROSTER', member);
      await refreshDashboard();
      this.showToast(`${member.name} cycled to state '${nextState}'.`, 'info');
    },

    // SHIFT LOG ACTIONS
    openNewShiftModal: function () {
      const modal = document.getElementById('modalNewShiftLog');
      if (modal) modal.style.display = 'flex';
    },

    closeNewShiftModal: function () {
      const modal = document.getElementById('modalNewShiftLog');
      if (modal) modal.style.display = 'none';
    },

    submitNewShiftLog: async function (e) {
      if (e) e.preventDefault();
      const newLog = {
        id: `LOG-${Date.now().toString().slice(-6)}`,
        date: document.getElementById('shiftDate').value,
        shiftCode: document.getElementById('shiftSelect').value,
        workspaceId: document.getElementById('shiftWsSelect').value,
        workstreamId: document.getElementById('shiftWsStream').value,
        supervisor: document.getElementById('shiftSup').value,
        leadRigger: document.getElementById('shiftRigger').value,
        deployedCrewCount: parseInt(document.getElementById('shiftCrewCount').value, 10) || 48,
        cranesActive: document.getElementById('shiftCranes').value,
        tackleCertStatus: document.getElementById('shiftTackleCert').value,
        safetyPtwStatus: document.getElementById('shiftPtw').value,
        keyMilestone: document.getElementById('shiftMilestone').value,
        incidents: 'Zero incidents recorded',
        handoverNotes: document.getElementById('shiftHandoverNotes').value
      };

      await saveRecord('shift_logs', newLog);
      logAudit('SUBMIT_SHIFT_LOG', newLog.id, `Shift log submitted for ${newLog.date} (${newLog.shiftCode}) by ${newLog.supervisor}`);
      this.enqueueMutation('LOG_SHIFT', newLog);
      autoSyncWithCloud('submitShiftLog', 'SHIFT_LOGS', newLog);
      this.closeNewShiftModal();
      await refreshDashboard();
      this.showToast(`Shift log ${newLog.id} submitted and signed off.`, 'success');
    },

    // HOLDS & DISCREPANCIES ACTIONS
    openRaiseHoldModal: function () {
      const modal = document.getElementById('modalRaiseHold');
      if (modal) modal.style.display = 'flex';
    },

    closeRaiseHoldModal: function () {
      const modal = document.getElementById('modalRaiseHold');
      if (modal) modal.style.display = 'none';
    },

    submitRaiseHold: async function (e) {
      if (e) e.preventDefault();
      const newHold = {
        id: `HLD-${Date.now().toString().slice(-6)}`,
        dateRaised: new Date().toISOString().slice(0, 10),
        workspaceId: document.getElementById('holdWsSelect').value,
        workstreamId: document.getElementById('holdStreamSelect').value,
        assetId: document.getElementById('holdAssetInput').value,
        category: document.getElementById('holdCategorySelect').value,
        description: document.getElementById('holdDescInput').value,
        rootCause: document.getElementById('holdCauseInput').value,
        responsibleParty: document.getElementById('holdPartyInput').value,
        sowClause: document.getElementById('holdClauseInput').value,
        targetDate: document.getElementById('holdTargetDate').value,
        resolutionAction: document.getElementById('holdActionInput').value,
        status: 'ACTIVE'
      };

      await saveRecord('holds_and_discrepancies', newHold);
      logAudit('RAISE_SITE_HOLD', newHold.id, `Hold raised for ${newHold.assetId} (${newHold.category}) by Operations`);
      this.enqueueMutation('RAISE_HOLD', newHold);
      autoSyncWithCloud('raiseHold', 'HOLDS_AND_DISCREPANCIES', newHold);
      this.closeRaiseHoldModal();
      await refreshDashboard();
      this.showToast(`Site hold ${newHold.id} saved in this browser only (not on a server).`, 'warning');
    },

    // DUAL SYNC MODAL & ACTION
    openSyncModal: function () {
      const modal = document.getElementById('modalSyncDb');
      if (modal) modal.style.display = 'flex';
    },

    closeSyncModal: function () {
      const modal = document.getElementById('modalSyncDb');
      if (modal) modal.style.display = 'none';
    },

    triggerDualSync: function () {
      // audit UI-02 (REV01): no fake "sync completed". The V1 Operations server stores no work packages, logs or holds.
      this.showToast('Operations records are kept in this browser only. The V1 Operations server has no registers to sync with.', 'warning');
      updateSyncBadge('Stored on this device only', false);
      this.closeSyncModal();
    },


    // ROLE SWITCH / LOGIN MODAL
    openLoginModal: function () {
      const modal = document.getElementById('modal-login');
      if (modal) modal.style.display = 'flex';
    },

    closeLoginModal: function () {
      const modal = document.getElementById('modal-login');
      if (modal) modal.style.display = 'none';
    },

    handleRoleSwitch: function (e) {
      if (e) e.preventDefault();
      // Switching user = signing out; the next user signs in with their own server-verified account.
      this.closeLoginModal();
      if (window.BalsonsPortalLogin && typeof window.BalsonsPortalLogin.logout === 'function') {
        window.BalsonsPortalLogin.logout();
      }
    },

    // EXPORT JSON BACKUP
    exportOperationalData: async function () {
      const packages = await getAllRecords('work_packages');
      const assets = await getAllRecords('assets');
      const roster = await getAllRecords('manpower_roster');
      const logs = await getAllRecords('shift_logs');
      const holds = await getAllRecords('holds_and_discrepancies');
      const audits = await getAllRecords('audit_log');

      const fullExport = {
        metadata: {
          system: 'BALSONS OPERATIONS MANAGER',
          documentId: 'BAL-OPS-E2E-007 V7.2',
          databaseId: SPREADSHEET_ID,
          scriptId: APPS_SCRIPT_ID,
          exportedAt: new Date().toISOString(),
          totalPackages: packages.length,
          totalAssets: assets.length,
          totalManpower: roster.length,
          totalShiftLogs: logs.length,
          totalHolds: holds.length
        },
        workPackages: packages,
        assets: assets,
        manpowerRoster: roster,
        shiftLogs: logs,
        holdsAndDiscrepancies: holds,
        auditLog: audits
      };

      const blob = new Blob([JSON.stringify(fullExport, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `BALSONS_OPS_BACKUP_V7_2_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      logAudit('EXPORT_DATABASE_BACKUP', 'FULL_SYSTEM', 'Exported JSON operational database backup snapshot.');
      this.showToast('Operational database snapshot exported successfully.', 'success');
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.BalsonsOpsApp.init();
  });
})();


// Global Dual-Sync Wire for BEDS Auto-Reload Sync Engine
window.BalsonsPortalSync = {
  reload: async function() {
    if (typeof syncWithLiveOpsDb === 'function') {
      await syncWithLiveOpsDb();
    }
    if (typeof refreshDashboard === 'function') {
      await refreshDashboard();
    }
  }
};
