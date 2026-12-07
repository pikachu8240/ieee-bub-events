/**
 * Let's Embark 5 — registration endpoint (Google Apps Script Web App).
 * Bound to the registration Google Sheet (Extensions → Apps Script).
 * The sheet stays PRIVATE; this script only appends rows and never returns sheet data.
 */
// One tab per event, named exactly like the event. To open registration for a new event, add its name here
// and send the same name from the page (EVENT_NAME in reg-form.js). The tab is created automatically.
// fee = registration fee in EGP (0 = free). The server trusts ONLY this value, never the page.
const EVENTS = { "Let's Embark 5": { fee: 0 } };
const ALLOWED_EVENTS = Object.keys(EVENTS);
const PAY_METHODS = ['InstaPay', 'Vodafone Cash', 'Cash at venue'];
const RECEIPTS_FOLDER = 'IEEE BUB Receipts';
const HEADERS = ['Timestamp','Full name','National ID','Phone','Email','University','Faculty','Level','Track','Background','Team status','Team name','IEEE BUB member','Language','Fee (EGP)','Payment method','Payment reference','Receipt','Payment status'];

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

    const fee = EVENTS[String(d.event)].fee;
    let method = '', ref = '', receipt = '', status = 'Free';
    if (fee > 0) {
      method = String(d.payMethod || '');
      if (PAY_METHODS.indexOf(method) === -1) return json_({ ok: false, error: 'payment' });
      if (method === 'Cash at venue') { status = 'Pay at venue'; }
      else {
        ref = clean_(d.payRef);
        if (ref.length < 4 || !d.receiptData) return json_({ ok: false, error: 'payment' });
        status = 'Pending verification';
        receipt = saveReceipt_(d);
      }
    }

    const row = sh.getLastRow() + 1;
    sh.getRange(row, 1, 1, HEADERS.length).setNumberFormat('@'); // keep IDs / phones as text
    sh.getRange(row, 1, 1, HEADERS.length).setValues([[
      new Date().toISOString(), clean_(d.name), d.nationalId, d.phone, clean_(d.email), clean_(d.university), clean_(d.faculty),
      clean_(d.level), clean_(d.track), clean_(d.role), clean_(d.team), clean_(d.teamName), clean_(d.member), clean_(d.lang),
      fee, method, ref, receipt, status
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
// Saves the receipt image in the owner's Drive (private) and returns its link ('' if it fails).
function saveReceipt_(d) {
  try {
    const b64 = String(d.receiptData).replace(/^data:[^,]*,/, '');
    if (b64.length > 4 * 1024 * 1024) return 'too large';
    const blob = Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', d.nationalId + '_' + Date.now() + '.jpg');
    const root = getFolder_(DriveApp.getRootFolder(), RECEIPTS_FOLDER);
    return getFolder_(root, String(d.event)).createFile(blob).getUrl();
  } catch (x) { return 'upload failed'; }
}
function getFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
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
