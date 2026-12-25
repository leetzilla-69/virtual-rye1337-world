# Deployment

The game is static files: `index.html` and `src/`. Any HTTPS static host serves it as single-player.

Shared play currently uses the page services of a claude.ai artifact (`db`, `user`, `room`). Both players need a Claude account, and the second needs Contributor access to change the shared home.

Moving to our own backend means replacing `src/net.js` only. A static host cannot run a multiplayer server, so that step adds a Node host and a database ([COSTS](COSTS.md)).

Android app (planned): wrap the same files with Capacitor. Windows app (planned): Electron or Tauri.
