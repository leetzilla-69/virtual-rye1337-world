# Testing

    npm test             # 12 tests, under a second
    npm run test:play    # every play test in headless Chrome; one failure does not stop the others
    npm run test:play update webtv    # only these

The playthrough walks from the flat to the market and back, buys, cooks, eats, moves furniture, sleeps and delivers parcels. It then opens a second player and checks presence, chat, the shared TV and hugs, and finally restarts the game and checks the save. It uses `tests/mock-claude.js` in place of the hosted services.

## Not tested

Frame rate on real phones and PCs, and sound.
