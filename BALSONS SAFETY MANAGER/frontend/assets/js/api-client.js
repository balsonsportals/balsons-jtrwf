/**
 * BALSONS SAFETY PORTAL - API CLIENT & LOCAL FALLBACK BRIDGE
 * Baseline: SAM-2026 & BEDS V1.0
 * CORS-Safe Transport: POST text/plain
 */

const BalsonsSafetyApi = {
  // Action name normalizer & aliases bridge
  ACTION_ALIASES: {
    'permits.list': 'ptw.list',
    'permits.create': 'ptw.create',
    'permits.verify': 'ptw.verify',
    'permits.approve': 'ptw.approve',
    'permits.close': 'ptw.close',
    'tbts.list': 'tbt.list',
    'tbts.create': 'tbt.create',
    'inspections.list': 'inspection.list',
    'inspections.create': 'inspection.create',
    'liftingPlans.list': 'lifting.list',
    'liftingPlans.create': 'lifting.create',
    'hazards.list': 'hazard.list',
    'hazards.create': 'hazard.create',
    'incidents.list': 'incident.list',
    'incidents.create': 'incident.create',
    'capas.list': 'capa.list',
    'capas.update': 'capa.update',
    'inductions.list': 'induction.list',
    'inductions.create': 'induction.create'
  },

  _syncToLocalStore: function(action, data, payload) {
    if (!data) return;
    if ((action === 'ptw.list' || action === 'permits.list') && Array.isArray(data.permits)) {
      this._localStore.permits = data.permits;
    } else if ((action === 'ptw.create' || action === 'permits.create') && data.permit) {
      if (!this._localStore.permits.some(p => p.PermitID === data.permit.PermitID)) {
        this._localStore.permits.unshift(data.permit);
      }
    } else if ((action === 'ptw.verify' || action === 'permits.verify' || action === 'ptw.approve' || action === 'permits.approve' || action === 'ptw.close' || action === 'permits.close') && data.permit) {
      const idx = this._localStore.permits.findIndex(p => p.PermitID === data.permit.PermitID);
      if (idx !== -1) this._localStore.permits[idx] = data.permit;
    } else if ((action === 'tbt.list' || action === 'tbts.list') && Array.isArray(data.tbts)) {
      this._localStore.tbts = data.tbts;
    } else if ((action === 'inspection.list' || action === 'inspections.list') && Array.isArray(data.inspections)) {
      this._localStore.inspections = data.inspections;
    } else if ((action === 'lifting.list' || action === 'liftingPlans.list') && Array.isArray(data.liftingPlans)) {
      this._localStore.liftingPlans = data.liftingPlans;
    } else if ((action === 'hazard.list' || action === 'hazards.list') && Array.isArray(data.hazards)) {
      this._localStore.hazards = data.hazards;
    } else if ((action === 'incident.list' || action === 'incidents.list') && Array.isArray(data.incidents)) {
      this._localStore.incidents = data.incidents;
    } else if ((action === 'capa.list' || action === 'capas.list') && Array.isArray(data.capas)) {
      this._localStore.capas = data.capas;
    }
  },
  // Local fallback state store
  _localStore: {
        permits: [ /* audit REV01: no sample records */ ],
    tbts: [ /* audit REV01: no sample records */ ],
    inspections: [ /* audit REV01: no sample records */ ],
    liftingPlans: [ /* audit REV01: no sample records */ ],
    hazards: [ /* audit REV01: no sample records */ ],
    incidents: [ /* audit REV01: no sample records */ ],
    capas: [ /* audit REV01: no sample records */ ],
    inductions: [ /* audit REV01: no sample records */ ]
  },

  // In-flight request registry for duplicate protection (V5.0 Hardened)
  _inFlight: new Map(),

  /**
   * Universal Dispatch Call (V5.0 Hardened: AbortController 10s timeout & deduplication)
   */
  call: async function(action, payload = {}, timeoutMs = 10000) {
    const resolvedAction = (this.ACTION_ALIASES && this.ACTION_ALIASES[action]) ? this.ACTION_ALIASES[action] : action;
    const actor = (typeof BalsonsSafetyAuth !== 'undefined' && BalsonsSafetyAuth.getUser) ? BalsonsSafetyAuth.getUser() : null;
    const dedupeKey = `${action}:${JSON.stringify(payload)}`;

    if (this._inFlight.has(dedupeKey)) {
      console.warn(`[BalsonsSafetyApi] In-flight request for '${action}' already in progress. Reusing promise.`);
      return this._inFlight.get(dedupeKey);
    }

    const requestPromise = (async () => {
      // If online GAS URL is configured, try network call with timeout
      if (BALSONS_SAFETY_CONFIG.APPS_SCRIPT_URL) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const response = await fetch(BALSONS_SAFETY_CONFIG.APPS_SCRIPT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: resolvedAction, payload: payload }),
            signal: controller.signal,
            redirect: 'follow'
          });
          clearTimeout(timeoutId);
          if (response.ok) {
            const res = await response.json();
            if (res.success) { this._syncToLocalStore(resolvedAction, res.data, payload); return res; }
            return res; // HSE-02 (audit REV01): a server refusal is shown as a refusal, never replaced by a local "success"
          }
          return { success: false, status: response.status, error: { code: 'HTTP_' + response.status, message: 'Safety server error (' + response.status + '). Nothing was saved.' } };
        } catch (e) {
          clearTimeout(timeoutId);
          if (!window.BALSONS_OFFLINE_MOCK) {
            return { success: false, error: { code: 'NETWORK', message: 'No connection to the Safety server. Nothing was saved — safety records are never approved offline.' } };
          }
          console.warn(`[BalsonsSafetyApi] OFFLINE MOCK dispatch (${action}):`, e.message);
        }
      }

      // Local mock dispatch ONLY in an explicit offline development build.
      if (!window.BALSONS_OFFLINE_MOCK) {
        return { success: false, error: { code: 'NOT_CONFIGURED', message: 'Safety server not configured. Nothing was saved.' } };
      }
      return this._localDispatch(resolvedAction, payload, actor);
    })();

    this._inFlight.set(dedupeKey, requestPromise);
    try {
      return await requestPromise;
    } finally {
      this._inFlight.delete(dedupeKey);
    }
  },

  _localDispatch: function(action, payload, actor) {
    payload = payload || {};
    switch (action) {
      case 'induction.list':
        let indList = this._localStore.inductions || [];
        if (payload.status && payload.status !== 'ALL') {
          indList = indList.filter(i => i.Status === payload.status);
        }
        return { success: true, data: { inductions: indList } };

      case 'induction.create':
        const newInd = {
          InductionID: 'IND-JTRWF-2026-' + Math.floor(1000 + Math.random() * 9000),
          EmployeeID: payload.EmployeeID || '',
          FullName: payload.FullName || 'Worker',
          Trade: payload.Trade || 'General Worker',
          Contractor: payload.Contractor || 'BALSONS HEAVY LIFT & SHIFT',
          InductionDate: payload.InductionDate || new Date().toISOString().split('T')[0],
          ValidUntil: payload.ValidUntil || new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
          SafetyPassNo: payload.SafetyPassNo || ('SP-2026-' + Math.floor(100 + Math.random() * 900)),
          MedicalFitness: payload.MedicalFitness || 'FIT (Form 31 Certified)',
          BloodGroup: payload.BloodGroup || 'O+',
          EmergencyContact: payload.EmergencyContact || '',
          ConductedBy: actor ? actor.fullName : 'Manoj Kumar (Safety Officer)',
          Status: 'INDUCTED',
          ClearanceStatus: 'CLEARED_FOR_WORK',
          AuthorizedAreas: ['AREA-01', 'AREA-02', 'AREA-03', 'AREA-04'],
          ActivePermitID: 'PTW-GEN-0042'
        };
        if (!this._localStore.inductions) this._localStore.inductions = [];
        this._localStore.inductions.unshift(newInd);
        return { success: true, data: { induction: newInd, message: 'Safety induction completed and pass issued.' } };

      case 'gate.checkClearance':
        const empId = (payload.employeeId || '').trim();
        const indRecord = (this._localStore.inductions || []).find(i => i.EmployeeID.toLowerCase() === empId.toLowerCase());
        const activePermits = (this._localStore.permits || []).filter(p => p.Status === 'ISSUED');
        
        let verdict = {
          employeeId: empId,
          hrStatus: 'ACTIVE',
          name: indRecord ? indRecord.FullName : '',
          trade: indRecord ? indRecord.Trade : '',
          contractor: indRecord ? indRecord.Contractor : 'BALSONS HEAVY LIFT & SHIFT',
          isInducted: indRecord ? (indRecord.Status === 'INDUCTED') : false,
          safetyPassNo: indRecord ? indRecord.SafetyPassNo : 'NONE',
          validUntil: indRecord ? indRecord.ValidUntil : 'PENDING',
          medicalFitness: indRecord ? indRecord.MedicalFitness : 'PENDING',
          activePermit: activePermits.length > 0 ? activePermits[0] : null,
          authorizedToEnter: false,
          gateDecision: 'BLOCKED'
        };

        if (verdict.isInducted && verdict.medicalFitness.includes('FIT')) {
          verdict.authorizedToEnter = true;
          verdict.gateDecision = 'ACCESS_GRANTED';
        } else {
          verdict.authorizedToEnter = false;
          verdict.gateDecision = 'ACCESS_DENIED_NO_INDUCTION';
        }
        return { success: true, data: verdict };

      case 'system.ping':
        return { success: true, data: { status: 'ONLINE', mode: 'LOCAL_FALLBACK' } };

      case 'dashboard.stats':
        const active = this._localStore.permits.filter(p => p.Status === 'ISSUED').length;
        const pending = this._localStore.permits.filter(p => p.Status === 'SUBMITTED' || p.Status === 'VERIFIED_BY_SAFETY').length;
        const closed = this._localStore.permits.filter(p => p.Status === 'CLOSED').length;
        const openCapa = this._localStore.capas.filter(c => c.ClosureStatus !== 'CLOSED').length;
        return {
          success: true,
          data: {
            activePermits: active,
            pendingPermits: pending,
            closedPermits: closed,
            totalPermitsToday: this._localStore.permits.length,
            tbtsConductedToday: this._localStore.tbts.length,
            inspectionsCompleted: this._localStore.inspections.length,
            openIncidents: this._localStore.incidents.filter(i => i.Status !== 'CLOSED').length,
            openCapas: openCapa,
            safeManHours: 148520,
            lostTimeInjury: 0,
            daysWithoutLTI: 142,
            complianceScore: 98.4,
            criticalAlerts: [
              { id: 'ALT-01', text: 'Heavy Tandem Lift active in AREA-01 (Axle Forging Line) - 10M exclusion zone strictly enforced.', severity: 'WARNING' },
              { id: 'ALT-02', text: 'Hot Work welding in AREA-04 requires 30-min continuous fire watch post-completion.', severity: 'INFO' }
            ]
          }
        };

      case 'ptw.list':
        let list = this._localStore.permits;
        if (payload.filter && payload.filter !== 'ALL') {
          list = list.filter(p => p.Status === payload.filter || p.Category === payload.filter);
        }
        return { success: true, data: { permits: list } };

      case 'ptw.create':
        const tmpl = BALSONS_SAFETY_CONFIG.PTW_TEMPLATES.find(t => t.code === (payload.templateCode || payload.TemplateCode)) || BALSONS_SAFETY_CONFIG.PTW_TEMPLATES[0];
        const newPermit = {
          PermitID: payload.PermitID || payload.permitId || ('PTW-JTRWF-2026-' + Math.floor(1000 + Math.random() * 9000)),
          TemplateCode: tmpl.code,
          Category: tmpl.category,
          AreaCode: payload.areaCode || payload.AreaCode || 'AREA-01',
          WorkDescription: payload.workDescription || payload.WorkDescription || tmpl.name,
          Contractor: payload.contractor || payload.Contractor || 'BALSONS HEAVY LIFT & SHIFT',
          SupervisorID: payload.SupervisorID || (actor ? actor.fullName : ''),
          PlannedStart: payload.plannedStart || payload.PlannedStart || new Date().toISOString(),
          PlannedEnd: payload.plannedEnd || payload.PlannedEnd || new Date(Date.now() + tmpl.validity * 3600000).toISOString(),
          RiskLevel: payload.riskLevel || payload.RiskLevel || 'HIGH',
          Status: payload.Status || 'ISSUED',
          IssuedTimestamp: new Date().toISOString(),
          ClosedTimestamp: '',
          PrerequisitesChecked: JSON.stringify(payload.prerequisites || tmpl.prerequisites)
        };
        this._localStore.permits.unshift(newPermit);
        return { success: true, data: { permit: newPermit, message: 'Permit submitted successfully for verification.' } };

      case 'ptw.verify':
        const pVerify = this._localStore.permits.find(p => p.PermitID === payload.permitId);
        if (pVerify) pVerify.Status = 'VERIFIED_BY_SAFETY';
        return { success: true, data: { permitId: payload.permitId, status: 'VERIFIED_BY_SAFETY', message: 'Verified by Safety Officer.' } };

      case 'ptw.approve':
        const pApprove = this._localStore.permits.find(p => p.PermitID === payload.permitId);
        if (pApprove) {
          pApprove.Status = 'ISSUED';
          pApprove.IssuedTimestamp = new Date().toISOString();
        }
        return { success: true, data: { permitId: payload.permitId, status: 'ISSUED', message: 'Permit officially issued!' } };

      case 'ptw.reject':
        const pReject = this._localStore.permits.find(p => p.PermitID === payload.permitId);
        if (pReject) pReject.Status = 'REJECTED';
        return { success: true, data: { permitId: payload.permitId, status: 'REJECTED', message: 'Permit has been rejected.' } };

      case 'ptw.close':
        const pClose = this._localStore.permits.find(p => p.PermitID === payload.permitId);
        if (pClose) {
          pClose.Status = 'CLOSED';
          pClose.ClosedTimestamp = new Date().toISOString();
        }
        return { success: true, data: { permitId: payload.permitId, status: 'CLOSED', message: 'Permit safely closed and worksite handed back.' } };

      case 'tbt.list':
        return { success: true, data: { tbts: this._localStore.tbts } };

      case 'tbt.create':
        const newTbt = {
          TbtID: 'TBT-JTRWF-2026-' + Math.floor(100 + Math.random() * 900),
          Date: payload.date || new Date().toISOString().split('T')[0],
          Time: payload.time || '08:00',
          AreaCode: payload.areaCode || 'AREA-01',
          Topic: payload.topic || 'Workplace Safety & Rigging Controls',
          SupervisorID: actor ? actor.fullName : '',
          AttendeesCount: payload.attendeesCount || 10,
          PhotoUrl: 'assets/images/tbt_sample.jpg',
          KeyPointsDiscussed: payload.keyPoints || 'Pinch points, 100% tie-off, housekeeping.',
          Status: 'CONDUCTED'
        };
        this._localStore.tbts.unshift(newTbt);
        return { success: true, data: { tbt: newTbt, message: 'Toolbox Talk recorded.' } };

      case 'inspection.list':
        return { success: true, data: { inspections: this._localStore.inspections } };

      case 'inspection.create':
        const nonComp = parseInt(payload.nonCompliantCount) || 0;
        const newInsp = {
          InspID: 'INSP-JTRWF-2026-' + Math.floor(100 + Math.random() * 900),
          Date: payload.date || new Date().toISOString().split('T')[0],
          AreaCode: payload.areaCode || 'AREA-01',
          Category: payload.category || 'General Safety Inspection',
          InspectorName: actor ? actor.fullName : 'Bikram Patra',
          TotalItems: payload.totalItems || 10,
          CompliantCount: payload.compliantCount || 10,
          NonCompliantCount: nonComp,
          Status: nonComp > 0 ? 'ACTION_REQUIRED' : 'SATISFACTORY'
        };
        this._localStore.inspections.unshift(newInsp);
        if (nonComp > 0 && payload.observation) {
          const newCapa = {
            CapaID: 'CAPA-2026-' + Math.floor(100 + Math.random() * 900),
            SourceType: 'INSPECTION',
            SourceRefID: newInsp.InspID,
            FindingDescription: payload.observation,
            RiskLevel: payload.riskLevel || 'MEDIUM',
            CorrectiveAction: payload.correctiveAction || 'Immediate rectification on site',
            PreventiveAction: payload.preventiveAction || 'Supervisory checklist review',
            AssignedOwner: payload.assignedOwner || 'Area Supervisor',
            TargetDate: new Date(Date.now() + 48 * 3600000).toISOString().split('T')[0],
            ClosureStatus: 'OPEN',
            VerifiedBy: '',
            ClosedDate: ''
          };
          this._localStore.capas.unshift(newCapa);
        }
        return { success: true, data: { inspection: newInsp, message: 'Inspection logged.' } };

      case 'lifting.list':
        return { success: true, data: { liftingPlans: this._localStore.liftingPlans } };

      case 'lifting.create':
        const load = parseFloat(payload.loadWeightTons) || 10;
        const cap = parseFloat(payload.calculatedCapacityTons) || 50;
        const util = (load / cap) * 100;
        const newLift = {
          LiftID: 'LFT-JTRWF-2026-' + Math.floor(100 + Math.random() * 900),
          PermitID: payload.permitId || 'PTW-JTRWF-2026-1001',
          LiftCategory: util > 80 ? 'CRITICAL / TANDEM LIFT' : 'STANDARD HEAVY LIFT',
          CraneID: payload.craneId || 'CRN-DEMAG-250T',
          LoadWeightTons: load,
          CalculatedCapacityTons: cap,
          RiggingPlanRef: payload.riggingPlanRef || 'RP-SCHULER-V1',
          RiggerLeader: payload.riggerLeader || '',
          ApprovedBy: actor ? actor.fullName : 'Gajendra Rao',
          Status: 'APPROVED'
        };
        this._localStore.liftingPlans.unshift(newLift);
        return { success: true, data: { liftingPlan: newLift, message: 'Lifting plan verified.' } };

      case 'hazard.list':
        return { success: true, data: { hazards: this._localStore.hazards } };

      case 'hazard.create':
        const newHaz = {
          HazardID: 'HAZ-JTRWF-2026-' + Math.floor(100 + Math.random() * 900),
          ReportedDate: payload.reportedDate || new Date().toISOString().split('T')[0],
          AreaCode: payload.areaCode || 'AREA-01',
          HazardType: payload.hazardType || 'Unsafe Act (UA)',
          Severity: payload.severity || 'MEDIUM',
          Description: payload.description || 'Observed hazard',
          ReportedBy: actor ? actor.fullName : 'Site Personnel',
          ImmediateAction: payload.immediateAction || 'Contained immediately',
          Status: 'CONTAINED'
        };
        this._localStore.hazards.unshift(newHaz);
        return { success: true, data: { hazard: newHaz, message: 'Hazard reported.' } };

      case 'incident.list':
        return { success: true, data: { incidents: this._localStore.incidents } };

      case 'incident.create':
        const newInc = {
          IncidentID: 'INC-JTRWF-2026-' + Math.floor(100 + Math.random() * 900),
          DateTime: payload.dateTime || new Date().toISOString(),
          AreaCode: payload.areaCode || 'AREA-01',
          IncidentType: payload.incidentType || 'NEAR MISS',
          Severity: payload.severity || 'LOW',
          Title: payload.title || 'Near Miss Event Reported',
          Description: payload.description || '',
          InjuredPerson: payload.injuredPerson || 'NONE',
          DamagedEquipment: payload.damagedEquipment || 'NONE',
          InvestigatorID: actor ? actor.fullName : 'Bikram Patra',
          Status: 'UNDER_INVESTIGATION'
        };
        this._localStore.incidents.unshift(newInc);
        return { success: true, data: { incident: newInc, message: 'Incident reported.' } };

      case 'capa.list':
        return { success: true, data: { capas: this._localStore.capas } };

      case 'capa.update':
        const capa = this._localStore.capas.find(c => c.CapaID === payload.capaId);
        if (capa) {
          capa.ClosureStatus = payload.status || 'CLOSED';
          capa.VerifiedBy = actor ? actor.fullName : 'Safety Manager';
          capa.ClosedDate = new Date().toISOString().split('T')[0];
        }
        return { success: true, data: { capaId: payload.capaId, message: 'CAPA updated.' } };

      case 'reports.generateDSR':
        const dateStr = payload.date || new Date().toISOString().split('T')[0];
        return {
          success: true,
          data: {
            dsr: {
              reportDate: dateStr,
              project: BALSONS_SAFETY_CONFIG.PROJECT_NAME,
              location: BALSONS_SAFETY_CONFIG.LOCATION,
              contractor: BALSONS_SAFETY_CONFIG.CONTRACTOR_NAME,
              executiveSummary: 'Zero reportable injuries or LTIs across all active bays. Heavy lifting of press components executed in full adherence with approved rigging plans.',
              kpis: {
                safeManHours: 148520,
                daysWithoutLTI: 142,
                activePermits: this._localStore.permits.filter(p => p.Status === 'ISSUED').length,
                tbtsConductedToday: this._localStore.tbts.length,
                openIncidents: 0,
                complianceScore: 98.4
              },
              manpowerOnSite: 68,
              certifiedRiggersActive: 8,
              equipmentInspectedToday: 6,
              permits: this._localStore.permits,
              tbts: this._localStore.tbts,
              capas: this._localStore.capas
            }
          }
        };

      default:
        return { success: true, data: {} };
    }
  }
};
