/**
 * Let's Embark V — registration endpoint (Google Apps Script Web App).
 * EVENT SCRIPT: bound to the "Let's Embark V" Google Sheet (Extensions → Apps Script). Everything specific to this event
 * (registration, tickets, login, emails, attendance) lives here and touches only this event's sheet.
 * The only thing it writes outside is its own summary row in the MAIN spreadsheet's "Main Dashboard".
 */
// One tab per event, named exactly like the event. To open registration for a new event, add its name here
// and send the same name from the page (EVENT_NAME in reg-form.js). The tab is created automatically.
// fee = registration fee in EGP (0 = free). The server trusts ONLY this value, never the page.
// prefix = ticket code prefix (e.g. LEV-001).
const EVENTS = { "Let's Embark V": { fee: 100, prefix: 'LEV', sheetId: '1T5vxh3h9ucZxbMlpJXLvJcpxn0SPIhUJGc7dEjnfpw0' } };
const TAB = 'Registrations';
const MAIN_ID = '1ncebXTDvjCxv5LHcamtlfsGnJgzmKwkzjHqJ5bg0XKo'; // IEEE BUB Events (main dashboard)
const ALLOWED_EVENTS = Object.keys(EVENTS);
const PAY_METHODS = ['InstaPay', 'Vodafone Cash', 'Cash at venue'];
const MAX_TEAM = 5; // keep in sync with MAX_TEAM in reg-form.js
// Receipts go to Drive: <event name> / Payments
const HEADERS = ['Timestamp','Full name','National ID','Phone','Email','University','Faculty','Level','Track','Background','Team status','Team name','IEEE BUB member','Language','Fee (EGP)','Payment method','Payment reference','Receipt','Payment status','Team ID','Role','Team size','Ticket ID','QR code','Send ticket','Email sent'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const d = JSON.parse(e.postData.contents);
    if (d && d.action === 'login') return login_(d);
    const err = validate_(d);
    if (err) return json_({ ok: false, error: err });

    const sh = sheet_(String(d.event));
    const existing = sh.getLastRow() > 1 ? sh.getRange(2, 3, sh.getLastRow() - 1, 1).getValues().flat().map(String) : [];
    const people = [d].concat(d.team === 'I have a team' ? d.members : []);
    for (let i = 0; i < people.length; i++) {
      if (existing.indexOf(String(people[i].nationalId)) !== -1) return json_({ ok: false, error: 'duplicate', id: String(people[i].nationalId) });
    }

    const size = people.length;
    const feeEach = EVENTS[String(d.event)].fee;
    const total = feeEach * size;
    let method = '', ref = '', receipt = '', status = 'Free';
    if (total > 0) {
      method = String(d.payMethod || '');
      if (PAY_METHODS.indexOf(method) === -1) return json_({ ok: false, error: 'payment' });
      if (method === 'Cash at venue') { status = 'Pay at venue'; }
      else {
        ref = String(d.payRef || '').replace(/\s+/g, '');
        if (!/^[A-Za-z0-9]{6,30}$/.test(ref) || !d.receiptData) return json_({ ok: false, error: 'payment' });
        status = 'Pending';
        receipt = saveReceipt_(d);
      }
    }

    const isTeam = d.team === 'I have a team';
    const teamId = isTeam ? 'T-' + Utilities.getUuid().slice(0, 6).toUpperCase() : '';
    const ts = new Date().toISOString();
    const rows = people.map(function (p, i) {
      const lead = i === 0;
      return [
        ts, clean_(p.name), p.nationalId, p.phone, clean_(p.email), clean_(p.university), clean_(p.faculty),
        lead ? clean_(d.level) : '', clean_(d.track), lead ? clean_(d.role) : '',
        lead ? clean_(d.team) : 'Member of team', isTeam ? clean_(d.teamName) : '', lead ? clean_(d.member) : '', clean_(d.lang),
        lead ? total : 0, lead ? method : '', lead ? ref : '', lead ? receipt : '',
        lead ? status : (total > 0 ? 'Covered by team leader' : 'Free'),
        teamId, isTeam ? (lead ? 'Leader' : 'Member') : 'Solo', isTeam ? size : 1, '', '', '', ''
      ];
    });
    const start = sh.getLastRow() + 1;
    const range = sh.getRange(start, 1, rows.length, HEADERS.length);
    range.setNumberFormat('@'); // keep IDs / phones as text
    range.setValues(rows);
    try { updateMain_(String(d.event), sh); } catch (_) {}
    return json_({ ok: true });
  } catch (x) {
    return json_({ ok: false, error: 'server' });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function doGet() { return json_({ ok: true, status: 'alive' }); }

var GOV_ = [1,2,3,4,11,12,13,14,15,16,17,18,19,21,22,23,24,25,26,27,28,29,31,32,33,34,35,88];
function validNid_(s) {
  s = String(s);
  if (!/^[23]\d{13}$/.test(s)) return false;
  const y = (s[0] === '2' ? 1900 : 2000) + Number(s.slice(1, 3)), mo = Number(s.slice(3, 5)), da = Number(s.slice(5, 7));
  const dt = new Date(y, mo - 1, da);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== da) return false;
  if (y < 1940 || y > new Date().getFullYear() - 14) return false;
  return GOV_.indexOf(Number(s.slice(7, 9))) !== -1;
}
function validName_(n) {
  n = String(n || '').trim();
  const w = n.split(/\s+/);
  return w.length >= 2 && /^[\p{L}][\p{L}\s'.\-]*$/u.test(n) &&
    w.every(function (x) { return x.replace(/[^\p{L}]/gu, '').length >= 2 && !/^(\p{L})\1+$/u.test(x); });
}
function person_(p) {
  if (!p) return false;
  return validNid_(p.nationalId) && /^01[0125]\d{8}$/.test(String(p.phone)) &&
    /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/.test(String(p.email)) &&
    String(p.university || '').trim() !== '' && String(p.faculty || '').trim() !== '' && validName_(p.name);
}
function validate_(d) {
  if (!d || String(d.website || '') !== '') return 'invalid';
  if (ALLOWED_EVENTS.indexOf(String(d.event)) === -1) return 'invalid';
  if (!person_(d)) return 'invalid';
  if (d.team === 'I have a team') {
    const size = Number(d.teamSize);
    if (!(size >= 2 && size <= MAX_TEAM) || !d.members || d.members.length !== size - 1) return 'invalid';
    if (String(d.teamName || '').trim() === '') return 'invalid';
    const ids = [String(d.nationalId)];
    for (let i = 0; i < d.members.length; i++) {
      if (!person_(d.members[i]) || ids.indexOf(String(d.members[i].nationalId)) !== -1) return 'invalid';
      ids.push(String(d.members[i].nationalId));
    }
  } else if (d.team !== 'I need a team') { return 'invalid'; }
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
    const who = String(d.name || '').replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 40);
    const blob = Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', who + ' - ' + d.nationalId + ' - ' + new Date().toISOString().slice(0, 10) + '.jpg');
    // Receipts go next to the event's sheet: <IEEE BUB Events> / <event> / Payments
    const parents = DriveApp.getFileById(sheet_(String(d.event)).getParent().getId()).getParents();
    const eventFolder = parents.hasNext() ? parents.next() : getFolder_(DriveApp.getRootFolder(), String(d.event));
    return getFolder_(eventFolder, 'Payments').createFile(blob).getUrl();
  } catch (x) { return 'upload failed'; }
}
function getFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function sheet_(event) {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  // bound to the event's own sheet -> use it; (legacy: bound to the main sheet -> open the event sheet by id)
  const ss = active.getId() === EVENTS[event].sheetId || !EVENTS[event].sheetId ? active : SpreadsheetApp.openById(EVENTS[event].sheetId);
  let sh = ss.getSheetByName(TAB);
  if (!sh) { sh = ss.insertSheet(TAB); }
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS); sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#002855').setFontColor('#FFD100');
  }
  return sh;
}
// Keeps the event's row in the MAIN spreadsheet's "Main Dashboard" up to date (count, members, universities, last registration, link).
function updateMain_(event, sh) {
  const main = SpreadsheetApp.openById(MAIN_ID).getSheetByName('Main Dashboard');
  if (!main) return;
  const last = sh.getLastRow();
  const data = last > 1 ? sh.getRange(2, 1, last - 1, 13).getValues() : [];
  const unis = {}; let members = 0;
  data.forEach(function (r) { if (r[5]) unis[r[5]] = 1; if (String(r[12]) === 'Yes') members++; });
  const url = sh.getParent().getUrl();
  let row = 0;
  const names = main.getRange(8, 1, 60, 1).getValues().flat();
  for (let i = 0; i < names.length; i++) { if (names[i] === event) { row = 8 + i; break; } if (names[i] === '' && !row) { row = 8 + i; main.getRange(row, 1).setValue(event); break; } }
  if (!row) return;
  main.getRange(row, 2, 1, 4).setValues([[data.length, members, Object.keys(unis).length, data.length ? data[data.length - 1][0] : '\u2014']]);
  main.getRange(row, 6).setFormula('=HYPERLINK("' + url + '","Open dashboard \u2192")');
}
// Login: email + ticket code -> the person's own ticket details only. Rate-limited per email.
function login_(d) {
  const email = String(d.email || '').trim().toLowerCase(), code = String(d.code || '').trim().toUpperCase();
  const ev = String(d.event || '');
  if (!EVENTS[ev] || !email || !code || email.length > 120 || code.length > 20) return json_({ ok: false, error: 'invalid' });
  const cache = CacheService.getScriptCache(), key = 'try_' + email;
  const tries = Number(cache.get(key) || 0);
  if (tries >= 8) return json_({ ok: false, error: 'locked' });
  cache.put(key, String(tries + 1), 600);
  const sh = sheet_(ev), last = sh.getLastRow();
  if (last < 2) return json_({ ok: false, error: 'notfound' });
  const rows = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  // A ticket exists only after the payment was verified, so only verified people can log in.
  const me = rows.filter(function (r) { return String(r[22]) !== '' && String(r[22]).toUpperCase() === code && String(r[4]).trim().toLowerCase() === email; })[0];
  if (!me) return json_({ ok: false, error: 'notfound' });
  const team = me[19] ? rows.filter(function (r) { return r[19] === me[19]; }).map(function (r) { return String(r[1]); }) : [];
  return json_({ ok: true, event: ev, name: String(me[1]), ticket: String(me[22]), role: String(me[20]), teamName: String(me[11]), team: team,
    payment: String(me[18]), university: String(me[5]), faculty: String(me[6]), track: String(me[8]) });
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ───────────── Verified → ticket + QR → "Send ticket" → email ─────────────
const STATUSES = ['Pending', 'Verified', 'Rejected', 'Covered by team leader', 'Pay at venue', 'Free'];
const ACTIONS = ['Ready', 'Send', 'Sent'];
// SAFETY SWITCH: while false, "Send" sends NOTHING (it only logs "TEST MODE" in Email Log). Set true after the email design is approved.
const MAIL_LIVE = false;
const SITE = 'https://pikachu8240.github.io/ieee-bub-events/';
const QR_SRC = 'https://raw.githubusercontent.com/pikachu8240/ieee-bub-events/main/assets/qrcode.js';
const COL_STATUS = 19, COL_EMAIL = 5, COL_TEAM = 20, COL_TICKET = 23, COL_QR = 24, COL_ACTION = 25, COL_SENT = 26;

function evSheet_() { return sheet_(Object.keys(EVENTS)[0]); }

// Run ONCE from the editor (after authorize): dropdowns + edit trigger + Email Log tab.
function setup() {
  const sh = evSheet_(), ss = sh.getParent();
  sh.getRange(2, COL_STATUS, 2000, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
  sh.getRange(2, COL_ACTION, 2000, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(ACTIONS, true).setAllowInvalid(false).build());
  if (!ss.getSheetByName('Email Log')) {
    const lg = ss.insertSheet('Email Log'); lg.appendRow(['Time', 'To', 'Ticket', 'Result']); lg.setFrozenRows(1);
  }
  const has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'onStatusEdit'; });
  if (!has) ScriptApp.newTrigger('onStatusEdit').forSpreadsheet(ss).onEdit().create();
}

function onStatusEdit(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!e || !e.range) return;
    const sh = e.range.getSheet(), col = e.range.getColumn(), row = e.range.getRow();
    if (sh.getName() !== TAB || row < 2 || e.range.getNumRows() !== 1) return;
    const v = String(e.value || '');
    if (col === COL_STATUS && v === 'Verified') { lock.waitLock(20000); issueTickets_(sh, row); }
    else if (col === COL_ACTION && v === 'Send') { lock.waitLock(20000); sendTickets_(sh, row); }
  } catch (x) { log_('', '', 'ERROR ' + x); }
  finally { try { lock.releaseLock(); } catch (_) {} }
}

// rows of the same team (or just this row)
function group_(sh, row) {
  const all = sh.getRange(2, 1, sh.getLastRow() - 1, HEADERS.length).getValues();
  const teamId = all[row - 2][COL_TEAM - 1], out = [];
  all.forEach(function (r, i) { if (i + 2 === row || (teamId && r[COL_TEAM - 1] === teamId)) out.push({ row: i + 2, r: r }); });
  return { all: all, rows: out };
}

function issueTickets_(sh, row) {
  const g = group_(sh, row);
  let n = 0;
  g.all.forEach(function (r) { const m = /-(\d+)$/.exec(String(r[COL_TICKET - 1])); if (m) n = Math.max(n, Number(m[1])); });
  const prefix = EVENTS[Object.keys(EVENTS)[0]].prefix;
  const folder = qrFolder_(sh);
  g.rows.forEach(function (t) {
    if (t.r[COL_TICKET - 1]) return; // already has a ticket
    n++;
    const ticket = prefix + '-' + ('000' + n).slice(-3), name = String(t.r[1]);
    const blob = qrBlob_(ticket, name + ' - ' + ticket + '.gif');
    const link = folder.createFile(blob).getUrl();
    sh.getRange(t.row, COL_TICKET).setNumberFormat('@').setValue(ticket);
    sh.getRange(t.row, COL_QR).setFormula('=HYPERLINK("' + link + '","QR")');
    sh.getRange(t.row, COL_ACTION).setValue('Ready');
  });
}

function sendTickets_(sh, row) {
  const g = group_(sh, row);
  g.rows.forEach(function (t) {
    const ticket = String(t.r[COL_TICKET - 1]);
    if (!ticket) { log_(String(t.r[COL_EMAIL - 1]), '', 'NOT SENT - no ticket yet (verify payment first)'); return; }
    if (/^\d{4}-/.test(String(t.r[COL_SENT - 1]))) return; // already emailed
    const res = mailTicket_(t.r);
    sh.getRange(t.row, COL_SENT).setValue(res.stamp);
    sh.getRange(t.row, COL_ACTION).setValue(res.sent ? 'Sent' : 'Ready');
    log_(String(t.r[COL_EMAIL - 1]), ticket, res.text);
  });
}

function mailTicket_(r) {
  const to = String(r[COL_EMAIL - 1]), ticket = String(r[COL_TICKET - 1]), name = String(r[1]);
  if (!MAIL_LIVE) return { sent: false, stamp: 'TEST MODE (not sent)', text: 'TEST MODE - not sent' };
  if (MailApp.getRemainingDailyQuota() < 1) return { sent: false, stamp: '', text: 'NOT SENT - daily email quota reached' };
  const ar = String(r[13]) === 'ar', link = SITE + 'login.html', qr = qrBlob_(ticket, ticket + '.gif');
  const subject = ar ? "تذكرتك في Let's Embark V" : "Your ticket — Let's Embark V";
  const body = ar
    ? '<div dir="rtl" style="font-family:Arial,sans-serif"><p>أهلا ' + esc_(name) + '،</p><p>تم تأكيد دفعك وتسجيلك في <b>Let\'s Embark V</b>.</p><p>كود التذكرة: <b style="font-size:20px">' + ticket + '</b></p><p><img src="cid:qr" width="200" alt="QR"></p><p>ادخل بالإيميل ده والكود من هنا: <a href="' + link + '">' + link + '</a></p></div>'
    : '<div style="font-family:Arial,sans-serif"><p>Hi ' + esc_(name) + ',</p><p>Your payment is verified and you are registered for <b>Let\'s Embark V</b>.</p><p>Ticket code: <b style="font-size:20px">' + ticket + '</b></p><p><img src="cid:qr" width="200" alt="QR"></p><p>Log in with this email and the code: <a href="' + link + '">' + link + '</a></p></div>';
  MailApp.sendEmail({ to: to, subject: subject, htmlBody: body, name: 'IEEE BUB SB', inlineImages: { qr: qr }, attachments: [qr] });
  return { sent: true, stamp: new Date().toISOString(), text: 'SENT' };
}

// ── QR (generated here, nothing is sent to any outside QR service) ──
function loadQr_() {
  const cache = CacheService.getScriptCache();
  let src = cache.get('qrlib');
  if (!src) { src = UrlFetchApp.fetch(QR_SRC).getContentText(); try { cache.put('qrlib', src, 21600); } catch (_) {} }
  return new Function('var exports={},module={exports:exports};' + src + ';return module.exports;')();
}
function qrBlob_(text, filename) {
  const q = loadQr_()(0, 'M'); q.addData(String(text)); q.make();
  const b64 = q.createDataURL(8, 4).replace(/^data:image\/gif;base64,/, '');
  return Utilities.newBlob(Utilities.base64Decode(b64), 'image/gif', filename);
}
function qrFolder_(sh) {
  const parents = DriveApp.getFileById(sh.getParent().getId()).getParents();
  return getFolder_(parents.hasNext() ? parents.next() : DriveApp.getRootFolder(), 'QR Codes');
}
function esc_(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function log_(to, ticket, result) {
  try { const lg = evSheet_().getParent().getSheetByName('Email Log'); if (lg) lg.appendRow([new Date().toISOString(), to, ticket, result]); } catch (_) {}
}
