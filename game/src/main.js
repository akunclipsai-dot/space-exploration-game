// Starlight Surveyor: boot and the one loop. A fixed 60 Hz simulation step
// with an accumulator, so the game plays the same on any display; rendering
// follows the canvas size. `?shot=start|play|deep|end&seed=N` stages one
// screenshot scene instead of starting the title screen.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_ANOMALY, EVENT_HIT, EVENT_OVER, EVENT_REFUEL, EVENT_SCAN, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createWorld, planetPos } from './world.js';

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const world = createWorld(seed);
const audio = createAudio();
let best = 0;
try { best = Number.parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch { best = 0; }
let shake = 0;

function saveBest() {
  if (world.state.data > best) {
    best = world.state.data;
    try { window.localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
  }
}

function handleAction(kind, point) {
  if (kind === 'mute') { audio.toggleMute(); return; }
  if (kind === 'restart') {
    if (world.state.screen !== SCREEN_TITLE) { world.reset(); audio.click(); }
    return;
  }
  if (kind === 'click' && point) {
    if (world.state.screen === SCREEN_TITLE) { world.reset(); audio.click(); return; }
    if (world.state.screen === SCREEN_OVER) { world.reset(); audio.click(); return; }
    // Clicking a planet marks it as the course target.
    let chosen = null; let chosenD = 46;
    for (let i = 0; i < world.state.planets.length; i += 1) {
      const pp = planetPos(world.state, i);
      const d = Math.hypot(pp.x - point.x, pp.y - point.y);
      if (d < chosenD) { chosenD = d; chosen = i; }
    }
    world.state.target = chosen;
    if (chosen !== null) audio.click();
    return;
  }
  if (kind === 'confirm') {
    if (world.state.screen === SCREEN_TITLE || world.state.screen === SCREEN_OVER) { world.reset(); audio.click(); }
  }
}

const input = createInput(canvas, handleAction);

function react(events) {
  if (events & EVENT_SCAN) { audio.discovery(); shake = Math.max(shake, 4); }
  if (events & EVENT_ANOMALY) { audio.discovery(); }
  if (events & EVENT_HIT) { audio.hit(); shake = 10; }
  if (events & EVENT_REFUEL) { audio.refuel(); }
  if (events & EVENT_OVER) { saveBest(); }
}

let screen = SCREEN_TITLE;
if (shot !== null) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  saveBest();
  render(ctx, world.state, { shake: 0, best });
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      const events = world.step(STEP, input);
      react(events);
    }
    shake = Math.max(0, shake - dt * 22);
    screen = world.state.screen;
    render(ctx, world.state, { shake, best });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
