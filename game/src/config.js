// Starlight Surveyor: every tuning number, colour and planet in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Mission length in seconds. */
export const MISSION_SECONDS = 300;

export const SHIP = {
  radius: 11,
  turn: 3.4, // radians per second
  thrust: 230, // px per second squared
  brake: 1.6, // velocity damping per second while braking
  drag: 0.10, // gentle drag per second, keeps top speed sane
  maxSpeed: 250,
  fuelBurn: 9, // fuel per second of thrust
  fuelMax: 100,
  hullMax: 100,
};

/** Gravity: the star and the planets bend every trajectory. */
export const GRAVITY = {
  starMu: 26000, // star pull strength (px^3 / s^2, tuned for play)
  starRadius: 46,
  planetMu: 2600, // each planet's pull
  maxPull: 260, // cap on gravitational acceleration
};

export const SCAN = {
  range: 48, // extra px beyond a planet's radius in which a scan holds
  seconds: 4, // channel time to finish a scan; the ship must hold nearly still
  scanSpeed: 90, // the scan only progresses while the ship is slower than this
  dataBase: 100, // DATA points per surveyed planet
  anomalyBonus: 50,
};

/** The Veridia system: seven worlds on wide elliptical orbits around the star,
// so the whole charted system fits one screen and every world stays visible. */
export const STAR = { x: 640, y: 360, radius: 44, name: 'VERIDIA' };

export const STATION = { x: 640, y: 648, radius: 16, name: 'MERIDIAN STATION' };

export const PLANETS = [
  { name: 'Thalassa', rx: 150, ry: 96, angle: 2.4, speed: 0.055, radius: 17, color: '#3f9be0', dark: '#1d5f96', resource: 'ICE', units: 12, data: 100, kind: 'ocean' },
  { name: 'Ferrum', rx: 230, ry: 140, angle: 5.1, speed: 0.042, radius: 15, color: '#d97b4a', dark: '#8a4526', resource: 'ORE', units: 14, data: 100, kind: 'desert' },
  { name: 'Viridis', rx: 310, ry: 186, angle: 0.6, speed: 0.033, radius: 19, color: '#58c96b', dark: '#2c7a3a', resource: 'BIOMASS', units: 10, data: 100, kind: 'jungle' },
  { name: 'Cinder', rx: 390, ry: 226, angle: 3.8, speed: 0.027, radius: 16, color: '#e04a2f', dark: '#7d1f10', resource: 'ORE', units: 18, data: 120, kind: 'volcanic', anomaly: 'Magma vents pulse in a slow rhythm — something below is breathing.' },
  { name: 'Glacies', rx: 468, ry: 264, angle: 1.5, speed: 0.022, radius: 22, color: '#a8d8f0', dark: '#5d8fb0', resource: 'HELIUM-3', units: 9, data: 120, kind: 'ice', ring: true },
  { name: 'Umbra', rx: 542, ry: 300, angle: 4.6, speed: 0.018, radius: 15, color: '#9a6ee0', dark: '#4e2f86', resource: 'XENOCRYSTAL', units: 7, data: 140, kind: 'dark', anomaly: 'A crystal spire hums at a frequency no instrument can name.' },
  { name: 'Aurum', rx: 600, ry: 322, angle: 0.2, speed: 0.014, radius: 18, color: '#f2c94c', dark: '#9c7a1a', resource: 'AURUMITE', units: 6, data: 160, kind: 'golden', anomaly: 'Veins of aurumite glow like a second sunrise under the ice.' },
];

export const ASTEROIDS = { count: 14, rx: 428, ry: 246, spread: 14, sizeMin: 7, sizeMax: 15, speed: 0.05 };

export const PALETTE = {
  backdrop: '#05070f',
  nebulaA: '#1b2a52',
  nebulaB: '#3a1f4d',
  panel: 'rgba(10, 16, 32, 0.82)',
  panelEdge: '#2c3d63',
  text: '#eef1f5',
  muted: '#8b93a3',
  accent: '#ffd166',
  cyan: '#4fc3f7',
  fuel: '#58c96b',
  danger: '#e5534b',
  scan: '#7ef0c1',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey score is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-surveyor.best';
