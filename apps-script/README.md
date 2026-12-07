# Registration backend (Google Apps Script) — one-time setup

1. Open the private sheet "IEEE BUB Events — Registrations (PRIVATE)" → Extensions → Apps Script.
2. Paste **Loader.gs** (not Code.gs) → Save. Run `authorize` once and accept the permissions.
3. Deploy → New deployment → Web app → Execute as **Me**, Who has access **Anyone** → Deploy.
4. Copy the `/exec` URL and give it to Claude (goes in `reg-form.js` as `API_URL`).

After that, all logic lives in `Code.gs` on GitHub. Loader.gs fetches it on each request (cached ~1 min),
so changes need no re-deploy. Each event gets its own tab (names in `ALLOWED_EVENTS`). The sheet is never read by the site.

## One-time full authorization (Sheets + Drive + email)
1. Apps Script → Project Settings (gear) → tick "Show appsscript.json manifest file in editor".
2. Open `appsscript.json` in the editor, replace its content with `apps-script/appsscript.json`, save.
3. Replace the code with the latest `Loader.gs`, save, choose `authorize` → Run → accept all permissions.
4. Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy. The `/exec` URL stays the same.

After this, edits to `Code.gs` on GitHub go live within ~1 minute with no further steps, as long as they use only these services.
