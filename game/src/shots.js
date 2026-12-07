// The screenshot scenes behind ?shot=start|play|deep|end. Each one plays the
// real rules forward from a fresh world for a fixed time, steered by an
// autopilot that flies like a careful pilot — aim at the nearest unsurveyed
// world, ride gravity where it helps, come home to refuel when the tanks run
// low — so every frame is what a real game looks like and the same seed always
// gives the same frame.
import { FIELD, SCAN, SHIP, STAR, STATION } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, planetPos } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 25;
const DEEP_SECONDS = 40;
const END_LIMIT_SECONDS = 600;
const CRUISE = 165;

function normAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** A planet's velocity along its elliptical orbit, so the pilot can lead its target. */
function planetVel(world, index) {
  const p = world.planets[index];
  return { x: -Math.sin(p.angle) * p.rx * p.speed, y: Math.cos(p.angle) * p.ry * p.speed };
}

/** The autopilot's input for one step: where to point, when to burn, when to stop. */
function autopilot(world) {
  const s = world.ship;
  // Pick a destination: the nearest unsurveyed world, or home when fuel runs low.
  let tx; let ty; let tvx = 0; let tvy = 0;
  if (s.fuel < 28) {
    tx = STATION.x; ty = STATION.y;
  } else {
    let best = null; let bestD = Infinity;
    for (let i = 0; i < world.planets.length; i += 1) {
      if (world.planets[i].scanned) continue;
      const pp = planetPos(world, i);
      const d = Math.hypot(pp.x - s.x, pp.y - s.y);
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best === null) { tx = STATION.x; ty = STATION.y; }
    else {
      const pp = planetPos(world, best);
      const pv = planetVel(world, best);
      const lead = Math.min(1.2, bestD / CRUISE);
      tx = pp.x + pv.x * lead; ty = pp.y + pv.y * lead;
      tvx = pv.x; tvy = pv.y;
    }
  }
  // Desired velocity: cruise toward the target, matching its drift.
  const dx = tx - s.x; const dy = ty - s.y;
  const d = Math.hypot(dx, dy) || 1;
  const wantVx = (dx / d) * CRUISE * Math.min(1, d / 120) + tvx;
  const wantVy = (dy / d) * CRUISE * Math.min(1, d / 120) + tvy;
  const ax = wantVx - s.vx; const ay = wantVy - s.vy;
  const wantAngle = Math.atan2(ay, ax);
  const diff = normAngle(wantAngle - s.angle);
  const input = { left: false, right: false, thrust: false, brake: false, scanKey: false };
  if (diff < -0.08) input.left = true;
  else if (diff > 0.08) input.right = true;
  const accel = Math.hypot(ax, ay);
  if (Math.abs(diff) < 0.7 && accel > 24 && s.fuel > 0) input.thrust = true;
  if (d < 70 && Math.hypot(s.vx, s.vy) > 90) input.brake = true;
  // Hold the scan key exactly when a scan could hold: close to an unsurveyed
  // world. Deliberately no speed test here — the world's own speed gate
  // (< 90) decides whether a step actually scans, and the key must already
  // be down in the step where the ship drops below that speed. Judging speed
  // before the step (as the pilot sees it) lags the world's after-the-move
  // speed by a step and delayed scans enough to change the deep route.
  // The +12 px margin covers one step of motion at the boundary.
  let nearestD = Infinity;
  for (let i = 0; i < world.planets.length; i += 1) {
    if (world.planets[i].scanned) continue;
    const pp = planetPos(world, i);
    const dd = Math.hypot(pp.x - s.x, pp.y - s.y) - world.planets[i].radius;
    if (dd < nearestD) nearestD = dd;
  }
  if (nearestD < SCAN.range + 12) input.scanKey = true;
  return input;
}

/**
 * Set `world` to the named scene (start, play, deep or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'deep' && name !== 'end') {
    world.state.screen = SCREEN_TITLE;
    for (let i = 0; i < START_SECONDS * 60; i += 1) world.step(1 / 60, {});
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'deep' ? DEEP_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit * 60; i += 1) {
    world.step(1 / 60, autopilot(world.state));
    if (world.state.screen === SCREEN_OVER) break;
  }
  return { screen: world.state.screen, best: world.state.data };
}
