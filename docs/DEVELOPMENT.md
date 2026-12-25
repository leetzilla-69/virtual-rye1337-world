# Development

Plain ES modules, no build step. Edit a file and reload.

- **New product:** add to `ITEMS` in `logic.js`. It appears in its section by itself; add its id to a shelf in `shops.js` to show it in 3D.
- **New recipe:** add to `RECIPES`. Steps are `chop`, `cook`, `season`.
- **New furniture:** add to `FURNITURE` in `home.js` with a footprint and a `make` function.
- **New neighbour:** add to `NPCS` with a plan of `[hour, node, activity, facing]`.
- **Useful in the console:** `game.debugT += 60` moves time an hour, `game.debugW = 'storm'` forces weather.

Branches: `main` always passes tests, `develop` for integration, `feature/*` and `fix/*` for work.
