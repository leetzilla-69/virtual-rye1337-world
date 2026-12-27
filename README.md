# Virtual Rye1337 World

A life simulation for two people, set in the coastal town of **Aurelia Bay**. It runs in the browser on Windows and Android from one codebase.

**Status: version 0.1, Phase 1 playable.** One district of eight exists: the Residential District, with its promenade and beach. Parts of Phase 2 (shared world, presence, chat) work. See [ROADMAP](docs/ROADMAP.md).

## Play online

https://leetzilla-69.github.io/virtual-rye1337-world/ (no account needed). Phone, People, **Invite someone** gives a link to your shared home, for up to four people.

## Run it on your own computer

    npm install
    npm start          # http://localhost:8080

Needs Node 20 or later, internet access (Three.js and the font load from a CDN) and a browser with WebGL 2. Run this way the game is single-player and saves on the device.

## Controls

| | PC | Android |
|---|---|---|
| Walk, run | WASD, Shift | Left stick, run button |
| Look | Drag, wheel to zoom | Drag on the right |
| Use | E, F, G, X | Tap the prompt |
| Phone, chat | P, T | Buttons, top right |
| Wave, dance | Shift+1, Shift+2 | Phone, Moves |
| Graphics LEVEL | 0 to 9 | Add `?level=0` or `?level=1` to the address |

## What works

Character maker, third-person movement with stairs and collision, a furnished flat, 24 products in a walk-in market with daily stock, basket, checkout and receipt, a shared fridge, 8 recipes with timing games, eating, sleeping, showering, movable furniture, TV, music, a café, 8 neighbours with daily schedules, a parcel job, a phone with 12 apps, GPS, day and night, 5 kinds of weather, a photo album, and saving.

## Documents

[Architecture](docs/ARCHITECTURE.md) · [Roadmap](docs/ROADMAP.md) · [Development](docs/DEVELOPMENT.md) · [Setup](docs/SETUP.md) · [Testing](docs/TESTING.md) · [Deployment](docs/DEPLOYMENT.md) · [Troubleshooting](docs/TROUBLESHOOTING.md) · [Costs](docs/COSTS.md) · [Changelog](CHANGELOG.md)
