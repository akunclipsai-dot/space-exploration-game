// Starlight Surveyor: the rules and state, with no drawing and no browser in it.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react (sound, shake) without the world knowing about screens.
// Planets ride slow circular orbits around the star; the ship flies on inertia,
// bent by gravity, burning fuel only when it thrusts.
import { ASTEROIDS, FIELD, GRAVITY, MISSION_SECONDS, PLANETS, SCAN, SHIP, STAR, STATION } from './config.js';
import { ANOMALIES, DISCOVERIES, LOG_LINES } from './discoveries.js';
import { mulberry32 } from './random.js';

export const EVENT_SCAN = 1;
export const EVENT_ANOMALY = 2;
export const EVENT_HIT = 4;
export const EVENT_REFUEL = 8;
export const EVENT_OVER = 16;
export const EVENT_LOG = 32;

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_OVER = 2;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Where planet `index` is right now, on its elliptical orbit around the star. */
export function planetPos(state, index) {
  const p = state.planets[index];
  return { x: STAR.x + Math.cos(p.angle) * p.rx, y: STAR.y + Math.sin(p.angle) * p.ry };
}

export function createWorld(seed) {
  const random = mulberry32(seed);
  const planets = PLANETS.map((p, i) => ({
    ...p, index: i, angle: p.angle, scanned: false, scanProgress: 0,
    // Deterministic markings so each world keeps its own face.
    spots: Array.from({ length: 5 }, () => ({ a: random() * Math.PI * 2, d: random() * 0.55, r: 0.12 + random() * 0.2 })),
  }));
  const asteroids = Array.from({ length: ASTEROIDS.count }, (_, i) => ({
    angle: (i / ASTEROIDS.count) * Math.PI * 2 + random() * 0.4,
    rx: ASTEROIDS.rx + (random() - 0.5) * ASTEROIDS.spread * 2,
    ry: ASTEROIDS.ry + (random() - 0.5) * ASTEROIDS.spread * 2,
    size: ASTEROIDS.sizeMin + random() * (ASTEROIDS.sizeMax - ASTEROIDS.sizeMin),
    spin: random() * Math.PI * 2,
    spinSpeed: (random() - 0.5) * 1.2,
    seed: random(),
  }));
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    for (let i = 0; i < 70 - layer * 18; i += 1) {
      stars.push({ x: random() * FIELD.width, y: random() * FIELD.height, r: 0.6 + random() * (1.6 - layer * 0.4), layer, tw: random() * Math.PI * 2 });
    }
  }
  const nebulae = Array.from({ length: 5 }, () => ({ x: random() * FIELD.width, y: random() * FIELD.height, r: 120 + random() * 160, hue: random() < 0.5 ? 0 : 1 }));

  const ship = { x: STATION.x, y: STATION.y - 44, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: SHIP.fuelMax, hull: SHIP.hullMax, invulnerable: 0, thrusting: false, braking: false };
  const state = {
    seed, planets, asteroids, stars, nebulae,
    ship, particles: [], floaters: [], log: [],
    resources: { ICE: 0, ORE: 0, BIOMASS: 0, 'HELIUM-3': 0, XENOCRYSTAL: 0, AURUMITE: 0 },
    data: 0, surveyed: 0, elapsed: 0, timeLeft: MISSION_SECONDS,
    screen: SCREEN_TITLE, won: false, overReason: '',
    scan: null, target: null, docked: false, lowFuelWarned: false, halfWarned: false,
  };

  function stamp() {
    const t = Math.floor(state.elapsed);
    return `T+${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  }
  function addLog(text) {
    state.log.push({ t: stamp(), text });
    if (state.log.length > 40) state.log.shift();
    return EVENT_LOG;
  }
  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1.6 });
    if (state.floaters.length > 24) state.floaters.shift();
  }
  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const v = speed * (0.3 + random() * 0.7);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + random() * 0.5, maxLife: 1, size: 1.5 + random() * 2.5, color });
    }
    if (state.particles.length > 260) state.particles.splice(0, state.particles.length - 260);
  }

  function reset() {
    ship.x = STATION.x;
    ship.y = STATION.y - 44;
    ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2;
    ship.fuel = SHIP.fuelMax; ship.hull = SHIP.hullMax; ship.invulnerable = 0;
    for (const p of planets) { p.angle = PLANETS[p.index].angle; p.scanned = false; p.scanProgress = 0; }
    state.particles = []; state.floaters = []; state.log = [];
    for (const k of Object.keys(state.resources)) state.resources[k] = 0;
    state.data = 0; state.surveyed = 0; state.elapsed = 0; state.timeLeft = MISSION_SECONDS;
    state.screen = SCREEN_PLAY; state.won = false; state.overReason = '';
    state.scan = null; state.target = null; state.docked = false;
    state.lowFuelWarned = false; state.halfWarned = false;
    addLog(LOG_LINES.launch);
  }

  function finish(won, reason) {
    state.screen = SCREEN_OVER;
    state.won = won;
    state.overReason = reason;
    addLog(won ? LOG_LINES.complete : reason);
    return EVENT_OVER | EVENT_LOG;
  }

  function step(dt, input) {
    let events = 0;
    // On the title screen the system still turns, so the backdrop lives.
    if (state.screen === SCREEN_TITLE) {
      for (const p of planets) p.angle += p.speed * dt * 0.25;
      for (const a of asteroids) { a.angle += ASTEROIDS.speed * dt * 0.25; a.spin += a.spinSpeed * dt * 0.25; }
      state.elapsed += dt;
      return 0;
    }
    if (state.screen === SCREEN_OVER) {
      for (const p of planets) p.angle += p.speed * dt * 0.25;
      state.elapsed += dt;
      return 0;
    }

    state.elapsed += dt;
    state.timeLeft -= dt;
    const s = ship;
    s.invulnerable = Math.max(0, s.invulnerable - dt);

    // Steering and thrust.
    if (input.left) s.angle -= SHIP.turn * dt;
    if (input.right) s.angle += SHIP.turn * dt;
    s.thrusting = false;
    s.braking = false;
    if (input.thrust && s.fuel > 0) {
      s.vx += Math.cos(s.angle) * SHIP.thrust * dt;
      s.vy += Math.sin(s.angle) * SHIP.thrust * dt;
      s.fuel = Math.max(0, s.fuel - SHIP.fuelBurn * dt);
      s.thrusting = true;
      const bx = s.x - Math.cos(s.angle) * 12;
      const by = s.y - Math.sin(s.angle) * 12;
      state.particles.push({ x: bx, y: by, vx: -Math.cos(s.angle) * 90 + (random() - 0.5) * 30, vy: -Math.sin(s.angle) * 90 + (random() - 0.5) * 30, life: 0.35, maxLife: 0.35, size: 2 + random() * 2, color: '#ffb347' });
    }
    if (input.brake) {
      const f = Math.max(0, 1 - SHIP.brake * dt);
      s.vx *= f; s.vy *= f;
      s.braking = true;
    }

    // Gravity: the star, then each planet, all pulling the ship.
    let ax = 0; let ay = 0;
    const dxs = STAR.x - s.x; const dys = STAR.y - s.y;
    const ds = Math.hypot(dxs, dys);
    if (ds > STAR.radius + 8) {
      const pull = Math.min(GRAVITY.maxPull, GRAVITY.starMu / (ds * ds));
      ax += (dxs / ds) * pull; ay += (dys / ds) * pull;
    }
    const positions = planets.map((_, i) => planetPos(state, i));
    for (let i = 0; i < planets.length; i += 1) {
      const pp = positions[i];
      const dx = pp.x - s.x; const dy = pp.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d > planets[i].radius + 6) {
        const pull = Math.min(90, GRAVITY.planetMu / (d * d));
        ax += (dx / d) * pull; ay += (dy / d) * pull;
      }
    }
    s.vx += ax * dt; s.vy += ay * dt;

    // Drag and speed cap, then move.
    const dragF = Math.max(0, 1 - SHIP.drag * dt);
    s.vx *= dragF; s.vy *= dragF;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed > SHIP.maxSpeed) { s.vx *= SHIP.maxSpeed / speed; s.vy *= SHIP.maxSpeed / speed; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < 14) { s.x = 14; s.vx = Math.abs(s.vx) * 0.5; }
    if (s.x > FIELD.width - 14) { s.x = FIELD.width - 14; s.vx = -Math.abs(s.vx) * 0.5; }
    if (s.y < 14) { s.y = 14; s.vy = Math.abs(s.vy) * 0.5; }
    if (s.y > FIELD.height - 14) { s.y = FIELD.height - 14; s.vy = -Math.abs(s.vy) * 0.5; }

    // The star itself is deadly ground.
    if (ds < STAR.radius + s.radius) {
      s.hull = 0;
      events |= finish(false, LOG_LINES.stranded);
      return events;
    }

    // Planets drift on their orbits; asteroids too.
    for (const p of planets) p.angle += p.speed * dt;
    for (const a of asteroids) { a.angle += ASTEROIDS.speed * dt; a.spin += a.spinSpeed * dt; }

    // Asteroid collisions.
    for (const a of asteroids) {
      const axp = STAR.x + Math.cos(a.angle) * a.rx;
      const ayp = STAR.y + Math.sin(a.angle) * a.ry;
      if (s.invulnerable <= 0 && dist(s.x, s.y, axp, ayp) < a.size + SHIP.radius - 2) {
        s.hull = Math.max(0, s.hull - 12);
        s.invulnerable = 1.2;
        const push = Math.atan2(s.y - ayp, s.x - axp);
        s.vx += Math.cos(push) * 140; s.vy += Math.sin(push) * 140;
        burst(s.x, s.y, '#e5534b', 14, 130);
        events |= addLog(LOG_LINES.hullHit) | EVENT_HIT;
        if (s.hull <= 0) { events |= finish(false, LOG_LINES.stranded); return events; }
      }
    }

    // Docking at Meridian Station refuels and patches the hull.
    const dockD = dist(s.x, s.y, STATION.x, STATION.y);
    if (dockD < STATION.radius + 30 && speed < 70) {
      if (!state.docked && (s.fuel < 92 || s.hull < SHIP.hullMax)) {
        s.fuel = SHIP.fuelMax; s.hull = SHIP.hullMax;
        events |= addLog(LOG_LINES.refuel) | EVENT_REFUEL;
      }
      state.docked = true;
    } else {
      state.docked = false;
    }

    // Scanning: hold E near an unsurveyed world, nearly still, and the surveyor
    // does the rest. A ship screaming past too fast holds no scan — and merely
    // drifting into range with no key held scans nothing: scanning takes intent.
    let nearest = null; let nearestD = Infinity;
    for (let i = 0; i < planets.length; i += 1) {
      if (planets[i].scanned) continue;
      const d = dist(s.x, s.y, positions[i].x, positions[i].y) - planets[i].radius;
      if (d < nearestD) { nearestD = d; nearest = i; }
    }
    if (input.scanKey && nearest !== null && nearestD < SCAN.range && speed < SCAN.scanSpeed) {
      if (state.scan === null || state.scan.planet !== nearest) state.scan = { planet: nearest, progress: 0 };
      state.scan.progress += dt / SCAN.seconds;
      if (random() < dt * 20) {
        const pp = positions[nearest];
        burst(pp.x + (random() - 0.5) * planets[nearest].radius * 2, pp.y + (random() - 0.5) * planets[nearest].radius * 2, '#7ef0c1', 1, 20);
      }
      if (state.scan.progress >= 1) {
        const p = planets[nearest];
        const pp = positions[nearest];
        p.scanned = true;
        state.surveyed += 1;
        state.data += p.data;
        state.resources[p.resource] += p.units;
        addFloater(pp.x, pp.y - p.radius - 14, `+${p.data} DATA`, '#7ef0c1');
        burst(pp.x, pp.y, '#7ef0c1', 22, 110);
        events |= addLog(DISCOVERIES[p.name]) | EVENT_SCAN;
        if (p.anomaly) {
          state.data += SCAN.anomalyBonus;
          events |= addLog(ANOMALIES[p.name]) | EVENT_ANOMALY;
        }
        state.scan = null;
        if (state.surveyed === PLANETS.length) { events |= finish(true, LOG_LINES.complete); return events; }
        if (state.surveyed === 4 && !state.halfWarned) { state.halfWarned = true; events |= addLog(LOG_LINES.halfway); }
      }
    } else if (state.scan !== null) {
      state.scan.progress = Math.max(0, state.scan.progress - dt * 0.5);
      if (state.scan.progress === 0) state.scan = null;
    }

    // Low fuel warning, once per run.
    if (s.fuel < 25 && !state.lowFuelWarned) {
      state.lowFuelWarned = true;
      events |= addLog(LOG_LINES.lowFuel);
    }

    // Particles and floating texts age out.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.life -= dt; f.y -= 22 * dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }

    if (state.timeLeft <= 0) {
      events |= finish(false, LOG_LINES.timeUp);
      return events;
    }
    return events;
  }

  return { state, reset, step };
}
