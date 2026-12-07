# Starlight Surveyor

A space exploration game in plain JavaScript (Node built-ins only on the hand-in side; the game itself is plain ES modules, no library, no network), built for make.fun's
"Make the best space exploration game" bounty ($175 in USDC).

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/akunclipsai-dot/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/akunclipsai-dot/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

## The story

The survey ship *Kestrel* has one mission window — five minutes on the clock — to chart all seven worlds of the Veridia system before the window closes. Fly out from Meridian Station, scan each world, and bring the log home.

## How it plays

- **Fly with WASD or the arrow keys.** Up thrusts forward, left/right turn, S brakes. The ship flies on inertia, and the star's gravity bends every course — ride it and you save fuel.
- **Click a planet** to mark it as your course; a dotted line shows the way.
- **Hold E near a world, nearly still, to scan it.** A scan takes four seconds: the ring closes, the log writes what you found, and the cargo hold fills with that world's resource — ice from Thalassa, ore from Ferrum, helium-3 from Glacies, xenocrystal from Umbra, aurumite from far Aurum. Merely drifting into range scans nothing — the surveyor only works while you hold E.
- **Three worlds hide anomalies** — a breathing magma vent on Cinder, a humming crystal spire on Umbra, glowing veins on Aurum — each worth bonus DATA.
- **Fuel burns only when you thrust.** Run low and Meridian Station is home: dock slow and close to refill the tanks and patch the hull.
- **Mind the asteroid belt** between Cinder and Glacies. A strike costs 12 hull; lose the hull and the *Kestrel* drifts, waiting for rescue.
- **Press M** to mute. **Press R** after the mission ends to fly again.

The survey is won by route planning, not by speed: the outer worlds pay the most, but they are the farthest, and every burn costs fuel you may need to get home.

## Run

```bash
node serve.ts
# open http://localhost:8080
```

Screenshots are staged with `?shot=start|play|deep|end&seed=1` — each one plays the real rules forward from a fresh world, so every frame is a frame a player can reach.

## Layout

- `game/index.html` — the page, one canvas.
- `game/src/config.js` — constants: the ship, the seven worlds, scan and gravity tuning.
- `game/src/random.js` — the seeded generator behind every sky and asteroid.
- `game/src/world.js` — state and rules: flight, gravity, scanning, fuel, hull, the log.
- `game/src/discoveries.js` — every line the survey log can write.
- `game/src/render.js` — all the painting, drawn by hand on canvas.
- `game/src/input.js` — keyboard and mouse, and the course target.
- `game/src/audio.js` — tiny WebAudio blips, optional.
- `game/src/shots.js` — the four screenshot scenes and their autopilot.
- `game/src/main.js` — boot and the one loop.
- `main.ts` — hands the game in: copies `game/` and `screenshots/`, writes `dossier.json`.
