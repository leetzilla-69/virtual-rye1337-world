# Changelog

## 0.20.0, 30 December 2026

Security check.

- Two-step sign-in: Account, Two-step sign-in. With it on, a password alone opens neither the account nor the admin page, and the database itself refuses.
- The page only runs its own listed scripts, and outside libraries must match a fingerprint.
- Every release first scans the repository for keys, passwords and private emails. The admin's address is no longer in the files.

## 0.19.0, 27 December 2026

- Admins can give money to any player: Phone, Admin, Players, Give money. A player who is in the game gets it within about 20 seconds, anybody else the next time they play. Each gift is paid once.

## 0.18.5, 27 December 2026

- On phones everything on the screen is smaller: clock, map, buttons, stick, messages and sheets. Every button keeps at least 44 px of height for the finger.

## 0.18.4, 27 December 2026

- The game's phone is smaller on mobile, and every app is in sight without scrolling, upright and sideways.

## 0.18.3, 27 December 2026

- The barista at the Kopi & Tide is now Faris.

## 0.18.2, 27 December 2026: a new name

- The game is called 1337 World. The city is still Aurelia Bay. The web address and saved characters stay as they were.

## 0.18.1, 27 December 2026: Google, and nothing else

- A search from the TV opens Google itself, with your words, in your own browser. Bing is gone, and with it the grey pages. Typing google.com shows a Google search box on the TV.

## 0.18.0, 27 December 2026: teleport

- Admins have Teleport in the phone: to any place, into any building by name, to any point of the map, or to a player.
- People who stand with you are ticked and come along. Everybody is asked first; a friend can choose "Always go along" once and is then never asked again.
- TV browser: Google cannot stand inside another page, so the search page has a button that opens Google with your words in your own browser, next to the search that runs on the TV. Searching for the word google no longer leads to a grey page.
- New: `src/travel.js`, `tests/travel.mjs`.

## 0.17.1, 27 December 2026: a clearer TV browser

- After a tap on a search result the bar says what a grey page with a sad face means, and Results goes back to the list.
- The name of a well-known site alone, like google or facebook, goes to the site instead of a search for it.

## 0.17.0, 27 December 2026: the Neon Tide

- A nightclub next to Bay Lanes. The Tide Lines play live: singer, guitar, keyboard and drums, moving with the beat of a set that is the same for everybody.
- A floor of light, a wall of light, beams and a mirror ball follow the beat in soft waves; there is no strobe.
- Dance alone, or ask somebody: press Step, Spin or Hands up on the beat. The same move together counts for both. The last song of the set is slow, for two.
- Waitresses in evening dresses walk between the tables; Mira serves yours, with a night menu without alcohol. Bar, sofas and high tables.
- Busy at night, a quiet rehearsal by day. It never closes.
- New: `src/club.js`, `src/clubsim.js`, `src/clubwear.js`, `tests/club.mjs`, `tests/clubsim.test.mjs`.

## 0.16.1, 27 December 2026: updates arrive

- A browser that opened the game in the minute of a release could stay on the old version, because it kept the old page under the new address. The page is now checked before it is opened.
- A tab left open shows an Update button that stays, and looks for a new version when it comes back to the front. Before there was one message of fifteen seconds.

## 0.16.0, 27 December 2026: a browser on the TV

- Sit on the sofa and pick Browser, or use the remote. Type an address or words to search. The website stands on the TV; Take control makes it large to click, type and log in.
- Sites that forbid being shown inside other pages (Netflix, Google, Facebook, TikTok and more) say so and open in your own browser.
- Typing google.com runs a search inside the TV with Bing, because Google refuses to be shown inside other pages.
- The game cannot see what you type on a website and keeps no logins. Each player has their own page; it is not shared or synchronised.
- Your own server at home (an address like 192.168.1.20:8096, or one without https) opens in your browser window; with https it plays on the TV.
- Admin: a page to block and unblock websites on the TV (phone, Admin, Websites on the TV).
- New: `src/webtv.js`, `tests/webtv.mjs`.

## 0.15.0, 27 December 2026: a table for two

- Restaurants, cafes and hotel breakfast rooms in the city serve at the table. Sit down, read the menu of the house, order up to four things. A waiter walks over, goes to the kitchen and brings each course.
- For two: invite, "Sit with", one waiter for both orders, taste the other plate, raise a glass, light the candle, and one bill that you can split or pay for both, with a tip.
- Who stands up without the bill leaves the money on the table.
- Every table in more than 200 rooms was checked: the waiter can walk there without going through furniture.
- New: `src/tables.js`, `src/tablesim.js`, `tests/dinner.mjs`.

## 0.14.1, 27 December 2026: films that start

- Checked with the real services on the live website. Four films in the list took 30 to 60 seconds to start and The General had been removed by the archive. They now use other copies that open within a few seconds.
- Internet Archive subtitles load. The old address refuses other pages.
- A Vimeo video that never answers now says so, instead of loading for ever.
- A film that breaks or takes too long shows Try again, and comes back at the shared second.
- A door can always be opened, even with somebody standing in front of it.

## 0.14.0, 27 December 2026: movie night

- Watch real films together on the screen at home: YouTube and Vimeo videos that allow it, direct links (mp4, webm, m3u8), the same file from both devices, and ten free films from the Internet Archive.
- Play, pause and position are kept on the server. Each device compares itself with it and corrects.
- Sit on the sofa and pick Movie night. Invite, join, take the remote, react, ask for a pause, snacks, subtitles, own volume, on the TV, bigger or full screen.
- Lights go down and curtains close while a film plays, and come back after.
- Leaving the house pauses only there. A lost connection or a reloaded page finds the right second again.
- Services that do not allow embedding are opened in the browser with a shared countdown. The game says plainly that this is not synchronised.
- The list of films you watched is saved only when both agree.
- Fixed: two people who sat down at the same moment could take the same seat.
- Curtains open and close at the window, with one press.
- New: `docs/MOVIES.md`, `src/movie.js`, `src/moviesim.js`, `supabase/migrations/0006_movies.sql`.

## 0.13.2, 27 December 2026

- Fixed: with High graphics and closed curtains (film mood), a black block covered much of the screen at home. Two points of the curtain had no direction, and the glow spread the invalid pixels.
- High graphics now cleans invalid pixels before the glow, so no object can cause this again. New test: `tests/clean.mjs`.

## 0.13.1, 27 December 2026

- Fixed: at home the camera could back into the desk, and the black monitor covered most of the screen. The camera now rises over furniture, and what stands right against the lens is not drawn.

## 0.13.0, 27 December 2026: play together

- New street by Bay Lanes: Star Cinema, Corner Pocket (pool and darts), Pixel Pier Arcade, Echo Karaoke.
- Shared games at a real table: start, invite a friend, they join at the same table. Both see the same balls, darts and pins. Or play against Mateus, Sofia or Uncle Lin.
- Pool (eight-ball), darts (301) and bowling (five frames each) in 3D. Every pool table and lane in the world is playable, also in houses and hotels.
- Karaoke: four songs with our own words, alone or as a duet on the same beat.
- Cinema: films run by the clock, so everybody sees the same scene. Tickets and popcorn.
- Arcade machines run Bay Racer and Brick Harbour.
- Fixed: in some houses the staircase was missing although it could be climbed, and in 25 lift lobbies the stairs stood in the way of the lift.
- Fixed: next to a friend, seats and objects were pushed out of the prompts.
- New: `docs/ACTIVITIES.md`, `src/playsim.js`, `src/play.js`, `tests/playsim.test.mjs`, `tests/together.mjs`.

## 0.12.0, 27 December 2026: every door opens

- You can walk into every building: 1,385 structures, 4,597 floors, 87,542 rooms of 117 kinds. Go to a door and press Go into. Lifts, stairs and ladders lead to the other floors. Only 35 factory chimneys are solid.
- Each floor is planned for its own building (size, use, doors, shop signs) and furnished by rules. The plan is the same for every player. Nothing is built until somebody goes in.
- People inside have jobs and hours. Beds, seats, kitchens, counters, machines and shelves can be used.
- Named places are real buildings: City Hall, police station, school, bowling lanes, chess club, garages, hotel.
- Airport hall, control tower, ferry terminal, bell tower, lighthouse and four parked aircraft have an inside.
- Aurelia Star: a new crew deck (engine room, control room, workshop, crew cabins, mess, galley, sick bay, stores) and more furniture on the guest decks.
- Bay Stadium: pitch, stands, tunnel, players, coaches and supporters. Island huts and beach kiosks are furnished.
- Fixed: lamps inside rooms and on the ship went out when the city changed its street lamps.
- New: `docs/INVENTORY.md`, `docs/inventory.csv`, `tests/plans.test.mjs`, `tests/inside.mjs`, `tests/everydoor.mjs`, `tests/inventory.mjs`.

## 0.11.1, 27 December 2026

- People who stand right in front of the camera are not drawn.

## 0.11.0, 27 December 2026: a city with people in it

- Every room you can enter is furnished: the IT office (3 floors), the hospital (2 floors, with new consultation, treatment and imaging rooms, bathrooms and a lift lobby), market, cafe, church, temple, the lobby, lounge and gym of Casuarina Court, and the walls and ceilings of the flat. 2,960 pieces and 13,600 small things, all checked for overlaps, doors and reach.
- Living windows: a furnished room with depth behind every window of the other 1,453 buildings, with people working, cooking, eating, teaching and sleeping. Lights, televisions, curtains and people follow the hour. LEVEL 0 keeps the old windows.
- Every building has a use, a name and hours. Read the board at the wall to see who is inside.
- New people everywhere: shoppers, guests, worshippers, joggers, swimmers, families, more office staff, hourly hospital visitors, and 2,600 errands from door to door, with rush hours and a few people at night.
- Shadows are drawn again only when needed, which lowers the work per frame at LEVEL 1.
- New: `docs/REFERENCES.md`, `docs/INTERIORS.md`, `tests/interiors.mjs`, `tests/purpose.test.mjs`, `tests/plan.mjs`.

## 0.10.2, 27 December 2026: device test

- `?bench` in the address measures the frame rate of the device at every graphics level.

## 0.10.1, 27 December 2026: LEVEL 1 runs lighter

- Lighter windows and shopfronts, shorter detail distance on High.
- LEVEL 1 watches the frame rate. Below 42 FPS it brings simpler shapes closer and draws a little less sharply, in up to three steps, and goes back when the game is smooth. LEVEL 0 is never touched.

## 0.10.0, 27 December 2026: graphics LEVEL 0 and LEVEL 1

- One global variable, `LEVEL` (0 to 9), switched at once with the number keys, with `?level=N` in the address, or in the console. LEVEL 0 is the original picture. LEVEL 1 is the new default. 2 to 9 are accepted but draw LEVEL 1 until they are built.
- LEVEL 1 adds about 269,000 small pieces to the city: window frames, balconies, shopfronts, awnings, signs, pipes, air conditioners, roof plant, traffic lights, road signs, crossings, kerbs, poles and wires, street furniture, hedges, garden doors, grass and rocks.
- Wave and Dance moved from 1 and 2 to Shift+1 and Shift+2.
- New: `tests/shot.mjs` (repeatable screenshots), `tests/level.mjs`, `tests/streetplan.test.mjs`, `docs/GRAPHICS.md`.




## 0.9.0, 26 December 2026: the Aurelia Star

- The old ferry is now a cruise ship that really sails: Ferry terminal, Palm Island, round Lantern Rock and back, in about eleven minutes, day and night. Everybody sees her in the same place.
- Board at the new cruise pier and walk around freely while she moves. You can go ashore at both stops.
- Deck 1: atrium lobby with chandelier and grand staircase, reception, dining room, galley, shop, arcade, theatre. Deck 2: lounge with bar, piano and dance floor, spa, gym, eight cabins, bow and aft terrace. Deck 3: pool, water slide, hot tubs, bar, big screen, hoops, café, bridge. Deck 4: sun sofas and telescopes.
- The first full restaurant visit in the game: sit down, order, the waiter brings it, eat together.
- 157 seats, 20 kinds of activity, 33 crew and guests to talk to, souvenirs for the journal.

## 0.8.0, 26 December 2026: the sea

- The sea is part of the world: 670 m of water south of the promenade with a real seabed. Walk in, swim, float, dive, come up, climb onto jetties. Pools and swimming are visible to friends.
- Four islands to reach by boat or swimming: Coral Cay with huts and a beach bar, Palm Island with a waterfall, Hidden Cove, and Lantern Rock with a lighthouse to climb.
- A marina with a Boat House and Blue Hour Diving. Eight boats: kayak, paddleboard, motorboat, jet ski, speedboat, fishing boat, sailing boat (it follows the wind) and yacht. Three are free, all can be hired or bought. Friends sit in the same boat and can hand over the wheel.
- Snorkel and scuba sets, a diver card, nine dive sites and eighteen animals. Running out of air only means floating up.
- Fishing with four baits, three rods, sixteen kinds of catch that depend on place, bait and time. Keep, cook, sell or let go.
- Journal on the phone: what you did and with whom, finds, photos, people, places.
- Suggest a plan to a friend, such as fishing or a film. They say yes or no, both get the way. Nobody is moved.

## 0.7.1, 26 December 2026

- Fixed: indoors the camera could slide into walls when turned. It now stays inside the room and eases in and out at corners.
- Fixed: flickering surfaces in the passage behind the lobby, in the laundry and on the computer screen.

## 0.7.0, 26 December 2026

- The flat has nine rooms and a balcony: living room, kitchen, bedroom, bathroom, and new hallway, games room, second bedroom and laundry with storage. A back door leads from the lobby past the parcel lockers and a gym to a garden with a pool, barbecue, vegetable beds, dog garden, swings and an outdoor lounge.
- Kitchen: 15 new recipes (23 in total), each made on its own appliance, a fridge and cupboard that open, dishes, rubbish.
- Television with eight channels and four short films, all original and drawn by the game, on a screen or projector. Everybody at home sees the same second. Eight original songs with a shared playlist.
- Computer with twelve apps, a PC workshop and a home network puzzle. Four in a row, checkers, quiz, sliding tiles and two arcade games; the first three also against a friend.
- Bath, teeth, hair, naps, alarm, laundry, vacuum, mop, ironing. All optional.
- Decorating: 24 pieces to buy, place, turn, colour and sell, wall, floor and curtain choices, eight styles, permissions for housemates.
- Smart home: light, brightness and colour per room, curtains, air conditioning, door lock, door camera, five modes.
- Cats and dogs with needs, characters, tricks and walks. Nine pots and beds with eight plants.
- Online orders brought to the door by a courier, parcel lockers, neighbours who visit for tea, dinner, films, games or a birthday.
- Living together: move in, shared money, hold hands, dance, share food, optional running costs.

## 0.6.0, 26 December 2026

Bay Hospital is a building you walk into: lobby and registration, triage, emergency department with five bays and a resuscitation room, pharmacy, staff room, and a full ward with twelve beds, nursing station, medicine room and visitor lounge. Patients arrive on foot or by ambulance, wait, are triaged and treated, move to the ward with a porter, eat, recover, sometimes get worse, and go home. 24 staff work three shifts, visitors come in visiting hours. Nursing work: handover, wristbands, observations, medicine checks, call bells, meals, triage, discharge. Seven career steps. Finished tasks reach other players. All people and medicines are invented.

## 0.5.0, 26 December 2026

Bay Systems is a building you walk into: three floors, lift and stairs, reception with badges, five IT departments, monitoring walls, two meeting rooms, café, pantry, workshop, server room with ten live racks. 21 named employees keep working days. Twelve kinds of ticket are investigated and fixed at the right place. Eight career steps and eight specialities. Closed tickets and shared screens reach other players.

## 0.4.0, 26 December 2026

Three more careers: chef, teacher, mechanic. Calendar app with festivals on their real dates and daily gatherings at the church and the temple. Thirty lanterns to find. Goals app. The website now loads new releases by itself instead of keeping an old copy. `docs/PLAN_CHECK.md` compares the game with the original plan.

## 0.3.1, 26 December 2026

Kadaloram Temple: the inner shrine doors open in prayer hours (06:00 to 12:00 and 16:00 to 21:00), with a lamp and flowers inside, a place to pray and a bell. Police cars that get stuck are replaced.

## 0.3.0, 26 December 2026

Two careers with shifts and promotions (IT engineer at Bay Systems, nurse at Bay Clinic). Four homes and five businesses to buy. Harbour Motors sells cars and paint. A bus between ten stops. Fishing from the jetty. Bowling at Bay Lanes. Chess against three neighbours or another player. Voice chat between players, sent directly from device to device. New phone apps: Work, Property, Chess.

## 0.2.0, 26 December 2026

The big open world. A city of about 2.9 by 2.2 km with Old Town, Central City, Midtown, Rosewood, Ironworks, Greenfield, an airport, a harbour and a mountain road to a summit lookout. Your own car, traffic, taxis to ride, cars you can take, police chases with wanted stars, five story missions and five kinds of paid job. St Brendan's Church and Kadaloram Temple, both open to walk into. Round radar map, whole-city map with tap-to-route, car radio, engine and siren sound. You see other players drive.

## 0.1.5, 26 December 2026

Admin, Players: names, last seen, town and login of every player, with Remove and Let back in.

## 0.1.4, 25 December 2026

Six-character town codes: **Join a friend** on the first screen and in the phone. All saves reset for a fresh start.

## 0.1.3, 25 December 2026

Optional email accounts that carry progress between devices. Admin panel with player numbers, AI use and switch, announcements, and weather and time for the admin's own world.

## 0.1.2, 25 December 2026

AI town: neighbours answer free text, remember players and can follow or guide them. A daily plan sets news, one event, a market special and an errand. Without an AI key a built-in plan is used.

## 0.1.1, 25 December 2026

Plays as a public website with no login. Invite links, a link for your other devices, online saving. Male and female characters, facial hair.

## 0.1.0, 25 December 2026

First playable world: Residential District, flat 1A, Harvest Lane Market, Kopi & Tide, promenade and beach. Shared home, presence and chat.
