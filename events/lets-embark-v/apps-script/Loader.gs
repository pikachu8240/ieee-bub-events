/**
 * ONE-TIME paste into the "Let's Embark V" sheet's Apps Script (Extensions → Apps Script), then deploy as a Web app.
 * It always runs the latest events/lets-embark-v/apps-script/Code.gs from GitHub, so later changes need NO re-deploy.
 */
const SRC = 'https://raw.githubusercontent.com/pikachu8240/ieee-bub-events/main/events/lets-embark-v/apps-script/Code.gs';

function doPost(e) { return run_('doPost', e); }
function doGet(e)  { return run_('doGet', e); }
function onStatusEdit(e) { return run_('onStatusEdit', e); } // installable edit trigger (created by setup)
function setup() { return run_('setup'); } // run ONCE after authorize: dropdown + trigger + Email Log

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

// Run ONCE from the editor: Google asks for every permission now (Sheets, Drive, email, web requests),
// so later changes to embark-v/Code.gs on GitHub never need re-authorizing. Scopes are fixed in appsscript.json.
function authorize() {
  SpreadsheetApp.getActiveSpreadsheet();
  DriveApp.getRootFolder();
  MailApp.getRemainingDailyQuota();
  SpreadsheetApp.openById('1ncebXTDvjCxv5LHcamtlfsGnJgzmKwkzjHqJ5bg0XKo'); // main dashboard
  UrlFetchApp.fetch(SRC);
}
