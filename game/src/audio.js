// Every sound is synthesised in the browser with WebAudio: no audio files,
// no network, nothing to download. M mutes.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (ctx === null) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, seconds, type, gain) {
    if (muted) return;
    const c = ensure();
    if (c === null) return;
    try {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain || 0.08, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + seconds);
      osc.connect(g).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + seconds);
    } catch { /* sound is decoration; never break the game */ }
  }
  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    click() { tone(660, 0.06, 'square', 0.04); },
    scanTick() { tone(1180, 0.05, 'sine', 0.03); },
    discovery() { tone(523, 0.14, 'sine', 0.09); setTimeout(() => tone(784, 0.2, 'sine', 0.09), 110); setTimeout(() => tone(1046, 0.28, 'sine', 0.07), 230); },
    hit() { tone(110, 0.22, 'sawtooth', 0.12); },
    refuel() { tone(392, 0.12, 'triangle', 0.07); setTimeout(() => tone(587, 0.16, 'triangle', 0.07), 120); },
  };
}
