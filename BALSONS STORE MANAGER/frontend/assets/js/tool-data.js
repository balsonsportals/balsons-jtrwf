/**
 * BALSONS STORE MANAGER - EMPTY START-UP DATA (audit REV01)
 * The earlier built-in 264-item list (with sample loans, certificate numbers and inspection dates) was removed.
 * Inventory, loans and red tags come only from the Store server. The old list is kept, unverified, in
 * tools/legacy-unused/store-tool-data-UNVERIFIED.js.txt for the Store Manager to check before any import.
 * Company: BALSONS HEAVY LIFT & SHIFT
 * Project: PRJ-JTRWF-SCHULER • Khordha, Odisha
 * Standard: SAM-2026 & BEDS V1.0
 */

const BALSONS_STORE_DATA = {
  tools: [],
  transactions: [],
  receipts: [],
  quarantine: [],
  procurement: [],
  vendors: []
};

window.BALSONS_STORE_DATA = BALSONS_STORE_DATA;
