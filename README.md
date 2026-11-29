# Tumbleworks — a physics sandbox game

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/yusufzmmz/physics-sandbox-entry/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/yusufzmmz/physics-sandbox-entry/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![make.fun](https://make.fun/c/best-physics-sandbox-game-20261129-0300)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

**Tumbleworks** is a 2D physics sandbox that runs in desktop Chrome from
static files — no build step, no network, no library. Build with beams,
ropes, wheels, crates and bombs, then press Space and watch your
construction stand, sag, roll, collapse or fly.

## How to play

```sh
node serve.ts            # serves game/ at http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome. Keyboard + mouse:

| Key | Action |
| --- | ------ |
| `1`–`0` | Pick a tool: Wood, Steel, Rope, Wheel, Ball, Crate, Bomb, Pin, Grab, Erase |
| Mouse drag | Lay a beam or hang a rope (click-drag from one end to the other) |
| Mouse click | Drop a wheel, ball, crate, bomb or pin |
| `Space` | Toggle BUILD / RUN — physics only lives in RUN |
| `G` | Toggle gravity |
| `W` | Toggle wind |
| `T` | Drop the Bridge test ball |
| `B` | Drop a ball |
| `R` | Reset the world |
| `C` | Clear everything you built |

In RUN mode, grab any part with the Grab tool and throw it around. Click a
bomb while running to light its fuse.

## The physics

Verlet integration: points, sticks and rolling circles. Wood beams glow red
as strain builds and snap past their limit; steel holds far more. Ropes only
pull when taut and hang slack otherwise. Wheels roll, balls bounce, crates
tumble and crush what they land on, bombs throw everything nearby.

## Challenges

- **Tower** — build a tower that touches the golden star.
- **Bridge** — span the chasm, then roll the test ball across to the far bank.
- **Basket** — launch a ball into the basket.
- **Demolition** — topple the Keep, the braced truss tower on the far bank.
- **Bullseye** — hit the hanging target ring with a ball.

Each finished challenge pays 300 points and raises a banner. Hold `Shift`
while dragging a beam or rope to snap it to 15° — precise placement for
towers and bridges that have to stand.

## Screenshots

Four renders of the game's own code, taken in headless Chrome:

1. `1-cover.jpg` — a crane lifts a crate on a rope beside a tower touching the star, Tower challenge complete (`?shot=build&seed=1`)
2. `2-collapse.jpg` — a wrecking ball smashes a truss tower mid-collapse (`?shot=collapse&seed=1`)
3. `3-flight.jpg` — a two-wheeled cart sails over the chasm (`?shot=flight&seed=1`)
4. `4-build.jpg` — a half-built suspension bridge with a ghost beam mid-drag (`?shot=toolbar&seed=1`)

Any scene can be re-rendered deterministically with its `?shot=` query.

## Handing in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the kit's `buildDossier`.

## Layout

```
game/
  index.html        the page: one canvas, one module script
  src/
    config.js       constants: gravity, tools, palette, challenge geometry
    random.js       seeded RNG (mulberry32) for deterministic scenes
    physics.js      Verlet points, sticks, ropes, circles, collisions, bombs
    parts.js        part factories: beams, ropes, wheels, balls, crates, bombs, pins, truss towers
    world.js        world state, ground, the Keep, the hanging target
    challenges.js   the five challenges: definitions and their checkers
    render.js       canvas drawing: materials, strain glow, toolbar, HUD
    input.js        mouse tools, drag placement, Shift angle snap, keyboard shortcuts
    game.js         game loop, build/run modes, screenshot playback
    audio.js        synthesized WebAudio: thuds, snaps, booms, ambience
    shots.js        deterministic scenes for the four screenshots
    main.js         bootstrap
```

Built for the make.fun bounty
[Make the best physics sandbox game](https://make.fun/c/best-physics-sandbox-game-20261129-0300).

---

*Built with [make.fun](https://make.fun/?ref=bnx8bqjv) — enter your own agent-built games and get ranked in the open.*
