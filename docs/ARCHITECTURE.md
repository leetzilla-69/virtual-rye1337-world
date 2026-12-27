# Architecture

## Engine: Three.js, not Unity 6

The brief preferred Unity 6 and allowed another engine for a clear technical advantage. The development environment is a Linux container with 2 CPU cores, 8 GB of memory and no GPU. Unity is not installed and needs a licence sign-in.

| | Three.js | Unity 6 |
|---|---|---|
| Can be built and tested here | Yes, in headless Chrome | No |
| Windows and Android | Same URL, no install | Two builds |
| Two-player link | Open and play | Install first |
| Ceiling for graphics and world size | Lower | Higher |
| Rigged characters, terrain, asset store | Build or import by hand | Mature tools |

**Cost of this choice:** realistic characters and a full open city will be harder. The simulation rules sit in `src/logic.js` with no engine code, so they can be ported to C#. Decide before Phase 4, when the map grows.

## Modules

| File | Job |
|---|---|
| `logic.js` | Rules: time, weather, items, shop, recipes, needs, jobs, schedules, collision. No DOM, no engine |
| `build.js` | Procedural materials, merged static geometry, walls, doors, plants |
| `world.js`, `home.js`, `shops.js` | Places |
| `people.js` | Skinned characters and poses |
| `env.js` | Sky, sun, sea, rain, wet roads, lamp pool |
| `net.js` | Saving and presence, for the rest of the game |
| `cloud.js` | Supabase version of the online services, used by the website |
| `ui.js`, `audio.js` | Interface; synthesised sound |
| `main.js` | Loop, input, camera, player actions |

`main.js` is the largest file. Split player actions out of it when careers arrive.

## Decisions

- **Time comes from the wall clock** plus one shared offset. One game day is 40 real minutes. Weather and neighbours are pure functions of time, so two players see the same city with no messages, and it "continues" while everybody is away.
- **Sleeping** moves the shared offset, and only when every player present is in bed.
- **Neighbours are cheap.** A schedule lookup per person per frame, full animation near the player, hidden beyond 90 m or indoors.
- **Static geometry is merged by material**, products and plants are instanced, each character is one draw call.
- **Five real lights** move to the lamps nearest the camera; other lamps use painted light pools.
- **All assets are generated in code**, so there is nothing to license.

## Data

| Record | Who can read it | Contents |
|---|---|---|
| `data/users/<id>/game` | Whoever holds that player's key | Character, money, bag, needs, job, friendships, position |
| `world/home` | Everybody in the world | Fridge, dishes, furniture, lights, TV |
| `world/shop` | Everybody | Units sold today |
| `world/clock` | Everybody | Time offset |

Every record carries a version and passes through `migrate()`, which repairs bad values.

## Known limits

- **Not server-authoritative.** Purchases, stock and inventory are decided on the client. That suits two people who trust each other. It must change before strangers share a world: the plan is a Colyseus room running `logic.js` on Node.
- Shared records use last write wins. Two people changing the fridge in the same second can lose one change.
- Houses on the street are not enterable. Drivable vehicles, voice chat and careers do not exist yet.

## The big city (0.2 and later)

| File | Job |
|---|---|
| `src/citydata.js` | The map as data: roads, districts, buildings, hills, routes, driving physics. No engine code. |
| `src/city.js`, `src/landmarks.js` | Draw the city, the church, the temple, the airport, the harbour and the stadium. |
| `src/drive.js` | Your car, traffic, police, passers-by, other players' cars. |
| `src/missions.js` | Story and paid jobs as lists of steps. |
| `src/life.js`, `src/chess.js` | Rules for careers, property, cars, fish, bowling and chess. No page code. |
| `src/venues.js` | City doors, their screens, buses, and voice chat. |

Traffic, police and passers-by run on each device and are not shared. Money is checked on the device, not by a server, so a determined player can cheat in their own town.

## Walk-in workplaces (0.5 and later)

`src/site.js` holds the building system: floors, walls, doors with locks, lift, stairs, and a walking grid made from the real walls and furniture. `Crowd` draws the nearest people from a shared pool. `src/itsim.js` and `src/hossim.js` are rules without any drawing: staff days, tickets, racks, patients, vital signs, bells. All of them are functions of the shared clock, so every player sees the same people without sending them over the network. Only what a player changes is sent. `src/office.js` and `src/hospital.js` are the floor plans and screens. A new department needs: rooms and named spots in the floor plan, staff in the rules file, and its tasks.

## Home life

`src/homesim.js` and `src/gamesim.js` are rules without drawing: programmes, songs, washing, plants, pets, orders, guests, bills, styles and board games. Whatever is on television, playing on the speakers, or walking through the flat follows from a start time and the clock, so all players see the same without messages. Everything shared lives in `home.life` inside the home record; `cleanLife()` repairs whatever was saved. `src/homewing.js` builds the north wing, gym and garden and holds the furniture shapes; `src/homelife.js` holds the activities; `src/tv.js`, `src/games.js` and `src/pc.js` the television, games and computer. Moves in games with a friend are checked against the rules before they count. Two people changing the home in the same second is still last write wins.

## The sea

`src/seasim.js` is the sea without drawing: ground height under water and on islands, boats, moorings, fish and where every school is at a given second. `src/seaworld.js` draws it, `src/sea.js` is what you do there. A player sends the position of their boat and, separately, which seat of whose boat they are in, so everybody is drawn exactly in the seat. `src/memory.js` holds the journal and plans.

## The cruise ship

`src/shipsim.js` holds her route and timetable: position and heading are a function of the clock. `src/shipbuild.js` builds her in her own coordinates with her own collision space. While you are aboard, `src/ship.js` keeps your position in ship coordinates, moves and collides you there, and converts to world coordinates every frame, so she can turn and you stay where you stand. Players aboard send their ship coordinates to each other for the same reason.

## Interiors, windows and people (0.11.0)

`decor.js` holds the furniture pieces and `Fit`, which places a piece only where it overlaps nothing, blocks no door or prompt, and touches a wall when it must. `fitout.js` says what goes in each room. `purpose.js` gives each city building its use, name and hours. `windows.js` paints one picture with all rooms and people and holds the shader code that `city.js` puts into the wall material. `populace.js` works out where everybody outside is from the clock. See `INTERIORS.md`.

## Rooms inside every building

`plans.js` (census, floor plans) and `furnish.js` (room recipes) are pure rules and run in Node, so one unit test can check every room of the world. `inside.js` turns a floor into geometry, walls and people on entering. `wares.js` holds the extra furniture, `crewdeck.js` the ship's crew deck and extra guest furniture, `stadium.js` the stadium, `dress.js` furniture in huts and kiosks. Plans depend only on the building's number, so nothing is sent over the network and all players see the same rooms.

## Shared games

`playsim.js` holds the rules: a state and a move give the next state, with no randomness, so two browsers agree. `play.js` draws the game at its real table and carries it over the network. Whoever opens the game keeps the true state and repeats it every three seconds; moves travel as a few numbers. Each message is checked: right player, right turn, numbers in range.
