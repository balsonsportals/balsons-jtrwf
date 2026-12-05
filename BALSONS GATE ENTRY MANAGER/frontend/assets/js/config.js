/**
 * BALSONS JTRWF Gate Entry & Site Access Portal
 * Client Configuration
 * Architecture: BALSONS-SAM-2026 (Locked)
 */
const APP_CONFIG = {
  PROJECT_NAME: "BALSONS JTRWF Gate Entry Portal",
  PROJECT_ID: "PRJ-JTRWF-SCHULER",
  VERSION: "1.2.0-auth",

  // Live Deployed Google Apps Script Web App URL (@12 - v1.2.0-auth Active)
  BACKEND_API_URL: (BALSONS_CFG.endpoint("gate")),

  // Master Google Spreadsheet ID
  MASTER_SPREADSHEET_ID: (BALSONS_CFG.sheet("gate")),

  // Environment: 'staging' | 'production'
  ENVIRONMENT: "production"
};
