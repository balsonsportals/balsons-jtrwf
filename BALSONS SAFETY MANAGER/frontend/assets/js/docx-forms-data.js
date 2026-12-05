/**
 * BALSONS CONTROLLED 3-PERMIT MASTER SPECIFICATION (REV V2.0)
 * Exact Standard Derived From: BALSONS_JTRWF_THREE_TYPE_PERMIT_TO_WORK_SET_V2.0.pdf
 * PERMIT COLOUR KEY:
 *  1. GENERAL WORK (Green #059669) - Type 1 of 3
 *  2. HOT WORK (Red #DC2626) - Type 2 of 3
 *  3. SPECIAL / HIGH-RISK (Amber #D97706) - Type 3 of 3
 * STRICT COLOR RULE:
 *  Color is permitted ONLY in the header/footer color-code badges.
 *  All permit tables, checklist boxes, and section titles use clean monochrome/corporate slate.
 */

const BALSONS_EXACT_PTW_FORMS = [
  {
    code: 'PTW-GEN',
    typeNum: 1,
    title: 'GENERAL WORK PERMIT TO WORK',
    docNo: 'BAL-JTRWF-SAF-PTW-001-V2.0',
    colorKey: '#059669',
    colorBg: '#ECFDF5',
    category: 'GENERAL',
    categoryCheckbox: { gen: true, hot: false, spec: false },
    categoryNote: 'Use only where no high-risk activity is involved.',
    sections: {
      secC_block1_title: 'BASIC WORK CONTROLS',
      secC_block1: [
        'Approved JSA / method and sequence briefed to crew',
        'Work area inspected; access, barricades and signage controlled',
        'Tools / equipment inspected; guards and safe condition verified',
        'PPE, lighting, housekeeping and work environment suitable',
        'Nearby work / SIMOPS and pedestrian or vehicle routes controlled',
        'Emergency alarm, first aid, evacuation and muster point briefed'
      ],
      secC_block2_title: 'GENERAL TASK LIMIT',
      secC_block2: [
        'No hot work, confined-space entry, height work, live electrical work or critical lifting under this permit',
        'Stop and obtain the correct permit if scope or hazards change'
      ],
      secC_block3_title: 'ENERGY & EQUIPMENT',
      secC_block3: [
        'Equipment made safe; energy sources identified',
        'Required isolation / lockout completed and verified before access',
        'Stored energy, pressure, gravity or moving parts controlled',
        'Work area handed back safely after task completion'
      ],
      secC_block4_title: 'ENVIRONMENT & SITE INTERFACE',
      secC_block4: [
        'Spill / dust / noise controls and waste arrangements in place',
        'Weather and visibility suitable for the work',
        'Materials stored securely; escape routes kept clear',
        'All personnel know stop-work authority and reporting route'
      ]
    }
  },
  {
    code: 'PTW-HOT',
    typeNum: 2,
    title: 'HOT WORK PERMIT TO WORK',
    docNo: 'BAL-JTRWF-SAF-PTW-002-V2.0',
    colorKey: '#DC2626',
    colorBg: '#FEF2F2',
    category: 'HOT WORK',
    categoryCheckbox: { gen: false, hot: true, spec: false },
    categoryNote: 'If combined with height, confined space, lifting or other high hazard, use Special / High-Risk form.',
    sections: {
      secC_block1_title: 'FIRE PREVENTION',
      secC_block1: [
        'Combustibles removed or protected; openings / drains covered',
        'Welding screens, spark containment and barricades provided',
        'Suitable fire extinguishers present and accessible',
        'Trained fire watch assigned during work and after completion',
        'Nearby areas checked for spark / heat transfer and ignition risk'
      ],
      secC_block2_title: 'HOT WORK EQUIPMENT',
      secC_block2: [
        'Welding set, leads, clamps and grinders inspected',
        'Gas cylinders upright and secured; regulators / hoses sound',
        'Flashback arrestors fitted where required; leak check completed'
      ],
      secC_block3_title: 'ATMOSPHERE & WORK AREA',
      secC_block3: [
        'Gas test completed where required; readings within approved site limits',
        'Adequate ventilation and safe fume control provided',
        'No flammable atmosphere or uncontrolled combustible process nearby',
        'SIMOPS coordinated; work area access controlled'
      ],
      secC_block4_title: 'HOT WORK CREW',
      secC_block4: [
        'Competent welder / operator and fire watch identified',
        'Welding shield, gloves, eye / face and body PPE available',
        'Emergency response, fire alarm and communication confirmed',
        'Post-work fire inspection / watch period per site rule defined'
      ]
    }
  },
  {
    code: 'PTW-SPEC',
    typeNum: 3,
    title: 'SPECIAL / HIGH-RISK PERMIT TO WORK',
    docNo: 'BAL-JTRWF-SAF-PTW-003-V2.0',
    colorKey: '#D97706',
    colorBg: '#FFFBEB',
    category: 'SPECIAL / HIGH-RISK',
    categoryCheckbox: { gen: false, hot: false, spec: true },
    categoryNote: 'Tick every applicable task below; mark non-applicable modules N/A.',
    sections: {
      secC_block1_title: 'WORK AT HEIGHT',
      secC_block1: [
        'Platform / scaffold / ladder and access inspected',
        'Harness, anchor and fall protection verified; rescue plan ready',
        'Drop zone and falling-object controls established'
      ],
      secC_block2_title: 'CONFINED SPACE',
      secC_block2: [
        'Entry / connected services isolated; entry authorised',
        'Atmosphere tested; ventilation and communication arranged',
        'Attendant, entry log and rescue / retrieval readiness confirmed'
      ],
      secC_block3_title: 'LIFTING / RIGGING',
      secC_block3: [
        'Lift plan, load weight / C.G. and lift path confirmed',
        'Certified equipment / rigging and WLL checked; competent crew assigned',
        'Exclusion zone and ground / support condition verified'
      ],
      secC_block4_title: 'ELECTRICAL / LOTO',
      secC_block4: [
        'Authorised persons and isolation points identified',
        'Lock / tag applied; test-before-touch / zero energy verified',
        'Temporary supply, earthing and access barriers checked'
      ],
      secC_block5_title: 'MECHANICAL / HYDRAULIC / PNEUMATIC',
      secC_block5: [
        'All energy sources isolated; pressure / stored energy released',
        'Raised / moving parts blocked; zero-energy state verified',
        'Isolation register completed; locks controlled'
      ],
      secC_block6_title: 'HOT WORK AS PART OF HIGH-RISK TASK',
      secC_block6: [
        'Combustibles protected; extinguisher and fire watch in place',
        'Gas test / ventilation completed where required',
        'Fire watch and post-work inspection arranged'
      ],
      secC_block7_title: 'COMMON HIGH-RISK CONTROLS',
      secC_block7: [
        'Task-specific JSA / method and competent persons confirmed',
        'Rescue / emergency plan, communication and exclusion zones ready',
        'Adjacent work / SIMOPS coordinated; stop-work triggers briefed'
      ]
    }
  }
];

// Authentic Sample Data for One-Click Fill in Permit Studio
const BALSONS_PTW_SAMPLE_DATA = { /* audit REV01: no sample permit data — forms start blank */ };

if (typeof window !== 'undefined') {
  window.BALSONS_EXACT_PTW_FORMS = BALSONS_EXACT_PTW_FORMS;
  window.BALSONS_PTW_SAMPLE_DATA = BALSONS_PTW_SAMPLE_DATA;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BALSONS_EXACT_PTW_FORMS, BALSONS_PTW_SAMPLE_DATA };
}
