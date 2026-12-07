# Registration backend setup (Google Apps Script)

1. Open the private sheet "IEEE BUB Events — Registrations (PRIVATE)" in Drive (one tab per event, named after the event).
2. Extensions → Apps Script → paste `Code.gs` → Save.
3. Deploy → New deployment → type **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Copy the Web app URL (ends with `/exec`) and set it as `API_URL` in `register.js`.
5. Do NOT share the sheet publicly: the site never reads it, it only appends rows through this script.

If you edit `Code.gs` later, use Deploy → Manage deployments → Edit → New version (the URL stays the same).
