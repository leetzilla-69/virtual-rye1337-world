# Activity audit and roadmap

Checked in the code on 27 December 2026 against the two lifestyle prompts, before any of it was built. Rows marked 0.13 were changed since then. The state is what a player can do, not what can be seen.

- **Works**: a place, objects, movement, a full loop, and both players share it where that makes sense
- **Partial**: playable, but something on that list is missing
- **Visual**: it can be seen, or it is one button and a line of text
- **Missing**

## Together

| Activity | State | Today | Gap |
|---|---|---|---|
| Restaurant dates | Works (0.15) | Table service in every city restaurant and on the cruise ship: menu, waiter, courses, tasting, toast, candle, one bill or two | Outdoor tables |
| Cafe dates | Works (0.15) | Order and carry, or table service inside | No outdoor tables in most |
| Movie dates | Works (0.14) | At home: real films on your own screen, in step, see [MOVIES.md](MOVIES.md). Star Cinema: ticket, popcorn, seats, films by the clock | |
| Karaoke | Works (0.13) | Echo Karaoke: four songs, solo or duet | More songs |
| Bowling | Works (0.13) | On the real lane, two players | |
| Pool | Works (0.13) | Eight-ball at every table | Snooker |
| Darts | Works (0.13) | 301 at every board | |
| Table tennis, table football, air hockey | Visual or missing | Table football is a line of text | All of it |
| Chess, checkers, four in a row, quiz | Works | Two players online, or neighbours | |
| Dancing, hugs, holding hands, selfies | Works | Real movements, both see them | Sitting close together |
| Cooking together | Partial | 23 recipes, shared kitchen and dishes | Two people on one dish |
| Fishing, sailing, boat trips, beach fire | Works | Eight kinds of boat, shared seats and helm | |
| Yacht | Partial | Can be hired and steered | Cabin, sunbeds, food on board |
| Beach picnic, stargazing, camping | Missing | A fire at Hidden Cove | |
| Cycling | Missing | | |
| Sunset drives | Works | Cars with a passenger, radio, coast road | |
| Shopping | Partial | Market, furniture shop online, clothes | Bags, gifts |
| Gifts | Missing | | |

## Sea

| Activity | State | Gap |
|---|---|---|
| Swimming, snorkelling, diving, reefs, wreck, animals | Works | |
| Kayak, paddleboard, jet ski, sail, motor boat, yacht hire | Works | |
| Island hopping, cruise and shore leave | Works | |
| Deep-sea fishing | Works | |
| Parasailing, banana boat, windsurfing | Missing | |
| Volleyball, beach football, sandcastles | Visual | People play, you cannot |
| Water taxi | Missing | |

## Entertainment

| Venue | State | Today |
|---|---|---|
| Arcade | Partial (0.13) | Every machine runs two games; no races side by side yet |
| Bowling alley, cinema, karaoke | Works (0.13) | Bay Lanes, Star Cinema, Echo Karaoke |
| Nightclub, live music | Works (0.17) | The Neon Tide: a live band, beat dancing alone and for two, a slow song, table service, waitresses | Comedy night is still missing |
| Amusement park, go-karts, VR centre, escape rooms, mini golf | Missing | |
| Sports centre | Missing | The stadium can be visited, not played in |
| Museum, gallery | Missing | |

## Outdoors

| Activity | State | Gap |
|---|---|---|
| Waterfall, viewpoints, sea cave, hidden beach | Works | |
| Treasure | Partial | 30 lanterns, things on the seabed |
| Hiking, camping, cabins, horse riding, mountain bikes, zipline, climbing, land caves, wildlife, lake, fruit picking | Missing | |
| Off-road driving | Partial | Cars can leave the road, no trails |

## Home

| Part | State | Gap |
|---|---|---|
| Decorating, eight styles, 24 pieces, shared ownership and money | Works | |
| Cooking, TV, music, sleep, shower, teeth, laundry, plants, pets, parties | Works | |
| Photo album | Partial | Pictures are kept, not on the wall |
| Second homes | Partial | Can be bought and walked into, not decorated |
| Collections | Partial | A list, nothing on a shelf |

## Work and money

| Part | State | Gap |
|---|---|---|
| IT engineer, nurse | Works | More kinds of ticket and task |
| Chef, teacher, mechanic | Partial | Questions, not work with the hands |
| Taxi, courier, parcels | Works | |
| Businesses | Partial | Four earn money; no staff, stock or customers |
| Property, cars, boats | Works | Fuel, service, motorbikes and bicycles are missing |

## Town

| Part | State | Gap |
|---|---|---|
| Calendar with 13 festivals, church and temple gatherings | Partial | No market, music or fireworks to walk to |
| People with jobs and hours in every building | Works | Few with a name and a story |
| Weather, day and night, traffic lights, buses | Works | A bus you can see and ride |

## Shared world

| Part | State | Gap |
|---|---|---|
| Presence, chat, voice, reconnect, saving, shared home | Works | |
| One way to start and join an activity at a place | Works (0.13) | `src/play.js` |
| A server that decides money | Missing | Kept as a known limit of the free plan |

## Order of work

Each step is finished, tested with two players and put online before the next one starts.

1. **Buildings.** Done in 0.12.0.
2. **Shared activities.** Done in 0.13.0. One system: walk to a table, start, a friend joins, everybody nearby sees the same game.
3. **Entertainment.** Pool, darts, bowling, arcade, cinema and karaoke are done in 0.13.0. Restaurants with table service are done in 0.15.0. Nightclub and live music are done in 0.17.0. Next: mini golf, go-karts, amusement park.
4. **Home.** Photo wall, gifts, sitting close, two cooks, decorating other homes, souvenirs on a shelf.
5. **Sea.** Volleyball, sandcastles, picnic, parasailing, banana boat, windsurfing, water taxi, yacht cabin.
6. **Countryside.** Trails, camping and stars, horses, bicycles, zipline, climbing, cave, lake, wildlife, fruit.
7. **Work and money.** Hands-on chef, teacher and mechanic, businesses with staff and stock, fuel and service, motorbikes.
8. **People and events.** Night market, concerts, fireworks, car and boat shows, neighbours with stories.
9. **Check everything** on a phone with two players.
