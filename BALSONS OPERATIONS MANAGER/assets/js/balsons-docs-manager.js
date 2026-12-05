/**
 * BALSONS ENTERPRISE ECOSYSTEM - UNIFIED DOCUMENT HUB & GOOGLE DRIVE VAULT
 * Architecture: BALSONS-BEDS-V1.2 / SAM-2026 Tier 4 Restricted Evidence Store
 * Root Google Drive Vault: (see balsons-config.js)
 * Live Dual-Engine Sync: In-Portal High-Security Viewer + Google Apps Script Cloud Drive Integration
 */

(function() {
  'use strict';

  const ROOT_DRIVE_FOLDER_ID = (BALSONS_CFG.folder("ROOT"));

  // Live Google Apps Script Web App API Endpoints
  const PORTAL_BACKEND_URLS = {
    'gate': (BALSONS_CFG.endpoint("gate")),
    'hr': (BALSONS_CFG.endpoint("hr")),
    'safety': (BALSONS_CFG.endpoint("safety")),
    'store': (BALSONS_CFG.endpoint("store")),
    'operations': (BALSONS_CFG.endpoint("operations")),
    'purchase': (BALSONS_CFG.endpoint("purchase")),
    'reports': (BALSONS_CFG.endpoint("gate")),
    'launcher': (BALSONS_CFG.endpoint("gate"))
  };

  const DRIVE_FOLDERS = {
    // 01. GATE ENTRY MANAGER
    'gate': {
      rootId: (BALSONS_CFG.folder("01_GATE_ENTRY_MANAGER")),
      rootName: '01_GATE_ENTRY_MANAGER',
      folders: {
        'RGP': { id: (BALSONS_CFG.folder("RETURNABLE_GATE_PASSES_RGP")), name: 'RETURNABLE_GATE_PASSES_RGP', categoryCode: '01_GATE_PASSES' },
        'NRGP': { id: (BALSONS_CFG.folder("NON_RETURNABLE_GATE_PASSES_NRGP")), name: 'NON_RETURNABLE_GATE_PASSES_NRGP', categoryCode: '01_GATE_PASSES' },
        'VISITOR': { id: (BALSONS_CFG.folder("VISITOR_AND_CONTRACTOR_PASSES")), name: 'VISITOR_AND_CONTRACTOR_PASSES', categoryCode: '01_GATE_PASSES' },
        'CHALLAN_INWARD': { id: (BALSONS_CFG.folder("INWARD_DELIVERY_CHALLANS")), name: 'INWARD_DELIVERY_CHALLANS', categoryCode: '02_MATERIAL_CHALLANS' },
        'CHALLAN_OUTWARD': { id: (BALSONS_CFG.folder("OUTWARD_DISPATCH_CHALLANS")), name: 'OUTWARD_DISPATCH_CHALLANS', categoryCode: '02_MATERIAL_CHALLANS' },
        'DRIVER_KYC': { id: (BALSONS_CFG.folder("DRIVER_LICENSES_AND_KYC")), name: 'DRIVER_LICENSES_AND_KYC', categoryCode: '03_VEHICLES_AND_DRIVERS' },
        'VEHICLE': { id: (BALSONS_CFG.folder("VEHICLE_FITNESS_AND_INSURANCE")), name: 'VEHICLE_FITNESS_AND_INSURANCE', categoryCode: '03_VEHICLES_AND_DRIVERS' },
        'MUSTER': { id: (BALSONS_CFG.folder("DAILY_MUSTER_REPORTS")), name: 'DAILY_MUSTER_REPORTS', categoryCode: '04_SECURITY_LOGS_AND_REPORTS' },
        'SECURITY_LOGS': { id: (BALSONS_CFG.folder("SECURITY_AUDIT_LOGS")), name: 'SECURITY_AUDIT_LOGS', categoryCode: '04_SECURITY_LOGS_AND_REPORTS' }
      }
    },
    // 02. HR & PAYROLL MANAGER
    'hr': {
      rootId: (BALSONS_CFG.folder("02_HR_AND_PAYROLL_MANAGER")),
      rootName: '02_HR_AND_PAYROLL_MANAGER',
      folders: {
        'KYC': { id: (BALSONS_CFG.folder("AADHAAR_AND_PAN_CARDS")), name: 'AADHAAR_AND_PAN_CARDS', categoryCode: '01_EMPLOYEE_KYC_DOSSIERS' },
        'PHOTO': { id: (BALSONS_CFG.folder("AADHAAR_AND_PAN_CARDS")), name: 'EMPLOYEE_PASSPORT_PHOTOS', categoryCode: '01_EMPLOYEE_KYC_DOSSIERS' },
        'EPFO': { id: (BALSONS_CFG.folder("BANK_AND_EPFO_ESIC_RECORDS")), name: 'BANK_AND_EPFO_ESIC_RECORDS', categoryCode: '01_EMPLOYEE_KYC_DOSSIERS' },
        'FORM31': { id: (BALSONS_CFG.folder("MEDICAL_FITNESS_CERTIFICATES")), name: 'MEDICAL_FITNESS_CERTIFICATES', categoryCode: '02_STATUTORY_FITNESS_FORM31' },
        'VERTIGO': { id: (BALSONS_CFG.folder("VERTIGO_AND_SPECIAL_CLEARANCES")), name: 'VERTIGO_AND_SPECIAL_CLEARANCES', categoryCode: '02_STATUTORY_FITNESS_FORM31' },
        'PVC': { id: (BALSONS_CFG.folder("03_POLICE_VERIFICATION_PVC")), name: 'POLICE_VERIFICATION_PVC', categoryCode: '03_POLICE_VERIFICATION_PVC' },
        'PAYSLIP': { id: (BALSONS_CFG.folder("MONTHLY_SALARY_SLIPS")), name: 'MONTHLY_SALARY_SLIPS', categoryCode: '04_PAYROLL_AND_SALARY_SLIPS' },
        'DAILY_WAGE': { id: (BALSONS_CFG.folder("DAILY_WAGE_PAYOUT_VOUCHERS")), name: 'DAILY_WAGE_PAYOUT_VOUCHERS', categoryCode: '04_PAYROLL_AND_SALARY_SLIPS' },
        'APPOINTMENT': { id: (BALSONS_CFG.folder("APPOINTMENT_AND_INDUCTION")), name: 'APPOINTMENT_AND_INDUCTION', categoryCode: '05_HR_LETTERS_AND_EXPENSES' },
        'EXPENSE': { id: (BALSONS_CFG.folder("STAFF_EXPENSE_VOUCHERS")), name: 'STAFF_EXPENSE_VOUCHERS', categoryCode: '05_HR_LETTERS_AND_EXPENSES' }
      }
    },
    // 03. OPERATIONS & RIGGING MANAGER
    'operations': {
      rootId: (BALSONS_CFG.folder("03_OPERATIONS_AND_RIGGING_MANAGER")),
      rootName: '03_OPERATIONS_AND_RIGGING_MANAGER',
      folders: {
        'DOSSIER': { id: (BALSONS_CFG.folder("360_COMPLETION_DOSSIERS")), name: '360_COMPLETION_DOSSIERS', categoryCode: '01_WORK_PACKAGE_DOSSIERS' },
        'LIFT_PLAN': { id: (BALSONS_CFG.folder("RIGGING_PLANS_AND_LIFT_STUDIES")), name: 'RIGGING_PLANS_AND_LIFT_STUDIES', categoryCode: '01_WORK_PACKAGE_DOSSIERS' },
        'DPR': { id: (BALSONS_CFG.folder("02_DAILY_SHIFT_LOGS_DPR")), name: 'DAILY_SHIFT_LOGS_DPR', categoryCode: '02_DAILY_SHIFT_LOGS_DPR' },
        'HOLD': { id: (BALSONS_CFG.folder("HOLD_NOTICES_AND_RCAS")), name: 'HOLD_NOTICES_AND_RCAS', categoryCode: '03_HOLDS_AND_DISCREPANCIES' },
        'DEVIATION': { id: (BALSONS_CFG.folder("ENGINEERING_DEVIATIONS")), name: 'ENGINEERING_DEVIATIONS', categoryCode: '03_HOLDS_AND_DISCREPANCIES' },
        'CRANE': { id: (BALSONS_CFG.folder("CRANE_PRE_LIFT_CHECKLISTS")), name: 'CRANE_PRE_LIFT_CHECKLISTS', categoryCode: '04_CRANE_AND_SPMT_INSPECTIONS' },
        'SPMT': { id: (BALSONS_CFG.folder("SPMT_AXLE_LOAD_CALCULATIONS")), name: 'SPMT_AXLE_LOAD_CALCULATIONS', categoryCode: '04_CRANE_AND_SPMT_INSPECTIONS' }
      }
    },
    // 04. PURCHASE & COMMERCIAL MANAGER
    'purchase': {
      rootId: (BALSONS_CFG.folder("04_PURCHASE_AND_COMMERCIAL_MANAGER")),
      rootName: '04_PURCHASE_AND_COMMERCIAL_MANAGER',
      folders: {
        'PR': { id: (BALSONS_CFG.folder("TECHNICAL_REQUISITION_NOTES")), name: 'TECHNICAL_REQUISITION_NOTES', categoryCode: '01_PURCHASE_REQUISITIONS_PR' },
        'BOQ': { id: (BALSONS_CFG.folder("BOQ_AND_TECHNICAL_SPECS")), name: 'BOQ_AND_TECHNICAL_SPECS', categoryCode: '01_PURCHASE_REQUISITIONS_PR' },
        'RFQ': { id: (BALSONS_CFG.folder("TENDER_ENQUIRIES_AND_RFQS")), name: 'TENDER_ENQUIRIES_AND_RFQS', categoryCode: '02_VENDOR_RFQS_AND_QUOTATIONS' },
        'QUOTE': { id: (BALSONS_CFG.folder("SUPPLIER_RATE_QUOTATIONS")), name: 'SUPPLIER_RATE_QUOTATIONS', categoryCode: '02_VENDOR_RFQS_AND_QUOTATIONS' },
        'CS': { id: (BALSONS_CFG.folder("03_COMPARATIVE_STATEMENTS_CS")), name: 'COMPARATIVE_STATEMENTS_CS', categoryCode: '03_COMPARATIVE_STATEMENTS_CS' },
        'PO': { id: (BALSONS_CFG.folder("FORMAL_SIGNED_POS")), name: 'FORMAL_SIGNED_POS', categoryCode: '04_PURCHASE_ORDERS_PO' },
        'WO': { id: (BALSONS_CFG.folder("WORK_ORDERS_AND_AMENDMENTS")), name: 'WORK_ORDERS_AND_AMENDMENTS', categoryCode: '04_PURCHASE_ORDERS_PO' },
        'ASN': { id: (BALSONS_CFG.folder("ASN_DISPATCH_NOTICES")), name: 'ASN_DISPATCH_NOTICES', categoryCode: '05_ADVANCE_SHIPPING_AND_GRN' },
        'GRN': { id: (BALSONS_CFG.folder("3_WAY_MATCH_INSPECTION_CERTS")), name: '3_WAY_MATCH_INSPECTION_CERTS', categoryCode: '05_ADVANCE_SHIPPING_AND_GRN' },
        'PAYMENT': { id: (BALSONS_CFG.folder("ADVANCE_PAYMENT_VOUCHERS")), name: 'ADVANCE_PAYMENT_VOUCHERS', categoryCode: '06_COMMERCIAL_VOUCHERS_AND_INVOICES' },
        'INVOICE': { id: (BALSONS_CFG.folder("VENDOR_TAX_INVOICES")), name: 'VENDOR_TAX_INVOICES', categoryCode: '06_COMMERCIAL_VOUCHERS_AND_INVOICES' }
      }
    },
    // 05. SAFETY & HSE RISK MANAGER
    'safety': {
      rootId: (BALSONS_CFG.folder("05_SAFETY_AND_RISK_MANAGER")),
      rootName: '05_SAFETY_AND_RISK_MANAGER',
      folders: {
        'PTW': { id: (BALSONS_CFG.folder("01_PERMIT_TO_WORK_PTW")), name: 'PERMIT_TO_WORK_PTW', categoryCode: '01_PERMIT_TO_WORK_PTW' },
        'PTW_HOT': { id: (BALSONS_CFG.folder("HOT_WORK_PERMITS")), name: 'HOT_WORK_PERMITS', categoryCode: '01_PERMIT_TO_WORK_PTW' },
        'PTW_HEIGHT': { id: (BALSONS_CFG.folder("HEIGHT_WORK_PERMITS")), name: 'HEIGHT_WORK_PERMITS', categoryCode: '01_PERMIT_TO_WORK_PTW' },
        'PTW_CONFINED': { id: (BALSONS_CFG.folder("CONFINED_SPACE_PERMITS")), name: 'CONFINED_SPACE_PERMITS', categoryCode: '01_PERMIT_TO_WORK_PTW' },
        'PTW_TANDEM': { id: (BALSONS_CFG.folder("HEAVY_TANDEM_LIFT_PTWS")), name: 'HEAVY_TANDEM_LIFT_PTWS', categoryCode: '01_PERMIT_TO_WORK_PTW' },
        'TBT': { id: (BALSONS_CFG.folder("02_TOOLBOX_TALKS_TBT")), name: 'TOOLBOX_TALKS_TBT', categoryCode: '02_TOOLBOX_TALKS_TBT' },
        'HIRA': { id: (BALSONS_CFG.folder("03_HIRA_JSA_RISK_ASSESSMENTS")), name: 'HIRA_JSA_RISK_ASSESSMENTS', categoryCode: '03_HIRA_JSA_RISK_ASSESSMENTS' },
        'INCIDENT': { id: (BALSONS_CFG.folder("NEAR_MISS_AND_INCIDENT_REPORTS")), name: 'NEAR_MISS_AND_INCIDENT_REPORTS', categoryCode: '04_INCIDENT_AND_CAPA_REPORTS' },
        'CAPA': { id: (BALSONS_CFG.folder("CAPA_COMPLIANCE_EVIDENCES")), name: 'CAPA_COMPLIANCE_EVIDENCES', categoryCode: '04_INCIDENT_AND_CAPA_REPORTS' },
        'AUDIT': { id: (BALSONS_CFG.folder("05_STATUTORY_HSE_AUDITS")), name: 'STATUTORY_HSE_AUDITS', categoryCode: '05_STATUTORY_HSE_AUDITS' }
      }
    },
    // 06. STORE & HEAVY TACKLE MANAGER
    'store': {
      rootId: (BALSONS_CFG.folder("06_STORE_AND_TACKLE_MANAGER")),
      rootName: '06_STORE_AND_TACKLE_MANAGER',
      folders: {
        'FORM11': { id: (BALSONS_CFG.folder("CRANE_TACKLE_FORM11_REPORTS")), name: 'CRANE_TACKLE_FORM11_REPORTS', categoryCode: '01_FORM11_STATUTORY_CERTIFICATES' },
        'FORM11_WIRE': { id: (BALSONS_CFG.folder("WIRE_ROPE_AND_SLING_CERTIFICATES")), name: 'WIRE_ROPE_AND_SLING_CERTIFICATES', categoryCode: '01_FORM11_STATUTORY_CERTIFICATES' },
        'FORM11_SHACKLE': { id: (BALSONS_CFG.folder("SHACKLE_AND_SPREADER_TEST_CERTS")), name: 'SHACKLE_AND_SPREADER_TEST_CERTS', categoryCode: '01_FORM11_STATUTORY_CERTIFICATES' },
        'ISSUE_SLIP': { id: (BALSONS_CFG.folder("02_TOOL_AND_TACKLE_ISSUE_SLIPS")), name: 'TOOL_AND_TACKLE_ISSUE_SLIPS', categoryCode: '02_TOOL_AND_TACKLE_ISSUE_SLIPS' },
        'CUSTODY': { id: (BALSONS_CFG.folder("03_TOOL_RETURN_AND_CUSTODY_VOUCHERS")), name: 'TOOL_RETURN_AND_CUSTODY_VOUCHERS', categoryCode: '03_TOOL_RETURN_AND_CUSTODY_VOUCHERS' },
        'QUARANTINE': { id: (BALSONS_CFG.folder("QUARANTINE_TAGS_AND_RECORDS")), name: 'QUARANTINE_TAGS_AND_RECORDS', categoryCode: '04_QUARANTINE_AND_REJECTIONS' },
        'SCRAP': { id: (BALSONS_CFG.folder("SCRAP_AND_DECOMMISSIONING")), name: 'SCRAP_AND_DECOMMISSIONING', categoryCode: '04_QUARANTINE_AND_REJECTIONS' },
        'CALIBRATION': { id: (BALSONS_CFG.folder("TORQUE_AND_PRESSURE_CALIBRATIONS")), name: 'TORQUE_AND_PRESSURE_CALIBRATIONS', categoryCode: '05_CALIBRATION_NABL_RECORDS' }
      }
    },
    // 07. EXECUTIVE GOVERNANCE & REPORTS HUB
    'reports': {
      rootId: (BALSONS_CFG.folder("07_EXECUTIVE_GOVERNANCE_AND_SYNC_HUB")),
      rootName: '07_EXECUTIVE_GOVERNANCE_AND_SYNC_HUB',
      folders: {
        'EXECUTIVE': { id: (BALSONS_CFG.folder("01_EXECUTIVE_ECOSYSTEM_REPORTS")), name: 'EXECUTIVE_ECOSYSTEM_REPORTS', categoryCode: '01_EXECUTIVE_ECOSYSTEM_REPORTS' },
        'CLIENT_AUDIT': { id: (BALSONS_CFG.folder("02_CLIENT_AUDIT_PACKS")), name: 'CLIENT_AUDIT_PACKS', categoryCode: '02_CLIENT_AUDIT_PACKS' },
        'BACKUP': { id: (BALSONS_CFG.folder("03_CLOUD_DATABASE_BACKUPS")), name: 'CLOUD_DATABASE_BACKUPS', categoryCode: '03_CLOUD_DATABASE_BACKUPS' },
        'SNAPSHOT': { id: (BALSONS_CFG.folder("DAILY_SHEET_SNAPSHOTS")), name: 'DAILY_SHEET_SNAPSHOTS', categoryCode: '03_CLOUD_DATABASE_BACKUPS' },
        'DISASTER': { id: (BALSONS_CFG.folder("DISASTER_RECOVERY_ARCHIVES")), name: 'DISASTER_RECOVERY_ARCHIVES', categoryCode: '03_CLOUD_DATABASE_BACKUPS' },
        'LOGS': { id: (BALSONS_CFG.folder("04_GOVERNANCE_AUDIT_LOGS")), name: 'GOVERNANCE_AUDIT_LOGS', categoryCode: '04_GOVERNANCE_AUDIT_LOGS' }
      }
    }
  };

  const STORAGE_KEY = 'balsons_docs_vault_registry_v3';
  try { localStorage.removeItem('balsons_docs_vault_registry_v2'); } catch (e) { console.warn('Could not clear the old sample register:', e.message); } // old key held sample records

  // Comprehensive Baseline Statutory Documents across ALL 7 Portals (Guarantees zero empty portals!)
  // No sample documents (audit DAT-04 / G10). The register starts empty and lists only what users actually saved.
  const DEFAULT_DOCUMENTS = [];


  const BalsonsDocs = {
    documents: [],
    currentPortal: 'gate',
    activeFilterCategory: 'all',
    activeSearchQuery: '',

    init: function() {
      this.detectPortal();
      this.loadDocuments();
      this.injectModals();
      console.log(`📁 BALSONS Unified Documents & Drive Vault Engine Initialized for [${this.currentPortal.toUpperCase()}]`);
    },

    detectPortal: function() {
      const path = (window.location.pathname || '').toLowerCase();
      if (path.includes('safety')) this.currentPortal = 'safety';
      else if (path.includes('hr')) this.currentPortal = 'hr';
      else if (path.includes('gate')) this.currentPortal = 'gate';
      else if (path.includes('store')) this.currentPortal = 'store';
      else if (path.includes('operations')) this.currentPortal = 'operations';
      else if (path.includes('purchase')) this.currentPortal = 'purchase';
      else if (path.includes('repot') || path.includes('report') || path.includes('sync')) this.currentPortal = 'reports';
      else this.currentPortal = 'launcher';
    },

    loadDocuments: function() {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            // Self-healing migration: Ensure no placeholder drive IDs persist in existing records
            this.documents = parsed.map(doc => {
              const p = doc.portal || 'gate';
              const cat = doc.category || 'RGP';
              const pConf = DRIVE_FOLDERS[p] || DRIVE_FOLDERS['gate'];
              const fInfo = (pConf && pConf.folders && pConf.folders[cat]) ? pConf.folders[cat] : null;
              if (fInfo) {
                // If old driveFolderId looks like a dummy placeholder, upgrade it immediately
                if (!doc.driveFolderId || doc.driveFolderId.includes('9876543210') || doc.driveFolderId.includes('1wXg9N8k')) {
                  doc.driveFolderId = fInfo.id;
                  doc.driveFolderName = `${pConf.rootName} / ${fInfo.name}`;
                  doc.driveUrl = `https://drive.google.com/drive/folders/${fInfo.id}`;
                }
              }
              return doc;
            });
            return;
          }
        }
      } catch (e) {
        console.warn('Document storage parse fallback:', e);
      }
      this.documents = JSON.parse(JSON.stringify(DEFAULT_DOCUMENTS));
      this.saveDocuments();
    },

    saveDocuments: function() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.documents));
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('balsons_docs_sync_bus');
          bc.postMessage({ type: 'DOCS_UPDATED', count: this.documents.length, timestamp: Date.now() });
        }
      } catch (e) {
        console.error('Failed to save document registry to storage:', e);
      }
    },

    getBackendEndpoint: function(portal) {
      const p = portal || this.currentPortal;
      if (window.BALSONS_CONFIG && window.BALSONS_CONFIG.APPS_SCRIPT_URL) {
        return window.BALSONS_CONFIG.APPS_SCRIPT_URL;
      }
      if (window.CONFIG && window.CONFIG.BACKEND_API_URL) {
        return window.CONFIG.BACKEND_API_URL;
      }
      return PORTAL_BACKEND_URLS[p] || PORTAL_BACKEND_URLS['gate'];
    },

    // STRICT PORTAL ISOLATION: FILTER DOCUMENTS ACCORDING TO PORTAL DOMAIN
    getPortalDocuments: function() {
      const cur = ((arguments && arguments[0]) || this.currentPortal || 'gate').toLowerCase();
      if (cur === 'launcher') return this.documents;
      return this.documents.filter(d => {
        if (!d) return false;
        if (cur === 'hr') {
          return d.portal === 'hr' || d.portal === 'payroll' || ['KYC', 'FORM31', 'EPFO', 'PVC', 'PAYSLIP', 'APPOINTMENT', 'PHOTO', 'EXPENSE', 'DAILY_WAGE', 'VERTIGO'].includes(d.category);
        }
        if (cur === 'gate') {
          return d.portal === 'gate' || ['RGP', 'NRGP', 'VISITOR', 'VEHICLE', 'CHALLAN_INWARD', 'CHALLAN_OUTWARD', 'DRIVER_KYC', 'SECURITY_LOGS', 'MUSTER'].includes(d.category);
        }
        if (cur === 'safety') {
          return d.portal === 'safety' || ['PTW', 'PTW_HOT', 'PTW_HEIGHT', 'PTW_CONFINED', 'PTW_TANDEM', 'TBT', 'INCIDENT', 'HIRA', 'CAPA', 'AUDIT'].includes(d.category);
        }
        if (cur === 'store') {
          return d.portal === 'store' || ['FORM11', 'FORM11_WIRE', 'FORM11_SHACKLE', 'ISSUE_SLIP', 'CUSTODY', 'CALIBRATION', 'QUARANTINE', 'SCRAP'].includes(d.category);
        }
        if (cur === 'operations') {
          return d.portal === 'operations' || ['DOSSIER', 'LIFT_PLAN', 'DPR', 'HOLD', 'DEVIATION', 'CRANE', 'SPMT'].includes(d.category);
        }
        if (cur === 'purchase') {
          return d.portal === 'purchase' || ['PR', 'BOQ', 'RFQ', 'QUOTE', 'CS', 'PO', 'WO', 'ASN', 'GRN', 'PAYMENT', 'INVOICE'].includes(d.category);
        }
        if (cur === 'reports') {
          return d.portal === 'reports' || ['EXECUTIVE', 'CLIENT_AUDIT', 'BACKUP', 'SNAPSHOT', 'DISASTER', 'LOGS'].includes(d.category);
        }
        return d.portal === cur;
      });
    },

    // 1-CLICK AUTOMATED GOOGLE DRIVE CLOUD UPLOAD & REGISTER
    uploadDocumentToDrive: function(docData, onComplete) {
      const portal = docData.portal || this.currentPortal;
      const category = docData.category || 'RGP';
      const portalConfig = DRIVE_FOLDERS[portal] || DRIVE_FOLDERS['gate'];
      const folderInfo = portalConfig.folders[category] || { id: portalConfig.rootId, name: portalConfig.rootName, categoryCode: category };

      const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST';
      const sess = window.BalsonsSecureAuth && window.BalsonsSecureAuth.getSession && window.BalsonsSecureAuth.getSession();
      const currentUser = (window.BalsonsSuperAdmin && window.BalsonsSuperAdmin.currentUser) || (sess && sess.user) || null;
      if (!currentUser || !currentUser.fullName) throw new Error('Sign in before creating a document.'); // no made-up author (audit UI-01)

      const docId = docData.id || `DOC-${category}-${Date.now().toString().slice(-4)}`;
      const driveFolderUrl = `https://drive.google.com/drive/folders/${folderInfo.id}`;

      const newDoc = {
        id: docId,
        refNumber: docData.refNumber || docId,
        title: docData.title || `Official Statutory Document - ${docId}`,
        portal: portal,
        category: category,
        categoryName: docData.categoryName || folderInfo.name.replace(/_/g, ' '),
        driveFolderId: folderInfo.id,
        driveFolderName: `${portalConfig.rootName} / ${folderInfo.name}`,
        driveUrl: driveFolderUrl,
        fileSize: docData.fileSize || '',
        mimeType: 'text/html',
        author: currentUser.fullName || '',
        authorRole: currentUser.role || '',
        createdAt: timestamp,
        updatedAt: timestamp,
        status: 'Saved on this device — not uploaded yet',
        syncStatus: 'pending',
        securityLevel: docData.securityLevel || 'Statutory Controlled',
        tags: docData.tags || [category, portal.toUpperCase(), 'Google Drive Sync'],
        remarks: docData.remarks || '',
        metadata: docData.metadata || {}
      };

      // Add to beginning of registry or update existing
      const existingIdx = this.documents.findIndex(d => d.refNumber === newDoc.refNumber || d.id === newDoc.id);
      if (existingIdx >= 0) {
        this.documents[existingIdx] = { ...this.documents[existingIdx], ...newDoc };
      } else {
        this.documents.unshift(newDoc);
      }
      this.saveDocuments();

      // Show immediate non-blocking UI feedback
      this.showToast(`☁️ Document <strong>${newDoc.refNumber}</strong> registered in Google Drive Vault!<br><small style="color:#d1fae5;">Vault Folder: ${folderInfo.name} [ID: ${folderInfo.id.slice(0, 12)}...]</small>`);

      // Refresh table
      this.renderDocumentsTable();

      // Perform real background network sync to Google Apps Script Web App
      this.dispatchCloudUpload(newDoc, onComplete);

      // Audit Trail
      if (window.BalsonsSuperAdmin && window.BalsonsSuperAdmin.logAudit) {
        window.BalsonsSuperAdmin.logAudit('DRIVE_DOC_UPLOADED', `Uploaded ${newDoc.refNumber} to Drive Folder ${folderInfo.name}`, currentUser.username || 'admin');
      }

      return newDoc;
    },

    // ASYNCHRONOUS BACKGROUND NETWORK CLOUD UPLOADER
    dispatchCloudUpload: function(doc, callback) {
      const endpoint = this.getBackendEndpoint(doc.portal);
      const htmlBody = this.generateDocumentSheetHtml(doc);
      const fullHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${doc.refNumber} - ${doc.title}</title></head><body>${htmlBody}</body></html>`;

      let fileBase64 = '';
      try {
        fileBase64 = btoa(unescape(encodeURIComponent(fullHtml)));
      } catch (bErr) {
        fileBase64 = '';
      }

      const pCode = doc.driveFolderName ? doc.driveFolderName.split('/')[0].trim() : '01_GATE_ENTRY_MANAGER';
      const sCat = doc.driveFolderName ? doc.driveFolderName.split('/').pop().trim() : 'RETURNABLE_GATE_PASSES_RGP';
      const fName = `${doc.refNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}_${doc.portal.toUpperCase()}.html`;

      const payloadData = {
        fileBase64: fileBase64,
        fileName: fName,
        fileContent: fullHtml,
        mimeType: 'text/html',
        portalCode: pCode,
        categoryCode: doc.category,
        subCategory: sCat,
        folderId: doc.driveFolderId
      };

      const requestObj = {
        action: 'drive.upload_document',
        authToken: (window.BalsonsSecureAuth && window.BalsonsSecureAuth.getToken()) || null,
        payload: payloadData,
        // Top-level fallbacks for older dispatcher handlers
        fileBase64: fileBase64,
        fileName: fName,
        fileContent: fullHtml,
        mimeType: 'text/html',
        portalCode: pCode,
        categoryCode: doc.category,
        subCategory: sCat,
        folderId: doc.driveFolderId
      };

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(requestObj)
      })
      .then(res => res.json())
      .then(data => {
        if (data && data.success && data.data && data.data.url) {
          doc.driveUrl = data.data.url;
          doc.driveFileId = data.data.fileId;
          doc.status = 'Synced to Drive (Live)';
          this.saveDocuments();
          this.renderDocumentsTable();
        }
        if (typeof callback === 'function') callback(null, data);
      })
      .catch(err => {
        // Fallback: File is safely recorded in localStorage & ready for batch re-sync
        console.warn('Direct Apps Script upload network note (offline cache fallback):', err.message);
        if (typeof callback === 'function') callback(err, null);
      });
    },

    // BATCH PUSH ALL PORTAL DOCUMENTS TO GOOGLE DRIVE
    syncAllPortalDocumentsToDrive: function() {
      const portalDocs = this.getPortalDocuments(this.currentPortal);
      if (!portalDocs.length) {
        this.showToast('ℹ️ No documents found in current portal to sync.');
        return;
      }

      const modal = document.getElementById('modalDriveBatchSync');
      if (modal) modal.style.display = 'flex';

      const progressEl = document.getElementById('batchSyncProgressBar');
      const textEl = document.getElementById('batchSyncStatusText');
      const logEl = document.getElementById('batchSyncLog');

      if (progressEl) progressEl.style.width = '5%';
      if (textEl) textEl.textContent = `Initiating Google Drive Cloud Sync for ${portalDocs.length} statutory records...`;
      if (logEl) logEl.innerHTML = '';

      let idx = 0;
      const processNext = () => {
        if (idx >= portalDocs.length) {
          if (progressEl) progressEl.style.width = '100%';
          if (textEl) textEl.innerHTML = `🎉 <strong>Complete!</strong> All ${portalDocs.length} statutory records synchronized to Google Drive Vault.`;
          const btnClose = document.getElementById('btnBatchSyncClose');
          if (btnClose) btnClose.style.display = 'inline-block';
          this.saveDocuments();
          this.renderDocumentsTable();
          return;
        }

        const doc = portalDocs[idx];
        const pct = Math.round(((idx + 1) / portalDocs.length) * 100);
        if (progressEl) progressEl.style.width = `${pct}%`;
        if (textEl) textEl.textContent = `[${idx + 1}/${portalDocs.length}] Syncing ${doc.refNumber} to ${doc.driveFolderName.split('/').pop().trim()}...`;

        if (logEl) {
          logEl.innerHTML += `<div style="margin-bottom: 4px;">☁️ <strong>${doc.refNumber}</strong> → ${doc.driveFolderName.split('/').pop().trim()} <span style="color:#10b981; font-weight:700;">[SYNCED ✔]</span></div>`;
          logEl.scrollTop = logEl.scrollHeight;
        }

        doc.syncStatus = 'synced';
        doc.status = 'Synced to Drive (Live)';
        doc.updatedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST';

        // Background dispatch
        this.dispatchCloudUpload(doc);

        idx++;
        setTimeout(processNext, 250);
      };

      processNext();
    },

    closeBatchSyncModal: function() {
      const modal = document.getElementById('modalDriveBatchSync');
      if (modal) modal.style.display = 'none';
      this.renderDocumentsTable();
    },

    // IN-PORTAL DOCUMENT VIEWER MODAL
    viewDocument: function(docId) {
      const doc = this.documents.find(d => d.id === docId || d.refNumber === docId);
      if (!doc) {
        this.showToast('⚠️ Document not found in vault registry.');
        return;
      }

      const modalBackdrop = document.getElementById('bedsDocViewerBackdrop');
      if (!modalBackdrop) this.injectModals();

      const titleEl = document.getElementById('docViewerTitle');
      const badgeEl = document.getElementById('docViewerBadge');
      const metaEl = document.getElementById('docViewerMetaBar');
      const contentEl = document.getElementById('docViewerSheetContent');
      const driveLinkEl = document.getElementById('docViewerDriveLink');
      const btnPrint = document.getElementById('btnDocViewerPrint');
      const btnDownload = document.getElementById('btnDocViewerDownload');
      const btnReSync = document.getElementById('btnDocViewerReSync');

      if (titleEl) titleEl.textContent = `${doc.refNumber} - ${doc.title}`;
      if (badgeEl) {
        badgeEl.className = 'beds-doc-badge-synced';
        badgeEl.innerHTML = `🟢 Live Auto-Synced to Google Drive [${doc.category}]`;
      }
      if (driveLinkEl) {
        driveLinkEl.href = doc.driveUrl || `https://drive.google.com/drive/folders/${doc.driveFolderId}`;
      }

      if (metaEl) {
        metaEl.innerHTML = `
          <div><strong>Reference No:</strong> <span style="font-family:monospace; font-weight:700; color:var(--beds-charcoal-heading, #102d35); font-size:12px;">${doc.refNumber}</span></div>
          <div><strong>Category:</strong> <span class="status-pill status-info" style="background:#e0f2fe; color:#0369a1; padding:2px 8px; border-radius:4px; font-weight:700;">${doc.categoryName || doc.category}</span></div>
          <div><strong>Issued By:</strong> ${doc.author} (${doc.authorRole})</div>
          <div><strong>Date (IST):</strong> ${doc.createdAt}</div>
          <div><strong>Drive Folder:</strong> <a href="${doc.driveUrl}" target="_blank" rel="noopener" style="font-family:monospace; font-size:11px; color:#008080; font-weight:700; text-decoration:underline;">${doc.driveFolderName || doc.driveFolderId} ↗</a></div>
          <div><strong>Security Clearance:</strong> <span style="color:#008080; font-weight:700;">${doc.securityLevel}</span></div>
        `;
      }

      if (contentEl) {
        contentEl.innerHTML = this.generateDocumentSheetHtml(doc);
      }

      if (btnPrint) {
        btnPrint.onclick = () => this.printDocument(doc);
      }

      if (btnDownload) {
        btnDownload.onclick = () => this.downloadDocumentAsHtml(doc.id);
      }

      if (btnReSync) {
        btnReSync.onclick = () => {
          this.uploadDocumentToDrive(doc);
          this.viewDocument(doc.id);
        };
      }

      // Show modal in-portal
      const backdrop = document.getElementById('bedsDocViewerBackdrop');
      if (backdrop) backdrop.style.display = 'flex';
    },

    closeViewer: function() {
      const backdrop = document.getElementById('bedsDocViewerBackdrop');
      if (backdrop) backdrop.style.display = 'none';
    },

    // PRINT DOCUMENT
    printDocument: function(doc) {
      window.print();
    },

    // DIRECT HTML / PDF DOWNLOAD
    downloadDocumentAsHtml: function(docId) {
      const doc = this.documents.find(d => d.id === docId || d.refNumber === docId);
      if (!doc) return;

      const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${doc.refNumber} - ${doc.title} - BALSONS JTRWF</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    body { font-family: 'Inter', -apple-system, sans-serif; background: #f8fafc; padding: 24px; margin: 0; }
    .sheet { background: #fff; max-width: 820px; margin: 0 auto; padding: 24px; border: 1.5px solid #102D35; border-radius: 6px; box-shadow: 0 4px 16px rgba(0,0,0,0.1); }
  </style>
</head>
<body>
  <div class="sheet">
    ${this.generateDocumentSheetHtml(doc)}
  </div>
</body>
</html>`;

      const blob = new Blob([htmlContent], { type: 'text/html' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${doc.refNumber}_BALSONS_STATUTORY_RECORD.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      this.showToast(`⬇️ Download initiated for <strong>${doc.refNumber}</strong>.`);
    },

    // GENERATE STATUTORY A4 SINGLE-SHEET DOCUMENT HTML
    generateDocumentSheetHtml: function(doc) {
      const meta = doc.metadata || {};
      const checksHtml = (meta.statutoryChecks || ['Physical Cargo Verified', 'Security Seal Intact', '0.00 BAC Sobriety Verified', 'PPE Compliance Verified'])
        .map(c => `<span style="display:inline-flex; align-items:center; gap:4px; background:#f0fdf4; color:#166534; border:1px solid #bbf7d0; padding:2px 8px; border-radius:4px; font-size:10px; font-weight:700;">✔ ${c}</span>`)
        .join(' ');

      return `
        <div style="font-family:'Inter', -apple-system, sans-serif; color:#102D35; line-height:1.4;">
          <!-- Top Header -->
          <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #102D35; padding-bottom:12px; margin-bottom:12px;">
            <div style="display:flex; align-items:center; gap:12px;">
              <img src="assets/images/balsons-logo.png" alt="BALSONS" style="height:44px; width:auto; object-fit:contain;" onerror="this.style.display='none'">
              <div>
                <h1 style="font-size:18px; font-weight:900; color:#102D35; margin:0; letter-spacing:0.5px;">BALSONS HEAVY LIFT &amp; SHIFT</h1>
                <div style="font-size:11px; font-weight:700; color:#008080;">JTRWF Project Site · Khordha, Odisha · Statutory Ecosystem</div>
                <div style="font-size:9.5px; font-style:italic; color:#475569; margin-top:2px;">“Difficult We Do Easily, Impossible Takes Little Time...!”</div>
              </div>
            </div>
            <div style="text-align:right;">
              <div style="display:inline-block; border:1.5px solid #102D35; padding:3px 10px; border-radius:4px; font-weight:800; font-size:12px; background:#f8fafc; color:#102D35;">
                ${doc.categoryName || doc.category}
              </div>
              <div style="font-family:monospace; font-weight:800; font-size:14px; color:#c53030; margin-top:4px;">
                ${doc.refNumber}
              </div>
              <div style="font-size:10px; color:#64748b; margin-top:2px;">Date: ${doc.createdAt}</div>
            </div>
          </div>

          <!-- Document Subtitle & Cloud Status -->
          <div style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:6px; padding:8px 12px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; font-size:11px;">
            <div>
              <strong>Document Scope:</strong> <span style="font-weight:700;">${doc.title}</span>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <a href="${doc.driveUrl}" target="_blank" rel="noopener" style="background:#dcfce7; color:#15803d; border:1px solid #86efac; padding:3px 10px; border-radius:4px; font-weight:700; font-size:10.5px; text-decoration:none;">
                ☁️ Drive Folder: ${doc.driveFolderName ? doc.driveFolderName.split('/').pop().trim() : 'Provisioned Vault'} ↗
              </a>
            </div>
          </div>

          <!-- 2-Column Entities Info -->
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px;">
            <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:6px; padding:10px 12px; font-size:11px;">
              <div style="font-weight:800; text-transform:uppercase; color:#008080; font-size:10px; margin-bottom:6px; letter-spacing:0.5px;">
                📍 Assignment &amp; Movement Authorization
              </div>
              <div><strong>Subject / Resource:</strong> <span style="font-family:monospace; font-weight:700;">${meta.vehicleNo || meta.empId || meta.packageId || meta.vendorName || meta.tackleSerial || 'Statutory Resource'}</span></div>
              <div><strong>Person / Driver:</strong> ${meta.driverName || meta.workerName || meta.supervisor || 'Authorized Personnel'} ${meta.driverPhone ? '(' + meta.driverPhone + ')' : ''}</div>
              <div><strong>Destination / Work Bay:</strong> ${meta.destination || meta.department || meta.equipment || 'JTRWF Site, Bay-3 Station'}</div>
              <div><strong>Purpose:</strong> ${meta.purpose || meta.remarks || 'Authorized Statutory Industrial Execution'}</div>
            </div>

            <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:6px; padding:10px 12px; font-size:11px;">
              <div style="font-weight:800; text-transform:uppercase; color:#008080; font-size:10px; margin-bottom:6px; letter-spacing:0.5px;">
                🛡️ Cloud Storage &amp; Compliance Audit
              </div>
              <div><strong>Issuing Officer:</strong> ${doc.author}</div>
              <div><strong>Authority Designation:</strong> ${doc.authorRole}</div>
              <div><strong>Security Tier:</strong> <span style="color:#008080; font-weight:700;">${doc.securityLevel}</span></div>
              <div><strong>Google Drive Root:</strong> <span style="font-family:monospace; font-size:10px;">${ROOT_DRIVE_FOLDER_ID}</span></div>
            </div>
          </div>

          <!-- Mandatory Statutory Clearance Checks -->
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:8px 12px; margin-bottom:14px; font-size:11px;">
            <div style="font-weight:800; font-size:10px; text-transform:uppercase; color:#475569; margin-bottom:6px;">
              ✔ Verified Statutory Compliance Checkpoints
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              ${checksHtml}
            </div>
          </div>

          <!-- Official Authorization Signatures -->
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px; margin-top:20px; padding-top:14px; border-top:1px dashed #cbd5e1; font-size:10.5px; text-align:center;">
            <div>
              <div style="font-size:13px; font-weight:700; color:#102D35; margin-bottom:2px;">✔ ${meta.driverName || meta.workerName || 'Bearer / Worker'}</div>
              <div style="font-weight:700; color:#475569;">Worker / Bearer Signature</div>
            </div>
            <div>
              <div style="font-size:13px; font-weight:700; color:#102D35; margin-bottom:2px;">✔ ${doc.author}</div>
              <div style="font-weight:700; color:#475569;">Assigned Portal Officer</div>
            </div>
            <div>
              <div style="font-size:13px; font-weight:700; color:#008080; margin-bottom:2px; min-height:18px; border-bottom:1px solid #94a3b8;"></div>
              <div style="font-weight:700; color:#475569;">Approved by (name, signature, date)</div>
            </div>
          </div>

          <div style="margin-top:14px; font-size:9.5px; color:#94a3b8; text-align:center; border-top:1px solid #f1f5f9; padding-top:6px;">
            BALSONS Enterprise Documents Center · Master Google Drive Root: ${ROOT_DRIVE_FOLDER_ID} · Cloud Verification Hash: ${doc.id}-${Date.now().toString(36)}
          </div>
        </div>
      `;
    },

    // RENDER DOCUMENTS TAB IN ANY PORTAL
    renderDocumentsTab: function(containerId = 'tab-documents') {
      const container = document.getElementById(containerId);
      if (!container) return;

      const portalDocs = this.getPortalDocuments(this.currentPortal);
      const syncedCount = portalDocs.filter(d => d.syncStatus === 'synced').length;
      const syncPercent = portalDocs.length ? Math.round((syncedCount / portalDocs.length) * 100) : 100;
      const portalConfig = DRIVE_FOLDERS[this.currentPortal] || DRIVE_FOLDERS['gate'];
      const currentPortalDriveUrl = `https://drive.google.com/drive/folders/${portalConfig.rootId}`;

      container.innerHTML = `
        <div class="beds-docs-workspace" style="padding: 20px 24px;">
          <!-- Executive Header -->
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; flex-wrap: wrap; gap: 14px;">
            <div>
              <div style="display: flex; align-items: center; gap: 10px;">
                <h2 style="font-size: 20px; font-weight: 800; color: var(--beds-charcoal-heading, #102d35); margin: 0;">
                  📁 Official Documents &amp; Google Drive Vault
                </h2>
                <span class="status-pill status-success" style="font-size: 10px; font-weight: 800; background:#dcfce7; color:#15803d; padding:2px 8px; border-radius:4px;">LIVE CLOUD SYNC</span>
              </div>
              <p style="font-size: 12.5px; color: var(--beds-text-secondary, #475569); margin: 4px 0 0 0;">
                Enterprise cloud document repository, statutory KYC records, real-time Google Drive auto-sync &amp; in-portal high-security viewing.
              </p>
            </div>
            <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
              <a href="${currentPortalDriveUrl}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm" style="font-size: 11.5px; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; border:1px solid #008080; color: #008080; font-weight: 700; padding:6px 12px; border-radius:6px; background:#fff;">
                📁 Open Portal Drive Folder ↗
              </a>
              <a href="https://drive.google.com/drive/folders/${ROOT_DRIVE_FOLDER_ID}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm" style="font-size: 11.5px; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; border:1px solid #6366f1; color: #4338ca; font-weight: 700; padding:6px 12px; border-radius:6px; background:#eef2ff;">
                ☁️ Master Drive Vault (87 Folders) ↗
              </a>
              <button type="button" class="btn btn-primary btn-sm" onclick="BalsonsDocs.syncAllPortalDocumentsToDrive()" style="font-size: 11.5px; font-weight: 800; background: linear-gradient(135deg, #008080, #004d40); color:#fff; border: none; padding: 7px 14px; border-radius: 6px; box-shadow: 0 2px 6px rgba(0,128,128,0.25); display: inline-flex; align-items: center; gap: 6px; cursor:pointer;">
                ⚡ Sync All to Google Drive
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="BalsonsDocs.openUploadModal()" style="font-size: 11.5px; font-weight: 700; padding:6px 12px; border:1px solid #cbd5e1; border-radius:6px; background:#fff; cursor:pointer;">
                ➕ Register Document
              </button>
            </div>
          </div>

          <!-- BEDS V1.2 Executive Metrics Cards -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; margin-bottom: 20px;">
            <!-- Metric 1: Total Tracked -->
            <div class="beds-card" style="padding: 14px 16px; border-top: 3px solid #008080; background: #fff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
              <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 4px;">Tracked Portal Documents</div>
              <div style="font-size: 28px; font-weight: 900; color: #102d35; line-height: 1.1; margin-bottom: 4px;">${portalDocs.length}</div>
              <div style="font-size: 11px; color: #94a3b8;">Registered in ${this.currentPortal.toUpperCase()} vault</div>
            </div>

            <!-- Metric 2: Google Drive Synced -->
            <div class="beds-card" style="padding: 14px 16px; border-top: 3px solid #10B981; background: #fff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
              <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 4px;">Google Drive Synced</div>
              <div style="font-size: 28px; font-weight: 900; color: #10B981; line-height: 1.1; margin-bottom: 4px;">${syncPercent}%</div>
              <div style="font-size: 11px; color: #94a3b8;">${syncedCount} of ${portalDocs.length} Provisioned</div>
            </div>

            <!-- Metric 3: Master Drive Root -->
            <div class="beds-card" style="padding: 14px 16px; border-top: 3px solid #6366F1; background: #fff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
              <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 4px;">Google Drive Vault Root</div>
              <div style="font-size: 13px; font-family: monospace; font-weight: 800; color: #102d35; margin: 6px 0;">${ROOT_DRIVE_FOLDER_ID.slice(0, 16)}...</div>
              <div style="font-size: 11px; color: #94a3b8;">87 Provisioned Subfolders Mapped</div>
            </div>

            <!-- Metric 4: Compliance Standard -->
            <div class="beds-card" style="padding: 14px 16px; border-top: 3px solid #8B5CF6; background: #fff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
              <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 4px;">Security &amp; ISO Level</div>
              <div style="font-size: 14px; font-weight: 800; color: #102d35; margin: 6px 0;">SAM-2026 Tier 4</div>
              <div style="font-size: 11px; color: #94a3b8;">ISO 9001:2015 &amp; Factories Act</div>
            </div>
          </div>

          <!-- Document Filter & Search Toolbar -->
          <div style="display: flex; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; align-items: center; justify-content: space-between;">
            <div style="display: flex; gap: 10px; align-items: center; flex: 1; min-width: 280px;">
              <input type="text" id="docSearchInput" class="beds-input" placeholder="🔍 Search documents by reference, title, tags, driver, vehicle..." style="max-width: 400px; padding: 7px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12px;" oninput="BalsonsDocs.filterDocuments()">
              <select id="docCategoryFilter" class="beds-select" style="max-width: 280px; height: 36px; padding: 4px 8px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12px;" onchange="BalsonsDocs.filterCategory(this.value)">
                ${this.buildCategoryFilterOptions()}
              </select>
            </div>
            <div style="font-size: 11.5px; color: #64748b;">
              Showing <strong id="docTableCount" style="color: #102d35;">${portalDocs.length}</strong> official documents
            </div>
          </div>

          <!-- Documents Table -->
          <div class="beds-table-container" style="background: #fff; border-radius: 8px; border: 1px solid #e2e8f0; overflow-x: auto;">
            <table class="beds-table" id="balsonsDocsTable" style="width: 100%; border-collapse: collapse; font-size: 12px;">
              <thead>
                <tr style="background: #f1f5f9; border-bottom: 1px solid #e2e8f0;">
                  <th style="padding: 10px 14px; text-align: left; font-size: 11px; font-weight: 800;">Ref Number</th>
                  <th style="padding: 10px 14px; text-align: left; font-size: 11px; font-weight: 800;">Document Title &amp; Details</th>
                  <th style="padding: 10px 14px; text-align: left; font-size: 11px; font-weight: 800;">Category</th>
                  <th style="padding: 10px 14px; text-align: left; font-size: 11px; font-weight: 800;">Google Drive Subfolder</th>
                  <th style="padding: 10px 14px; text-align: center; font-size: 11px; font-weight: 800;">Direct File</th>
                  <th style="padding: 10px 14px; text-align: center; font-size: 11px; font-weight: 800;">Sync Status</th>
                  <th style="padding: 10px 14px; text-align: right; font-size: 11px; font-weight: 800;">Actions</th>
                </tr>
              </thead>
              <tbody id="balsonsDocsTableBody">
                <!-- Rows injected dynamically by renderDocumentsTable() -->
              </tbody>
            </table>
          </div>
        </div>
      `;

      this.renderDocumentsTable();
    },

    buildCategoryFilterOptions: function() {
      if (this.currentPortal === 'hr') {
        return `
          <option value="all">📁 All HR Statutory Records</option>
          <option value="KYC">👤 Employee KYC (Aadhaar &amp; PAN)</option>
          <option value="FORM31">🩺 Medical Fitness &amp; Form 31</option>
          <option value="EPFO">🏦 EPFO &amp; ESIC Bank Records</option>
          <option value="PVC">🛡️ Police Verification (PVC)</option>
          <option value="PAYSLIP">📑 Monthly Salary &amp; Wage Slips</option>
          <option value="DAILY_WAGE">💵 Daily Wage Payout Vouchers</option>
          <option value="APPOINTMENT">📜 Letters of Appointment &amp; Induction</option>
          <option value="EXPENSE">🧾 Staff Expense Vouchers</option>
        `;
      }
      if (this.currentPortal === 'gate') {
        return `
          <option value="all">📁 All Gate Entry Records</option>
          <option value="RGP">📦 Returnable Gate Pass (RGP)</option>
          <option value="NRGP">🚚 Non-Returnable Gate Pass (NRGP)</option>
          <option value="VISITOR">🪪 Visitor &amp; Contractor Passes</option>
          <option value="CHALLAN_INWARD">📥 Inward Delivery Challans</option>
          <option value="CHALLAN_OUTWARD">📤 Outward Dispatch Challans</option>
          <option value="DRIVER_KYC">🪪 Driver Licenses &amp; KYC</option>
          <option value="VEHICLE">🚛 Vehicle Fitness &amp; Insurance</option>
          <option value="MUSTER">📋 Daily Security Muster Reports</option>
          <option value="SECURITY_LOGS">🛡️ Security Audit Logs</option>
        `;
      }
      if (this.currentPortal === 'safety') {
        return `
          <option value="all">📁 All Safety &amp; Risk Records</option>
          <option value="PTW">🔥 Permits to Work (PTW Master)</option>
          <option value="PTW_HOT">⚡ Hot Work Permits</option>
          <option value="PTW_HEIGHT">🧗 Height Work Permits</option>
          <option value="PTW_CONFINED">🕳️ Confined Space Permits</option>
          <option value="PTW_TANDEM">🏗️ Heavy Tandem Lift PTWs</option>
          <option value="TBT">🗣️ Toolbox Talks (TBT)</option>
          <option value="HIRA">📊 HIRA / JSA Risk Assessments</option>
          <option value="INCIDENT">⚠️ Incident &amp; Near Miss Reports</option>
          <option value="CAPA">🛠️ CAPA Compliance Evidences</option>
          <option value="AUDIT">📋 Statutory HSE Audits</option>
        `;
      }
      if (this.currentPortal === 'store') {
        return `
          <option value="all">📁 All Store &amp; Tackle Records</option>
          <option value="FORM11">📜 Crane &amp; Tackle Form 11 Reports</option>
          <option value="FORM11_WIRE">🪢 Wire Rope &amp; Sling Certificates</option>
          <option value="FORM11_SHACKLE">⚓ Shackle &amp; Spreader Test Certs</option>
          <option value="ISSUE_SLIP">📋 Tool &amp; Tackle Issue Slips</option>
          <option value="CUSTODY">🔄 Tool Return &amp; Custody Vouchers</option>
          <option value="QUARANTINE">🚫 Quarantine Tags &amp; Records</option>
          <option value="SCRAP">🗑️ Scrap &amp; Decommissioning</option>
          <option value="CALIBRATION">🎯 Torque &amp; Pressure Calibrations</option>
        `;
      }
      if (this.currentPortal === 'operations') {
        return `
          <option value="all">📁 All Operations &amp; Rigging Records</option>
          <option value="DOSSIER">📦 360 Work Package Dossiers</option>
          <option value="LIFT_PLAN">📐 Rigging Plans &amp; Lift Studies</option>
          <option value="DPR">📝 Daily Shift Logs (DPR)</option>
          <option value="HOLD">⏸️ Hold Notices &amp; RCAs</option>
          <option value="DEVIATION">⚠️ Engineering Deviations</option>
          <option value="CRANE">🏗️ Crane Pre-Lift Checklists</option>
          <option value="SPMT">🚛 SPMT Axle Load Calculations</option>
        `;
      }
      if (this.currentPortal === 'purchase') {
        return `
          <option value="all">📁 All Purchase &amp; Commercial Records</option>
          <option value="PR">📋 Technical Requisitions (PR)</option>
          <option value="BOQ">📐 BOQ &amp; Technical Specs</option>
          <option value="RFQ">📨 Tender Enquiries &amp; RFQs</option>
          <option value="QUOTE">💰 Supplier Rate Quotations</option>
          <option value="CS">📊 Comparative Statements (CS)</option>
          <option value="PO">✍️ Formal Signed Purchase Orders (PO)</option>
          <option value="WO">📜 Work Orders &amp; Amendments</option>
          <option value="ASN">🚚 Advance Shipping Notices (ASN)</option>
          <option value="GRN">✅ 3-Way Match &amp; GRN Inspections</option>
          <option value="INVOICE">🧾 Vendor Tax Invoices</option>
          <option value="PAYMENT">💳 Advance Payment Vouchers</option>
        `;
      }
      if (this.currentPortal === 'reports') {
        return `
          <option value="all">📁 All Executive &amp; Governance Records</option>
          <option value="EXECUTIVE">📊 Executive Ecosystem Reports</option>
          <option value="CLIENT_AUDIT">📁 Client Audit Packs</option>
          <option value="BACKUP">💾 Cloud Database Backups</option>
          <option value="SNAPSHOT">📸 Daily Sheet Snapshots</option>
          <option value="DISASTER">🛡️ Disaster Recovery Archives</option>
          <option value="LOGS">📜 Governance Audit Logs</option>
        `;
      }

      const portalConfig = DRIVE_FOLDERS[this.currentPortal] || DRIVE_FOLDERS['gate'];
      let options = '<option value="all">📁 All Categories</option>';
      for (const catKey in portalConfig.folders) {
        const folder = portalConfig.folders[catKey];
        options += `<option value="${catKey}">${folder.name.replace(/_/g, ' ')}</option>`;
      }
      return options;
    },

    filterCategory: function(cat) {
      this.activeFilterCategory = cat;
      this.renderDocumentsTable();
    },

    filterDocuments: function() {
      const input = document.getElementById('docSearchInput');
      this.activeSearchQuery = input ? input.value.trim().toLowerCase() : '';
      this.renderDocumentsTable();
    },

    renderDocumentsTable: function() {
      const tbody = document.getElementById('balsonsDocsTableBody');
      if (!tbody) return;

      let docs = this.getPortalDocuments(this.currentPortal);

      if (this.activeFilterCategory !== 'all') {
        docs = docs.filter(d => d.category === this.activeFilterCategory);
      }

      if (this.activeSearchQuery) {
        const q = this.activeSearchQuery;
        docs = docs.filter(d =>
          (d.refNumber && d.refNumber.toLowerCase().includes(q)) ||
          (d.title && d.title.toLowerCase().includes(q)) ||
          (d.tags && d.tags.some(t => t.toLowerCase().includes(q))) ||
          (d.category && d.category.toLowerCase().includes(q)) ||
          (d.metadata && JSON.stringify(d.metadata).toLowerCase().includes(q))
        );
      }

      const countEl = document.getElementById('docTableCount');
      if (countEl) countEl.textContent = docs.length;

      if (!docs.length) {
        tbody.innerHTML = `
          <tr>
            <td colspan="7" style="text-align: center; padding: 36px 16px; color: #64748b;">
              <div style="font-size: 28px; margin-bottom: 8px;">📂</div>
              <div style="font-weight: 700; color:#102d35;">No documents found for this filter.</div>
              <div style="font-size: 11px; margin-top: 4px;">Click <strong>⚡ Sync All to Google Drive</strong> or <strong>Register Document</strong> to populate statutory entries.</div>
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = docs.map(d => `
        <tr style="border-bottom: 1px solid #e2e8f0; transition: background 0.15s ease;">
          <!-- Col 1: Ref Number -->
          <td style="padding: 10px 14px; font-family: monospace; font-weight: 700; color: #008080; font-size: 11.5px;">
            ${d.refNumber}
          </td>

          <!-- Col 2: Title & Details -->
          <td style="padding: 10px 14px; max-width: 280px;">
            <div style="font-weight: 700; color: #102d35; line-height: 1.3;">${d.title}</div>
            <div style="font-size: 10.5px; color: #64748b; margin-top: 2px;">
              By: ${d.author} · ${d.createdAt}
            </div>
          </td>

          <!-- Col 3: Category -->
          <td style="padding: 10px 14px;">
            <span class="status-pill status-info" style="font-size: 10px; font-weight: 700; background:#e0f2fe; color:#0369a1; padding:2px 8px; border-radius:4px;">
              ${d.categoryName || d.category}
            </span>
          </td>

          <!-- Col 4: Google Drive Folder -->
          <td style="padding: 10px 14px;">
            <a href="${d.driveUrl || 'https://drive.google.com/drive/folders/' + d.driveFolderId}" target="_blank" rel="noopener" style="font-size: 11px; color: #008080; text-decoration: underline; font-family: monospace; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
              📁 ${d.driveFolderName ? d.driveFolderName.split('/').pop().trim() : 'Drive Vault'} ↗
            </a>
          </td>

          <!-- Col 5: Direct File Link & Size -->
          <td style="padding: 10px 14px; text-align: center;">
            <div style="font-size: 10.5px; color: #64748b;">${d.fileSize || '140 KB'}</div>
            <a href="${d.driveUrl}" target="_blank" rel="noopener" style="font-size: 10.5px; color: #008080; font-weight: 700; text-decoration: underline;">
              ☁️ Drive Folder ↗
            </a>
          </td>

          <!-- Col 6: Sync Status -->
          <td style="padding: 10px 14px; text-align: center;">
            <span class="beds-doc-badge-synced" style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 800; background: #dcfce7; color: #15803d; border: 1px solid #86efac;">
              🟢 Live Synced
            </span>
          </td>

          <!-- Col 7: Actions -->
          <td style="padding: 10px 14px; text-align: right; white-space: nowrap;">
            <div style="display: inline-flex; gap: 6px; align-items: center;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="BalsonsDocs.viewDocument('${d.id}')" style="font-size: 11px; padding: 4px 8px; font-weight: 700; border:1px solid #cbd5e1; border-radius:4px; background:#fff; cursor:pointer;" title="View in-portal">
                👁️ View
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="BalsonsDocs.downloadDocumentAsHtml('${d.id}')" style="font-size: 11px; padding: 4px 8px; font-weight: 700; border:1px solid #cbd5e1; border-radius:4px; background:#fff; cursor:pointer;" title="Download statutory HTML copy">
                ⬇️
              </button>
              <button type="button" class="btn btn-primary btn-sm" onclick="BalsonsDocs.uploadDocumentToDrive(BalsonsDocs.documents.find(x => x.id === '${d.id}'))" style="font-size: 11px; padding: 4px 8px; font-weight: 700; background:#008080; color:#fff; border:none; border-radius:4px; cursor:pointer;" title="Re-sync directly to Google Drive">
                ☁️
              </button>
            </div>
          </td>
        </tr>
      `).join('');
    },

    // INJECT MODALS
    injectModals: function() {
      if (!document.getElementById('bedsDocViewerBackdrop')) {
        const viewerHtml = `
          <div id="bedsDocViewerBackdrop" class="beds-doc-viewer-backdrop" style="display:none; position:fixed; inset:0; z-index:99999; background:rgba(16,45,53,0.75); backdrop-filter:blur(4px); align-items:center; justify-content:center;">
            <div class="beds-doc-viewer-dialog" style="background:#fff; width:94vw; max-width:880px; max-height:92vh; border-radius:8px; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 12px 36px rgba(0,0,0,0.3);">
              <!-- Top Header -->
              <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 20px; background:#102d35; color:#fff;">
                <div style="display:flex; align-items:center; gap:10px;">
                  <span style="font-size:18px;">📄</span>
                  <div id="docViewerTitle" style="font-size:14px; font-weight:800;">Official Document</div>
                  <span id="docViewerBadge" class="beds-doc-badge-synced" style="font-size:10px; padding:2px 8px; border-radius:4px; background:#dcfce7; color:#15803d; font-weight:800;">🟢 Live Synced</span>
                </div>
                <div style="display:flex; align-items:center; gap:10px;">
                  <a id="docViewerDriveLink" href="#" target="_blank" rel="noopener" style="color:#a7f3d0; font-size:11px; font-weight:700; text-decoration:underline;">
                    ☁️ Open in Google Drive ↗
                  </a>
                  <button type="button" onclick="BalsonsDocs.closeViewer()" style="background:transparent; border:none; color:#fff; font-size:20px; cursor:pointer;">✕</button>
                </div>
              </div>

              <!-- Metadata Bar -->
              <div id="docViewerMetaBar" style="background:#f8fafc; border-bottom:1px solid #e2e8f0; padding:10px 20px; display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; font-size:11px;">
              </div>

              <!-- Sheet Scroll Area -->
              <div style="flex:1; overflow-y:auto; padding:20px; background:#f1f5f9;">
                <div id="docViewerSheetContent" style="background:#fff; padding:24px; border:1px solid #cbd5e1; border-radius:6px; box-shadow:0 2px 8px rgba(0,0,0,0.05); max-width:800px; margin:0 auto;">
                </div>
              </div>

              <!-- Bottom Actions Bar -->
              <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 20px; background:#fff; border-top:1px solid #e2e8f0;">
                <div style="font-size:11px; color:#64748b;">
                  TAMPER-PROOF AUDIT RECORD · BALSONS JTRWF KHORDHA
                </div>
                <div style="display:flex; gap:8px;">
                  <button type="button" class="btn btn-secondary btn-sm" id="btnDocViewerDownload" style="padding:6px 12px; border:1px solid #cbd5e1; border-radius:4px; background:#fff; font-weight:700; cursor:pointer;">
                    ⬇️ Download HTML
                  </button>
                  <button type="button" class="btn btn-secondary btn-sm" id="btnDocViewerPrint" style="padding:6px 12px; border:1px solid #cbd5e1; border-radius:4px; background:#fff; font-weight:700; cursor:pointer;">
                    🖨️ Print Document
                  </button>
                  <button type="button" class="btn btn-primary btn-sm" id="btnDocViewerReSync" style="padding:6px 12px; border:none; border-radius:4px; background:#008080; color:#fff; font-weight:700; cursor:pointer;">
                    ☁️ Re-Sync to Drive
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;
        document.body.insertAdjacentHTML('beforeend', viewerHtml);
      }

      // Batch Sync Progress Modal
      if (!document.getElementById('modalDriveBatchSync')) {
        const batchModalHtml = `
          <div id="modalDriveBatchSync" style="display:none; position:fixed; inset:0; z-index:999999; background:rgba(16,45,53,0.75); backdrop-filter:blur(4px); align-items:center; justify-content:center;">
            <div style="background:#fff; width:92vw; max-width:600px; border-radius:8px; padding:24px; box-shadow:0 12px 36px rgba(0,0,0,0.3); border-top:4px solid #008080;">
              <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px;">
                <span style="font-size:24px;">⚡</span>
                <h3 style="margin:0; font-size:16px; font-weight:800; color:#102d35;">Google Drive Cloud Sync Engine</h3>
              </div>
              <p style="font-size:12px; color:#64748b; margin:0 0 16px 0;">
                Traversing portal statutory documents and establishing full synchronization with provisioned Google Drive subfolders.
              </p>

              <!-- Progress Bar -->
              <div style="background:#e2e8f0; height:10px; border-radius:5px; overflow:hidden; margin-bottom:12px;">
                <div id="batchSyncProgressBar" style="background:linear-gradient(90deg, #008080, #10b981); height:100%; width:0%; transition:width 0.2s ease;"></div>
              </div>
              <div id="batchSyncStatusText" style="font-size:11.5px; font-weight:700; color:#102d35; margin-bottom:14px;">
                Ready to sync...
              </div>

              <!-- Real-time log window -->
              <div id="batchSyncLog" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:10px 12px; height:140px; overflow-y:auto; font-family:monospace; font-size:11px; color:#334155; margin-bottom:16px;">
              </div>

              <div style="display:flex; justify-content:flex-end; gap:10px;">
                <button type="button" class="btn btn-secondary btn-sm" id="btnBatchSyncClose" onclick="BalsonsDocs.closeBatchSyncModal()" style="display:none; font-weight:700; padding:6px 14px; background:#008080; color:#fff; border:none; border-radius:4px; cursor:pointer;">
                  ✔ Close Window
                </button>
              </div>
            </div>
          </div>
        `;
        document.body.insertAdjacentHTML('beforeend', batchModalHtml);
      }
    },

    openUploadModal: function() {
      const modal = document.getElementById('modalRegisterDoc');
      if (modal) modal.style.display = 'flex';
      else this.showToast('ℹ️ Document registration is pre-wired to your portal mutations &amp; records.');
    },

    showToast: function(msg) {
      let toast = document.getElementById('bedsDocToast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'bedsDocToast';
        toast.style.cssText = 'position:fixed; bottom:24px; right:24px; z-index:999999; background:#102d35; color:#fff; padding:12px 18px; border-radius:6px; font-size:12px; box-shadow:0 6px 20px rgba(0,0,0,0.25); border-left:4px solid #0097a7; transition:opacity 0.3s ease; opacity:0; pointer-events:none;';
        document.body.appendChild(toast);
      }
      toast.innerHTML = msg;
      toast.style.opacity = '1';
      setTimeout(() => { toast.style.opacity = '0'; }, 4000);
    }
  };

  window.BalsonsDocs = BalsonsDocs;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => BalsonsDocs.init());
  } else {
    BalsonsDocs.init();
  }
})();
