# Harashyn AI Studio

Static app for ai.harashyn.com, served by GitHub Pages from `docs/`. There is no server.

- Projects, tasks and files are stored in the browser (IndexedDB). Move them between devices with Export and Import a backup in the settings menu.
- Agents call the Claude API straight from the browser with the key each visitor enters under Settings, Claude connection. The key is kept in that browser only. Never commit a key here.
- `docs/js/platform.js` holds storage, the Claude calls and the model list. The rest of `docs/js` is the interface and the agent engine.
- `docs/js/ga.js` counts visits with Google Analytics (one page view, fixed address and title). The Content-Security-Policy in `docs/index.html` allows only Google's `gtag/js` script and its collection hosts for this. Do not widen it: visitors' keys are in this page.
- Only the Anthropic SDK is bundled. After changing its version: `npm install && npm run build`.
- Run locally: `npm start`, then open http://localhost:8080.

## Hosting

1. Settings, Pages: deploy from branch `main`, folder `/docs`. `docs/CNAME` sets the domain.
2. DNS of harashyn.com: a `CNAME` record named `ai` with the value `harashyn.github.io`.
3. When the check passes, turn on Enforce HTTPS.
