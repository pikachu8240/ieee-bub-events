/**
 * Let's Embark V — registration endpoint (Google Apps Script Web App).
 * Bound to the registration Google Sheet (Extensions → Apps Script).
 * The sheet stays PRIVATE; this script only appends rows and never returns sheet data.
 */
// One tab per event, named exactly like the event. To open registration for a new event, add its name here
// and send the same name from the page (EVENT_NAME in reg-form.js). The tab is created automatically.
const ALLOWED_EVENTS = ["Let's Embark V"];
const HEADERS = ['Timestamp','Full name','National ID','Phone','Email','University','Faculty','Level','Track','Background','Team status','Team name','IEEE BUB member','Language'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const d = JSON.parse(e.postData.contents);
    const err = validate_(d);
    if (err) return json_({ ok: false, error: err });

    const sh = sheet_(String(d.event));
    const ids = sh.getLastRow() > 1 ? sh.getRange(2, 3, sh.getLastRow() - 1, 1).getValues().flat().map(String) : [];
    if (ids.indexOf(String(d.nationalId)) !== -1) return json_({ ok: false, error: 'duplicate' });

    const row = sh.getLastRow() + 1;
    sh.getRange(row, 1, 1, HEADERS.length).setNumberFormat('@'); // keep IDs / phones as text
    sh.getRange(row, 1, 1, HEADERS.length).setValues([[
      new Date().toISOString(), clean_(d.name), d.nationalId, d.phone, clean_(d.email), clean_(d.university), clean_(d.faculty),
      clean_(d.level), clean_(d.track), clean_(d.role), clean_(d.team), clean_(d.teamName), clean_(d.member), clean_(d.lang)
    ]]);
    return json_({ ok: true });
  } catch (x) {
    return json_({ ok: false, error: 'server' });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function doGet() { return json_({ ok: true, status: 'alive' }); }

function validate_(d) {
  if (!d || String(d.website || '') !== '') return 'invalid';
  if (ALLOWED_EVENTS.indexOf(String(d.event)) === -1) return 'invalid';
  if (!/^[23]\d{13}$/.test(String(d.nationalId))) return 'invalid';
  if (!/^01[0125]\d{8}$/.test(String(d.phone))) return 'invalid';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(d.email))) return 'invalid';
  if (!String(d.university || '').trim()) return 'invalid';
  if (String(d.name || '').trim().split(/\s+/).length < 2) return 'invalid';
  return '';
}
// Prevent spreadsheet formula injection from user text
function clean_(v) {
  v = String(v == null ? '' : v).trim().slice(0, 200);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function sheet_(event) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const name = event.replace(/[\[\]*?:\/\\]/g, ' ').slice(0, 99);
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); }
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS); sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#002855').setFontColor('#FFD100');
  }
  return sh;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
