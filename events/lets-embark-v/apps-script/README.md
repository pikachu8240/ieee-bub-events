# Let's Embark V — event script (one-time setup)

This script lives INSIDE the "Let's Embark V" sheet, so everything for this event (registration, tickets, login,
later emails and attendance) is separate from other events.

1. Open the "Let's Embark V" sheet → Extensions → Apps Script.
2. Paste `Loader.gs` (replace everything), then Project Settings → tick "Show appsscript.json" and paste `appsscript.json`.
3. Run `authorize` once and accept the permissions.
4. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone → copy the /exec URL.
5. Send the URL; the website's `API_URL` is switched to it. Later edits to `Code.gs` here go live automatically (≈1 min).
