# Starfall Run

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/idzeko50-netizen/best-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/idzeko50-netizen/best-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original single-screen arcade game built for the [make.fun "Make the best arcade game" bounty](https://make.fun/c/best-arcade-game-20261201-2000) by [idzeko50-netizen](https://github.com/idzeko50-netizen).

You pilot a courier skiff through a neon asteroid belt. Catch star shards to
raise your score multiplier (x1 up to x8) — stop collecting and it decays.
Drones hunt you from the edges; rocks drift, tumble, and split in two when
shot. Clear a wave, take the bonus, and the next wave comes faster, with
weaving drones and more rocks. Three skiffs. One rule learned in ten seconds,
mastered over a hundred rounds.

## Controls

- **WASD / arrow keys** — fly the skiff
- **Mouse** — aim the blaster (it fires on its own)
- **Space** — launch / also fires
- **P / Esc** — pause
- **R** — instant restart after game over

## How to run

No build step, no network, no dependencies. Serve `game/` with any static
server and open it in a desktop browser:

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` through any static file server. The game is plain
ES modules under `game/src/`, drawn on one canvas, with synthesised WebAudio
bleeps (no audio files).

## Structure

- `game/src/config.js` — every tuning number and the palette
- `game/src/world.js` — the fixed-step simulation: spawning, collisions, scoring
- `game/src/player.js` — the courier skiff: steering, aiming
- `game/src/drones.js` — chaser and weaver drones
- `game/src/asteroids.js` — drifting, splitting rocks
- `game/src/shards.js` — star shards and the multiplier
- `game/src/waves.js` — wave composition and the breather
- `game/src/render.js` — the canvas painter
- `game/src/hud.js` — score, skiffs, wave, multiplier meter
- `game/src/input.js` — keyboard and pointer input
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|action|risk|end`)
- `game/src/random.js` — seeded RNG so every scene repeats

## Referral

Made for make.fun — [join with my referral link](https://make.fun/r/ad0wkz82).

---

<sub>Entered on [make.fun](https://make.fun/?ref=ad0wkz82&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
