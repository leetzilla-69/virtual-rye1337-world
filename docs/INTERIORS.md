# Buildings, rooms and people

Every building can be entered. The full list is in [INVENTORY.md](INVENTORY.md) and [inventory.csv](inventory.csv).

**Made by hand.** Checked by `node tests/interiors.mjs` and `node tests/ship.mjs`.

| Building | Areas | Furniture and finish | Small things | People |
|---|---|---|---|---|
| Bay Systems (IT office) | 3 floors | 1,360 | 6,570 | staff arrive, work, meet, eat and leave |
| Bay Hospital | 2 floors | 1,256 | 4,649 | staff day and night, inpatients, new outpatients every hour |
| Harvest Lane Market | shop floor | 58 | 1,152 | shoppers walk the aisles, baker, cashier |
| Kopi & Tide | cafe | 25 | 102 | guests and barista |
| St Brendan's Church | nave, sanctuary | 64 | 277 | worshippers, organist, caretaker |
| Kadaloram Temple | court, hall | 71 | 332 | visitors morning and evening, flower seller |
| Casuarina Court | lobby, lounge, gym | 76 | 519 | concierge and neighbours |
| Flat 1A | nine rooms | 51 fixed (furniture is the player's) | 59 | the player, guests, pet |
| Aurelia Star (cruise ship) | 4 guest decks, 1 crew deck | crew deck 536, guest decks 73 more in 0.12.0 | 1,987 on the crew deck | 33 crew and guests, 22 more below |

**Made by rules.** All other buildings. `src/plans.js` finds every structure and plans each floor: corridors, rooms, doors, shops behind their own signs. `src/furnish.js` has a recipe for each of 117 kinds of room and only puts a piece where nothing overlaps and the room can still be walked. `src/inside.js` builds the floor when a player goes in, streams furniture by distance, brings in people and takes everything away again on leaving. Checked by `tests/plans.test.mjs` (every room) and `tests/everydoor.mjs` (every floor in a browser).

Seen from the street, each building has a use, a name and hours (`src/purpose.js`), a board you can read at the wall, doors that people go in and out of, and a room behind every window (`src/windows.js`).

| Use | Buildings | Who | Busy |
|---|---|---|---|
| Family houses | 886 | a family | morning and evening |
| Flats | 210 | residents | evening |
| Offices | 130 | staff | 8 to 18 |
| Works | 111 | machinists, loaders | day shift, small night shift |
| Hotels | 62 | guests, housekeepers | morning and evening |
| Clinics | 28 | doctors, nurses, patients | day, small team at night |
| Colleges | 26 | students, teachers | day |

That is 4,585 floors and about 68,000 rooms with a window. City blocks also have shops, cafes and restaurants on the ground floor.

## How the window rooms work

Nothing behind the glass is a real object. For each pixel of glass the shader follows the line of sight into a box, finds the wall, floor or ceiling it meets, and looks for furniture and people on the way. There are 16 kinds of room, 16 things people do, and 4 sets of clothes. The building's use, the hour and the room's own number decide who is there, whether the light is on and whether the curtains are closed. It costs no extra draw calls. Beyond about 70 m a window becomes one plain colour. LEVEL 0 keeps the old windows.

## People on the street

`src/populace.js` works out where everybody is from the shared clock, so all players see the same people. Errands go from one door to another and back: residents, commuters at rush hour, delivery riders, customers, office workers at lunch, cleaners before opening, night workers, friends in the evening. Only the nearest 5, 12 or 22 people are drawn (Low, Medium, High), and people further away move at a lower rate.
