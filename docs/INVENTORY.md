# Master inventory

Made by `node tests/inventory.mjs` from the same rules the game builds with. One line for every structure is in [inventory.csv](inventory.csv).

| | Total |
|---|---|
| Structures found | 1,428 (1,420 counted by the census, 8 made by hand) |
| With an inside you can walk into | 1,393 |
| Without an inside | 35 factory chimneys, solid |
| Floors and decks, census only | 4,597 |
| Rooms | 87,542 |
| Pieces of furniture and equipment | 1,625,202 |
| Places where a person can work, sit or sleep | 283,830 |
| Things to use (seats, machines, shelves, doors, lifts) | 391,059 |
| Structures entered in a real browser, all floors | 1,385 of 1,385 (4,597 floors) |

## By category

| Category | Structures | Floors | Rooms | Furniture | Places for people | Browser passed |
|---|---|---|---|---|---|---|
| Family house | 886 | 1,481 | 8,886 | 123,466 | 9,977 | 886 |
| Flats | 202 | 1,125 | 27,409 | 556,278 | 77,912 | 202 |
| Works | 111 | 76 | 794 | 24,766 | 7,621 | 76 |
| Offices | 95 | 1,091 | 26,387 | 542,955 | 123,556 | 95 |
| Hotel | 53 | 442 | 17,283 | 251,121 | 26,641 | 53 |
| Clinic | 27 | 154 | 3,358 | 57,033 | 15,750 | 27 |
| College | 23 | 187 | 3,231 | 66,342 | 21,837 | 23 |
| Terrace house | 13 | 26 | 156 | 2,035 | 172 | 13 |
| Passenger aircraft | 4 | 4 | 4 | 284 | 16 | 4 |
| Airport terminal | 1 | 1 | 1 | 266 | 228 | 1 |
| Control tower | 1 | 2 | 2 | 18 | 1 | 1 |
| Ferry terminal | 1 | 1 | 3 | 51 | 40 | 1 |
| Bell tower | 1 | 3 | 3 | 23 | 3 | 1 |
| Lighthouse | 1 | 3 | 3 | 28 | 5 | 1 |
| Cruise ship | 1 | 1 | 22 | 536 | 71 | 1 |

## Made by hand

| ID | Name | Floors | Rooms | Browser test |
|---|---|---|---|---|
| H01 | Casuarina Court, ground floor and flat 1A | 2 | 12 | home, homelife, play, camera |
| H02 | Harvest Lane Market | 1 | 1 | play, interiors |
| H03 | Kopi & Tide | 1 | 1 | play, interiors |
| H04 | St Brendan's Church | 1 | 2 | play, interiors |
| H05 | Kadaloram Temple | 1 | 2 | play, interiors |
| H06 | Bay Systems, ground to floor 2 | 3 | not counted | work, interiors |
| H07 | Bay Hospital, ground floor and floor 1 | 2 | not counted | hospital, interiors |
| H08 | Aurelia Star, four guest decks | 4 | 18 | ship |

## Open air or solid

- Bay Stadium: Open-air ground, entered through the tunnel; players, coaches, supporters
- City Park fountain and park: Open-air
- Park pavilion: Open shelter
- Bus shelters (11): Open shelters
- Harbour containers (70): Sealed freight
- Harbour cranes (3): Machines
- Summit lookout: Open platform
- Temple gate tower: Solid, passed under
- Inner shrine of the temple: Closed by custom; the doors open in prayer hours
- Beach kiosks (2): Open-fronted, stocked, served from outside
- Coral Cay huts and bar (5): Open-fronted, furnished, entered on foot
- Lighthouse gallery: Open balcony round the lamp

## What "tested" means

1. **Rules, every room** (`tests/plans.test.mjs`): all rooms of a floor join up, each has furniture, no piece overlaps another or stands in a wall, and a person can walk from the door to the middle and to every other door.
2. **Browser, every floor** (`tests/everydoor.mjs`): stand at the door, go in by the prompt, stand on every floor, take steps, come out at the same door.
3. **Browser, on foot** (`tests/inside.mjs`): 28 buildings of every kind, walking through several rooms, using the lift, sitting down, saving inside.

Not covered: nobody has looked at all 87,542 rooms by eye. Pictures were checked for a selection of each kind.

No structure is outstanding.
