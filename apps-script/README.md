# Registration backend (Google Apps Script) — one-time setup

1. Open the private sheet "IEEE BUB Events — Registrations (PRIVATE)" → Extensions → Apps Script.
2. Paste **Loader.gs** (not Code.gs) → Save. Run `authorize` once and accept the permissions.
3. Deploy → New deployment → Web app → Execute as **Me**, Who has access **Anyone** → Deploy.
4. Copy the `/exec` URL and give it to Claude (goes in `reg-form.js` as `API_URL`).

After that, all logic lives in `Code.gs` on GitHub. Loader.gs fetches it on each request (cached ~1 min),
so changes need no re-deploy. Each event gets its own tab (names in `ALLOWED_EVENTS`). The sheet is never read by the site.
