# Graphics levels

## How a frame is drawn

1. `main.js` steps the game, places the camera and lets `env.js` set sun, sky light, fog, sky and reflections for the time and weather.
2. `graphics.js` runs next: at LEVEL 0 it returns at once; at LEVEL 1 `detail.js` fills its instanced meshes for what the camera can see.
3. The sun's shadow map (68 m wide, soft edges) is drawn from every mesh that casts a shadow.
4. The scene is drawn forward with physically based materials: into a half-float target with 4x smoothing on High, straight to the screen on Mid and Low.
5. On High a small bloom is added; ACES tone mapping and sRGB conversion then happen exactly once, in the last pass (High) or in each material (Mid and Low).

## LEVEL

`window.LEVEL`, keys 0 to 9, or `?level=N`. The keys remember the choice in the browser. `BUILT` in `graphics.js` is the highest level that exists. LEVEL 0 never creates the shapes or materials of LEVEL 1.

## LEVEL 1

- `streetplan.js`: pure placement rules with a fixed seed. A block's pieces depend only on its number, so all players see the same city.
- `detail.js`: about 80 kinds, each with a near, a middle and sometimes a far shape. Pieces are kept in groups 32 m wide and 14 m high, and only groups in view are copied into one InstancedMesh per kind and distance.
- Distances (near, middle, far): High 44, 150, 560 m. Mid 34, 105, 380 m. Low 22, 62, 230 m. The existing fog gives the haze.
- No piece has collision. Ground pieces keep off roads, the walking line, doors, prompts, trees and lamps. Pieces between the camera and the player are dissolved in the shader.

## Known points

- Players can walk through the new benches, bins and poles, because nothing new may block movement.
- LEVEL 0 was compared with version 0.9.0 at 12 places. 9 pictures are identical. The other 3 differ by a trace on distant people, who start breathing at a random moment.
- Half-float targets need `EXT_color_buffer_float` or `EXT_color_buffer_half_float`. Phones use Mid, which does not need them.

## Tools

- `node tests/shot.mjs --level 0,1 --place all --hour 10 --frame 40 --seed 1337 --out shots`
- `node tests/level.mjs --bench` checks that play is unchanged and prints instances, draw calls, triangles, memory and frame time.

## The ten stages

One stage at a time, in this order. The next one starts only when the one before is stable and measured. Each level contains the levels below it.

| LEVEL | Stage | State |
|---|---|---|
| 0 | Foundation and baseline | done |
| 1 | Procedural instancing | built, waiting for a result from a real phone |
| 2 | PBR textures | not started |
| 3 | Lighting | not started |
| 4 | Ambient occlusion | not started |
| 5 | Planar reflections | not started |
| 6 | Emissive bloom | not started |
| 7 | Volumetric lighting | not started |
| 8 | Weather and motion | not started |
| 9 | Colour grading | not started |

Open the game with `?bench` on a device to measure it: five places, High and Mid, every level that exists. It takes about a minute and a half, before joining the game. Nothing is saved or sent. LEVEL 1's self-adjusting is off during the test, so the numbers are the full cost.
