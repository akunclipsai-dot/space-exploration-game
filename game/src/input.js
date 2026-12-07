// Keyboard and mouse, read the same way on every keyboard layout: physical
// key codes, not letters. Clicking a planet marks it as the navigation target;
// clicking anywhere else clears it.
import { FIELD } from './config.js';

export function createInput(canvas, onTarget) {
  const keys = new Set();
  const state = { left: false, right: false, thrust: false, brake: false, scanKey: false };

  function sync() {
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.thrust = keys.has('ArrowUp') || keys.has('KeyW');
    state.brake = keys.has('ArrowDown') || keys.has('KeyS');
    state.scanKey = keys.has('KeyE');
  }

  function onKeyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    sync();
    if (event.code === 'Enter' || event.code === 'Space') onTarget('confirm');
    if (event.code === 'KeyR') onTarget('restart');
    if (event.code === 'KeyM') onTarget('mute');
  }
  function onKeyUp(event) {
    keys.delete(event.code);
    sync();
  }
  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    const y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
    onTarget('click', { x, y });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);
  return state;
}
