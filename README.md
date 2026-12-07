# IEEE BUB SB — events site

GitHub Pages site for IEEE Benha University Student Branch events.

```
index.html, events.html, about.html, login.html   shared pages
style.css, app.js, login.js, assets/              shared design, scripts, logos, fonts
events/<event-name>/                              EVERYTHING for one event
    index.html, register.html, register.js        its pages
    apps-script/                                  its Apps Script (Code.gs, Loader.gs, appsscript.json, README)
tools/sync-compat.sh                              keeps the old script paths in sync (see the file)
apps-script/                                      legacy paths kept only so already-pasted Loaders keep working
```

New event: copy `events/lets-embark-v/` to `events/<new-event>/`, then change the event name, fee, ticket prefix, dates, sheet id.
