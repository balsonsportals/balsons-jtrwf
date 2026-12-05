/**
 * ============================================================================
 * BALSONS PORTALS - THE ONE CONFIG FILE
 * ============================================================================
 * Every Google ID the front end needs lives here and nowhere else.
 * Fill it in once, after you deploy the 6 Apps Script projects in your
 * Google account (see SETUP_GUIDE.md, step 5). Nothing secret goes in this
 * file: web-app URLs, sheet IDs and folder IDs are not passwords.
 *
 *   endpoints : the "Web app URL" of each deployment (ends in /exec)
 *   scripts   : the Apps Script project ID (Project Settings > IDs)
 *   sheets    : the spreadsheet ID each backend created (setupPortal log)
 *   drive     : run exportBalsonsDriveConfig() in any backend and paste
 *               the JSON it logs over the "drive" block below
 * ============================================================================
 */
(function (global) {
  'use strict';

  var BALSONS_SETTINGS = {
    endpoints: {
      gate: 'https://script.google.com/macros/s/AKfycbwyeQFoZe8efdRkSs2cVxhu7qynebgipUzPgfjdIP4WIgLyCL22pvAqdJhaXI2iv_JlZA/exec',
      hr: 'https://script.google.com/macros/s/AKfycbyKLyg9oXDqWT_2b96r0pmDJ3Mvj-XFRi8QWI_h4RgvRTlRh7kd_-Gn5cdX2JjX_Kuv/exec',
      safety: 'https://script.google.com/macros/s/AKfycbxxuH0E0LUD9BB8-nSBBtb2mf34t6GS1OgRSjPCxg_PSDU64samonwsaR35yY20Rx8ZmQ/exec',
      store: 'https://script.google.com/macros/s/AKfycbyLJPNTSGd2K6sxLlhBE0eIbMaR_FYOO3RQYUK68BPUcYNCmC6KsX86Z5f74O7Gp-Z-/exec',
      operations: 'https://script.google.com/macros/s/AKfycbwUKr61ciS1b_39qPTNQOclKJwLYXA24bb4BKPQr-kO_gH9086gQu5T9dfP1zX4fPZH/exec',
      purchase: 'https://script.google.com/macros/s/AKfycbykHMG0kha--X31pSokMLLcYqkZfS5b4iYU6FxCn6xGR6nCa7eMzU4h_aMV4CjVa_Q_pw/exec'
    },
    scripts: { /* removed from the public build (server-only) */ },
    sheets: { /* removed from the public build (server-only) */ },
    drive: { root: '', folders: {} /* removed from the public build: fetched with drive.get_map after sign-in */ }
  };

  // --------------------------------------------------------------------------
  // Lookup helpers used by every page. Do not edit below this line.
  // --------------------------------------------------------------------------
  var S = BALSONS_SETTINGS;
  var api = {
    settings: S,
    endpoint: function (k) { return (S.endpoints && S.endpoints[k]) || ''; },
    script: function (k) { return (S.scripts && S.scripts[k]) || ''; },
    sheet: function (k) { return (S.sheets && S.sheets[k]) || ''; },
    folder: function (name) {
      var f = (S.drive && S.drive.folders) || {};
      if (name === 'ROOT') return (S.drive && S.drive.root) || '';
      return f[name] || (S.drive && S.drive.root) || '';
    },
    folderUrl: function (name) {
      var id = api.folder(name);
      return id ? 'https://drive.google.com/drive/folders/' + id : 'https://drive.google.com/drive/my-drive';
    },
    isConfigured: function (k) { return !!api.endpoint(k); },
    // Site root, worked out from the page address, so QR links work on any host
    // (GitHub Pages project site, Cloudflare Pages, or a local test server). No fixed domain.
    siteRoot: function () {
      var l = window.location, path = l.pathname, i = path.search(/\/BALSONS(%20| )/);
      var root = i >= 0 ? path.slice(0, i + 1) : path.slice(0, path.lastIndexOf('/') + 1);
      return l.origin + root;
    },
    verifyUrl: function () { return api.siteRoot() + 'verify.html'; },
    // QR code drawn in the browser (qrcode.min.js). Nothing is sent to an outside QR service.
    qrDataUrl: function (text, size) {
      try {
        if (typeof QRCode === 'undefined') return '';
        var box = document.createElement('div'); box.style.cssText = 'position:absolute;left:-9999px;top:0';
        document.body.appendChild(box);
        new QRCode(box, { text: String(text), width: size || 120, height: size || 120, correctLevel: QRCode.CorrectLevel.M });
        var c = box.querySelector('canvas'), url = c ? c.toDataURL('image/png') : ((box.querySelector('img') || {}).src || '');
        box.remove(); return url;
      } catch (e) { return ''; }
    },
    resolve: function (kind, key) {
      if (kind === 'endpoint') return api.endpoint(key);
      if (kind === 'script') return api.script(key);
      if (kind === 'sheet') return api.sheet(key);
      if (kind === 'folder') return api.folder(key);
      return '';
    }
  };

  // Markup may hold {{kind:key}} placeholders (links, labels). Fill them in.
  var RX = /\{\{(endpoint|script|sheet|folder):([A-Za-z0-9_]+)\}\}/g;
  function fill(str) {
    return str.replace(RX, function (_, kind, key) {
      return api.resolve(kind, key) || (kind === 'endpoint' ? '' : 'not-configured');
    });
  }
  function fillDom(root) {
    if (!root || !root.querySelectorAll) return;
    var els = root.querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
      var attrs = els[i].attributes;
      for (var j = 0; j < attrs.length; j++) {
        if (attrs[j].value.indexOf('{{') !== -1) attrs[j].value = fill(attrs[j].value);
      }
    }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue.indexOf('{{') !== -1) n.nodeValue = fill(n.nodeValue);
    }
  }
  api.fill = fill;
  api.fillDom = fillDom;

  global.BALSONS_CFG = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { fillDom(document.body); });
    } else {
      fillDom(document.body);
    }
  }
})(typeof window !== 'undefined' ? window : this);
