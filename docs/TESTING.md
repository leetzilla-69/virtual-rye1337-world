# Testing

    npm test             # 11 rule tests, under a second
    npm run test:play    # full playthrough in headless Chrome

The playthrough walks from the flat to the market and back, buys, cooks, eats, moves furniture, sleeps and delivers parcels. It then opens a second player and checks presence, chat, the shared TV and hugs, and finally restarts the game and checks the save. It uses `tests/mock-claude.js` in place of the hosted services.

## Not tested

Frame rate on real phones and PCs, sound, and two people on separate devices through the hosted service.
