/**
 * BALSONS JTRWF — 360° Dossier (live records only)
 *
 * Audit REV01 (UI-01 / SEC-07 / G10): the earlier version carried a built-in list of made-up people
 * (stock photos, PAN / Aadhaar-like numbers, bank, PF, "ACCESS GRANTED", "100% SYNCHRONIZED") and showed
 * the first of them whenever a record was not found. This version shows only what a backend returns
 * for the signed-in user, never substitutes another record, masks identity and bank numbers, and states
 * plainly which register a dossier came from and when it was fetched.
 *
 * Same public names as before: Balsons360Dossier.{getAll,get,renderCard,populateSelect,openModal,
 * onSelectChange,closeModal,switchType,printActiveDossier,openToolModal,onToolSelectChange,
 * printToolDossier,load}, window.WORKFORCE_360_DIRECTORY (live list of HR employees), print360Dossier().
 */
(function () {
  'use strict';

  // Registers a dossier can be built from. Each one is a read action the server already authorises by role.
  var TYPES = {
    person:     { label: 'Employee (HR)',       portal: 'hr',     action: 'employees.list',    id: ['empId', 'EmpID'],              title: ['name', 'fullName', 'Name'] },
    gatePerson: { label: 'Site personnel (Gate)', portal: 'gate', action: 'personnel.list',    id: ['personnelId', 'PersonnelID'],  title: ['fullName', 'name'] },
    permit:     { label: 'Work permit',         portal: 'safety', action: 'ptw.list',          id: ['permitId', 'PermitID', 'id'],  title: ['description', 'workDescription', 'Description'] },
    lift:       { label: 'Lifting plan',        portal: 'safety', action: 'lifting.list',      id: ['liftId', 'LiftID', 'id'],      title: ['description', 'Description', 'crane'] },
    tbt:        { label: 'Toolbox talk',        portal: 'safety', action: 'tbt.list',          id: ['tbtId', 'TbtID', 'id'],        title: ['topic', 'Topic'] },
    incident:   { label: 'Incident',            portal: 'safety', action: 'incident.list',     id: ['incidentId', 'IncidentID', 'id'], title: ['title', 'description', 'Description'] },
    hazard:     { label: 'Hazard',              portal: 'safety', action: 'hazard.list',       id: ['hazardId', 'HazardID', 'id'],  title: ['description', 'Description'] },
    tool:       { label: 'Tool / tackle (Store)', portal: 'store', action: 'inventory',        id: ['toolId', 'ToolID', 'itemId', 'id'], title: ['description', 'name', 'Description'] },
    equipment:  { label: 'Equipment (Gate)',    portal: 'gate',   action: 'equipment.list',    id: ['equipmentId', 'EquipmentID'],  title: ['description', 'Description'] }
  };
  // Which tabs each portal page offers (the page's own backend first).
  var PAGE_TYPES = {
    hr: ['person'], gate: ['gatePerson', 'equipment', 'person'], safety: ['person', 'permit', 'lift', 'tbt', 'incident', 'hazard'],
    store: ['tool', 'person'], operations: ['person'], purchase: ['person'], reports: ['person'], launcher: ['person']
  };
  var SENSITIVE = /aadha?r|^pan(no|number)?$|panno|bank|acc(oun)?t?no|ifsc|uan|esic|police|passport|licen[cs]eno|password|hash|token|secret/i;
  var HIDDEN = /^_|^(row|rowindex|photo|photourl|actor|requestid)$/i;

  var cache = {};    // type -> { at, items, error }
  var pending = {};  // type -> Promise
  var state = { type: null, id: null };

  function pagePortal() {
    var p = (location.pathname || '').toUpperCase();
    if (p.indexOf('GATE ENTRY') !== -1 || p.indexOf('GATE%20ENTRY') !== -1) return 'gate';
    if (p.indexOf('HR MANAGER') !== -1 || p.indexOf('HR%20MANAGER') !== -1) return 'hr';
    if (p.indexOf('SAFETY') !== -1) return 'safety';
    if (p.indexOf('STORE') !== -1) return 'store';
    if (p.indexOf('OPERATIONS') !== -1) return 'operations';
    if (p.indexOf('PURCHASE') !== -1) return 'purchase';
    if (p.indexOf('REPOTS') !== -1 || p.indexOf('REPORTS') !== -1) return 'reports';
    return 'launcher';
  }
  function esc(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pick(o, keys) { for (var i = 0; i < keys.length; i++) if (o && o[keys[i]] !== undefined && o[keys[i]] !== '') return o[keys[i]]; return ''; }
  function mask(v) { var s = String(v || '').replace(/\s/g, ''); return s ? '•••• ' + s.slice(-4) : ''; }
  function human(k) { return String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }); }
  function firstArray(d) {
    if (Array.isArray(d)) return d;
    if (d && typeof d === 'object') { for (var k in d) if (Array.isArray(d[k])) return d[k]; }
    return [];
  }

  function api(portal, action, payload) {
    var cfg = window.BALSONS_CFG, url = cfg && cfg.endpoint ? cfg.endpoint(portal) : '';
    if (!url) return Promise.reject(new Error('The ' + portal + ' server address is not set (balsons-config.js).'));
    var sa = window.BalsonsSecureAuth, s = sa && sa.getSession ? sa.getSession() : null;
    if (!s || !s.token) return Promise.reject(new Error('Sign in to view dossiers.'));
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow',
      body: JSON.stringify({ action: action, authToken: s.token, payload: payload || {} }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || j.success !== true) throw new Error((j && j.error && (j.error.message || j.error)) || 'The server refused the request.');
        return j.data;
      });
  }

  function load(type, force) {
    type = TYPES[type] ? type : 'person';
    if (!force && cache[type] && !cache[type].error) return Promise.resolve(cache[type].items);
    if (pending[type]) return pending[type];
    var t = TYPES[type];
    pending[type] = api(t.portal, t.action, {}).then(function (d) {
      var items = firstArray(d);
      cache[type] = { at: new Date(), items: items };
      if (type === 'person') { WORKFORCE_360_DIRECTORY.length = 0; items.forEach(function (x) { WORKFORCE_360_DIRECTORY.push(x); }); }
      return items;
    }, function (e) { cache[type] = { at: new Date(), items: [], error: e.message || String(e) }; return []; })
      .then(function (items) { delete pending[type]; refreshSlots(type); return items; });
    return pending[type];
  }

  function idOf(type, rec) { return String(pick(rec, TYPES[type].id)); }
  function inferType(id) {
    var s = String(id || '');
    if (/^PER-/i.test(s)) return 'gatePerson';
    if (/^EQ-/i.test(s)) return 'equipment';
    if (/^PTW-/i.test(s)) return 'permit';
    return null;
  }
  function find(type, id) {
    var c = cache[type]; if (!c || !id) return null;
    for (var i = 0; i < c.items.length; i++) if (idOf(type, c.items[i]) === String(id)) return c.items[i];
    return null;
  }

  // ── card ─────────────────────────────────────────────────────────────────────
  function card(type, id) {
    var t = TYPES[type], c = cache[type];
    if (!c) { load(type); return '<div data-dossier360-slot="' + esc(type) + '|' + esc(id || '') + '" style="padding:24px;text-align:center;color:#64748B;">Loading the ' + esc(t.label.toLowerCase()) + ' register…</div>'; }
    if (c.error) return '<div data-dossier360-slot="' + esc(type) + '|' + esc(id || '') + '" style="padding:20px;border:1px solid #FCA5A5;background:#FEF2F2;border-radius:6px;color:#991B1B;">Dossier not available: ' + esc(c.error) + '</div>';
    if (!id) return '<div data-dossier360-slot="' + esc(type) + '|" style="padding:20px;color:#64748B;">' + (c.items.length ? 'Choose a record above.' : 'No records in the ' + esc(t.label.toLowerCase()) + ' register yet.') + '</div>';
    var r = find(type, id);
    if (!r) return '<div data-dossier360-slot="' + esc(type) + '|' + esc(id) + '" style="padding:20px;border:1px solid #FCD34D;background:#FFFBEB;border-radius:6px;color:#92400E;">Record ' + esc(id) + ' was not found in the ' + esc(t.label.toLowerCase()) + ' register you can see. No other record is shown in its place.</div>';
    var rows = Object.keys(r).filter(function (k) { return !HIDDEN.test(k) && r[k] !== '' && r[k] !== null && r[k] !== undefined && typeof r[k] !== 'object'; })
      .map(function (k) {
        var v = SENSITIVE.test(k) ? mask(r[k]) : r[k];
        if (typeof v === 'boolean') v = v ? 'Yes' : 'No';
        return '<tr><td style="padding:4px 8px;border:1px solid #E2E8F0;font-weight:700;color:#475569;width:38%;">' + esc(human(k)) + '</td><td style="padding:4px 8px;border:1px solid #E2E8F0;">' + esc(v) + '</td></tr>';
      }).join('');
    var lists = Object.keys(r).filter(function (k) { return Array.isArray(r[k]) && r[k].length && !HIDDEN.test(k); }).map(function (k) {
      return '<div style="margin-top:8px;"><strong>' + esc(human(k)) + ':</strong> ' + r[k].map(function (x) { return esc(typeof x === 'object' ? JSON.stringify(x) : x); }).join(' • ') + '</div>';
    }).join('');
    var photo = r.photoUrl && /^https:\/\/(drive|lh\d)\.google(usercontent)?\.com\//.test(String(r.photoUrl))
      ? '<img src="' + esc(r.photoUrl) + '" alt="" style="width:64px;height:78px;object-fit:cover;border-radius:4px;border:2px solid #0097B2;">' : '';
    var title = pick(r, t.title) || id;
    var other = type === 'person'
      ? 'Safety and Gate details are kept in their own portals and are not linked to this HR record yet (owner decision: how a Gate / Safety record is matched to an HR employee ID).'
      : 'Only this register is shown; related records stay in their own portals.';
    return '<div class="dossier-360-sheet" data-dossier360-slot="' + esc(type) + '|' + esc(id) + '" style="background:#FFF;color:#000;padding:20px 22px;border:1.5px solid #CBD5E1;border-radius:8px;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:900px;margin:0 auto;">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #102D35;padding-bottom:10px;margin-bottom:12px;gap:10px;flex-wrap:wrap;">' +
        '<div><div style="font-size:17px;font-weight:900;color:#102D35;">BALSONS HEAVY LIFT &amp; SHIFT</div>' +
        '<div style="font-size:11px;color:#0097B2;font-weight:800;text-transform:uppercase;">JTRWF · 360° dossier · ' + esc(t.label) + '</div></div>' +
        '<div style="text-align:right;font-size:10px;color:#64748B;">Source: ' + esc(t.portal.toUpperCase()) + ' server register<br>Fetched: ' + esc(c.at.toLocaleString()) + '</div>' +
      '</div>' +
      '<div style="display:flex;gap:14px;align-items:center;margin-bottom:12px;">' + photo +
        '<div><div style="font-size:16px;font-weight:800;">' + esc(title) + '</div><div style="font-family:monospace;font-size:12px;color:#0097B2;font-weight:800;">' + esc(id) + '</div></div></div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:11px;">' + rows + '</table>' + lists +
      '<p style="font-size:10px;color:#64748B;margin-top:10px;">Blank fields are not recorded. Identity and bank numbers are masked. ' + esc(other) + '</p>' +
      '<div style="display:flex;justify-content:space-between;gap:16px;margin-top:22px;font-size:10px;">' +
        ['Prepared by', 'Verified by', 'Approved by'].map(function (l) { return '<div style="flex:1;text-align:center;"><div style="border-bottom:1px solid #94A3B8;height:22px;"></div>' + l + ' (name, signature, date)</div>'; }).join('') +
      '</div></div>';
  }

  function refreshSlots(type) {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('[data-dossier360-slot^="' + type + '|"]').forEach(function (el) {
      var id = el.getAttribute('data-dossier360-slot').split('|')[1];
      var tmp = document.createElement('div'); tmp.innerHTML = card(type, id); el.replaceWith(tmp.firstElementChild);
    });
    (selects[type] || []).forEach(function (x) { fillSelect(x.id, type, x.sel); });
    if (state.type === type) renderModalBody();
  }

  var selects = {};
  function fillSelect(selectId, type, selected) {
    var sel = document.getElementById(selectId); if (!sel) return;
    var c = cache[type];
    if (!c) { sel.innerHTML = '<option value="">Loading…</option>'; return; }
    if (c.error) { sel.innerHTML = '<option value="">Not available</option>'; return; }
    sel.innerHTML = '<option value="">— choose —</option>' + c.items.map(function (r) {
      var id = idOf(type, r); return '<option value="' + esc(id) + '"' + (id === String(selected || '') ? ' selected' : '') + '>' + esc(id + ' · ' + (pick(r, TYPES[type].title) || '')) + '</option>';
    }).join('');
  }

  // ── modal ────────────────────────────────────────────────────────────────────
  function injectModal() {
    if (document.getElementById('modal-dossier-360')) return;
    var div = document.createElement('div');
    div.innerHTML = '<div id="modal-dossier-360" class="beds-modal-overlay" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:9999;align-items:center;justify-content:center;padding:16px;">' +
      '<div style="background:var(--beds-bg-panel,#FFF);width:940px;max-width:95vw;max-height:94vh;overflow-y:auto;border-radius:8px;padding:18px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;border-bottom:2px solid #0097B2;padding-bottom:10px;margin-bottom:12px;">' +
      '<h3 style="margin:0;font-size:16px;color:#102D35;">360° dossier</h3>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;"><span id="d360Tabs"></span>' +
      '<select id="modalDossierEmpSelect" class="beds-select" style="font-size:12px;padding:5px 8px;" onchange="Balsons360Dossier.onSelectChange(this.value)"></select>' +
      '<button type="button" class="beds-btn beds-btn-sm beds-btn-primary" onclick="Balsons360Dossier.printActiveDossier()">🖨️ Print (A4)</button>' +
      '<button type="button" class="beds-btn beds-btn-sm beds-btn-secondary" onclick="Balsons360Dossier.closeModal()">✕ Close</button></div></div>' +
      '<div id="dossier-360-modal-content"></div></div></div>';
    document.body.appendChild(div.firstElementChild);
  }
  function renderTabs() {
    var el = document.getElementById('d360Tabs'); if (!el) return;
    var list = PAGE_TYPES[pagePortal()] || ['person'];
    el.innerHTML = list.length < 2 ? '' : list.map(function (t) {
      return '<button type="button" class="beds-btn beds-btn-sm ' + (t === state.type ? 'beds-btn-primary' : 'beds-btn-secondary') + '" onclick="Balsons360Dossier.switchType(\'' + t + '\')">' + esc(TYPES[t].label) + '</button>';
    }).join(' ');
  }
  function renderModalBody() {
    var body = document.getElementById('dossier-360-modal-content'); if (!body) return;
    fillSelect('modalDossierEmpSelect', state.type, state.id);
    body.innerHTML = card(state.type, state.id);
  }

  var WORKFORCE_360_DIRECTORY = [];

  var Balsons360Dossier = {
    types: TYPES,
    load: load,
    getAll: function () { return WORKFORCE_360_DIRECTORY; },
    get: function (empId) { return find('person', empId); },
    renderCard: function (id, type) { type = type || inferType(id) || 'person'; return card(type, id); },
    populateSelect: function (selectId, selected, type) {
      type = type || 'person'; selects[type] = (selects[type] || []).filter(function (x) { return x.id !== selectId; }).concat([{ id: selectId, sel: selected }]);
      fillSelect(selectId, type, selected); if (!cache[type]) load(type);
    },
    injectModalIfMissing: injectModal,
    openModal: function (id, type) {
      injectModal();
      state.type = type || inferType(id) || (PAGE_TYPES[pagePortal()] || ['person'])[0];
      state.id = id || '';
      renderTabs(); renderModalBody(); if (!cache[state.type]) load(state.type);
      document.getElementById('modal-dossier-360').style.display = 'flex';
    },
    switchType: function (type, targetId) { if (!TYPES[type]) return; state.type = type; state.id = targetId || ''; renderTabs(); renderModalBody(); if (!cache[type]) load(type); },
    onSelectChange: function (id) { state.id = id; renderModalBody(); },
    closeModal: function () { var m = document.getElementById('modal-dossier-360'); if (m) m.style.display = 'none'; },
    printActiveDossier: function () { printHtml(card(state.type || 'person', state.id)); },
    openToolModal: function (toolId) { this.openModal(toolId, 'tool'); },
    onToolSelectChange: function (toolId) { this.onSelectChange(toolId); },
    printToolDossier: function (toolId) { printHtml(card('tool', toolId)); },
    renderUnifiedDossier: function (container, id) { if (container) container.innerHTML = card('person', id); }
  };

  function printHtml(html) {
    var w = window.open('', '_blank', 'width=900,height=1000');
    if (!w) { alert('Allow pop-ups to print the dossier.'); return; }
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>BALSONS 360° dossier</title><style>@page{size:A4;margin:12mm}body{margin:0}</style></head><body>' + html + '<script>setTimeout(function(){window.print();},300);<\/script></body></html>');
    w.document.close();
  }

  window.WORKFORCE_360_DIRECTORY = WORKFORCE_360_DIRECTORY;
  window.Balsons360Dossier = Balsons360Dossier;
  window.BalsonsDossier360 = Balsons360Dossier;
  if (!window.print360Dossier) window.print360Dossier = function (id) { printHtml(card(inferType(id) || 'person', id)); };
})();
