/**
 * ONE-TIME paste into the sheet's Apps Script (Extensions → Apps Script), then deploy as a Web app.
 * It always runs the latest apps-script/Code.gs from GitHub, so later changes need NO re-deploy.
 */
const SRC = 'https://raw.githubusercontent.com/pikachu8240/ieee-bub-events/main/apps-script/Code.gs';

function doPost(e) { return run_('doPost', e); }
function doGet(e)  { return run_('doGet', e); }

function run_(fn, e) {
  const cache = CacheService.getScriptCache();
  let code = cache.get('code');
  if (!code) {
    const r = UrlFetchApp.fetch(SRC, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'server' })).setMimeType(ContentService.MimeType.JSON);
    }
    code = r.getContentText();
    cache.put('code', code, 60); // pick up GitHub updates within ~1 minute
  }
  return new Function(code + '\nreturn ' + fn + ';')()(e);
}

// Run once from the editor so Google asks for the permissions (sheet access + external requests).
function authorize() { SpreadsheetApp.getActiveSpreadsheet(); UrlFetchApp.fetch(SRC); DriveApp.getRootFolder(); /* Drive access = payment receipts */ }
