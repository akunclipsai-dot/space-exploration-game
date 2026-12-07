// Starlight Surveyor: all the painting, drawn by hand on canvas. Nothing here
// knows the rules; it only reads the world's state and shows it. Every frame is
// meant to read at a glance when shrunk: the ship, the planets, the fuel and
// the survey log are all visible at once.
import { FIELD, FONT, MISSION_SECONDS, PALETTE, PLANETS, SCAN, STAR, STATION } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, planetPos } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, label, value) {
  // Label left of the bar and value right of it, both on the dark panel, so
  // neither ever sits on the coloured fill.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x - 48, y + h / 2 + 0.5);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2, 3); ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w + 52, y + h / 2 + 0.5);
  ctx.textAlign = 'left';
}

function drawPlanet(ctx, world, index, time) {
  const p = world.planets[index];
  const pos = planetPos(world, index);
  // Orbit ring.
  ctx.strokeStyle = 'rgba(140, 160, 210, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(STAR.x, STAR.y, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.stroke();
  // Glow for scanned worlds, target ring for the chosen one.
  if (world.target === index) {
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(pos.x, pos.y, p.radius + SCAN.range, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (p.scanned) {
    ctx.strokeStyle = 'rgba(126, 240, 193, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(pos.x, pos.y, p.radius + 5, 0, Math.PI * 2); ctx.stroke();
  }
  if (p.ring) {
    ctx.strokeStyle = 'rgba(200, 220, 240, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y, p.radius + 9, (p.radius + 9) * 0.32, -0.4, 0, Math.PI * 2); ctx.stroke();
  }
  const g = ctx.createRadialGradient(pos.x - p.radius * 0.35, pos.y - p.radius * 0.35, p.radius * 0.1, pos.x, pos.y, p.radius);
  g.addColorStop(0, p.color);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(pos.x, pos.y, p.radius, 0, Math.PI * 2); ctx.fill();
  // Surface markings, seeded per world so each keeps its own face.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (const s of p.spots) {
    ctx.beginPath();
    ctx.arc(pos.x + Math.cos(s.a) * p.radius * s.d, pos.y + Math.sin(s.a) * p.radius * s.d, p.radius * s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.kind === 'volcanic') {
    ctx.fillStyle = 'rgba(255, 190, 80, 0.85)';
    for (const s of p.spots.slice(0, 2)) {
      ctx.beginPath();
      ctx.arc(pos.x + Math.cos(s.a) * p.radius * s.d, pos.y + Math.sin(s.a) * p.radius * s.d, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Night side, away from the star.
  const toStar = Math.atan2(STAR.y - pos.y, STAR.x - pos.x);
  ctx.fillStyle = 'rgba(2, 4, 10, 0.28)';
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, p.radius, toStar + Math.PI / 2, toStar + (Math.PI * 3) / 2);
  ctx.fill();
  // Name and state. On the title screen the system is only a backdrop, so no
  // label may sit behind the title text. In play, each label is clamped by its
  // own measured text width, not by a fixed margin: a long resource line such
  // as "XENOCRYSTAL · 140 DATA" is far wider than a planet name, and a fixed
  // 72 px margin let its tail run off the canvas. The clamp also keeps labels
  // clear of the HUD panels, which are painted later and would otherwise cover
  // a label's tail (that is what clipped Umbra in the deep screenshot: the
  // label itself was inside the canvas, but the survey-log panel covers
  // x >= 968, y 10–363).
  if (world.screen !== SCREEN_TITLE) {
    const nameText = p.scanned ? `✓ ${p.name}` : p.name;
    const subText = p.scanned ? 'SURVEYED' : `${p.resource} · ${p.data} DATA`;
    ctx.font = `600 13px ${FONT}`;
    const nameW = ctx.measureText(nameText).width;
    ctx.font = `11px ${FONT}`;
    const subW = ctx.measureText(subText).width;
    const half = Math.max(nameW, subW) / 2 + 10;
    let lx = Math.max(half, Math.min(FIELD.width - half, pos.x));
    if (world.screen === SCREEN_PLAY) {
      // Vertical spans of the two label lines, for the panel-overlap test.
      const nameTop = pos.y - p.radius - 6 - 13; const nameBot = pos.y - p.radius - 6;
      const subTop = pos.y + p.radius + 15 - 11; const subBot = pos.y + p.radius + 15;
      const overlaps = (top, bot, y0, y1) => bot > y0 && top < y1;
      const nearRightPanel = overlaps(nameTop, nameBot, 10, 206) || overlaps(subTop, subBot, 10, 206)
        || overlaps(nameTop, nameBot, 214, 363) || overlaps(subTop, subBot, 214, 363);
      const nearLeftPanel = overlaps(nameTop, nameBot, 10, 96) || overlaps(subTop, subBot, 10, 96)
        || overlaps(nameTop, nameBot, 104, 144) || overlaps(subTop, subBot, 104, 144)
        || overlaps(nameTop, nameBot, 152, 270) || overlaps(subTop, subBot, 152, 270);
      if (nearRightPanel && lx + half > 968 - 8) lx = Math.max(half, 968 - 8 - half);
      if (nearLeftPanel && lx - half < 312 + 8) lx = Math.min(FIELD.width - half, 312 + 8 + half);
    }
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = p.scanned ? '#7ef0c1' : PALETTE.text;
    ctx.fillText(nameText, lx, pos.y - p.radius - 6);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(subText, lx, pos.y + p.radius + 15);
  }
}

function drawShip(ctx, world, time) {
  const s = world.ship;
  const blink = s.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  if (blink) ctx.globalAlpha = 0.35;
  // Engine flame.
  if (s.thrusting) {
    const len = 16 + Math.random() * 10;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-10, -5); ctx.lineTo(-10 - len, 0); ctx.lineTo(-10, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(-10, -3); ctx.lineTo(-10 - len * 0.55, 0); ctx.lineTo(-10, 3); ctx.closePath(); ctx.fill();
  }
  // Hull: a dart silhouette you know at a glance.
  ctx.fillStyle = '#dfe7f2';
  ctx.beginPath();
  ctx.moveTo(15, 0); ctx.lineTo(-9, -8); ctx.lineTo(-5, 0); ctx.lineTo(-9, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath(); ctx.arc(4, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-11, -2, 3, 4);
  ctx.restore();
  // Scan progress ring around the ship.
  if (world.scan !== null) {
    const frac = world.scan.progress;
    ctx.strokeStyle = 'rgba(126, 240, 193, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(s.x, s.y, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#7ef0c1';
    ctx.beginPath(); ctx.arc(s.x, s.y, 26, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#7ef0c1';
    ctx.fillText('SCANNING…', s.x, s.y - 30);
  }
}

function drawHud(ctx, world) {
  const s = world.ship;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 12, 10, 300, 86, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1;
  roundRect(ctx, 12, 10, 300, 86, 8); ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText('KESTREL  ·  VERIDIA SURVEY', 22, 18);
  bar(ctx, 70, 38, 170, 12, s.fuel / 100, s.fuel < 25 ? PALETTE.danger : PALETTE.fuel, 'FUEL', `${Math.ceil(s.fuel)}`);
  bar(ctx, 70, 54, 170, 12, s.hull / 100, s.hull < 35 ? PALETTE.danger : '#4fc3f7', 'HULL', `${Math.ceil(s.hull)}`);
  const mm = Math.max(0, Math.floor(world.timeLeft / 60));
  const ss = Math.max(0, Math.floor(world.timeLeft % 60));
  bar(ctx, 70, 70, 170, 12, world.timeLeft / MISSION_SECONDS, world.timeLeft < 60 ? PALETTE.danger : PALETTE.accent, 'TIME', `${mm}:${String(ss).padStart(2, '0')}`);
  // DATA score, big and proud.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 12, 104, 150, 40, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; roundRect(ctx, 12, 104, 150, 40, 8); ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(`${world.data} DATA`, 22, 114);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.fillText(`${world.surveyed} / 7 worlds charted`, 22, 132);
  // Resources.
  const entries = Object.entries(world.resources);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 12, 152, 150, 18 + entries.length * 16, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; roundRect(ctx, 12, 152, 150, 18 + entries.length * 16, 8); ctx.stroke();
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('CARGO', 22, 160);
  entries.forEach(([name, n], i) => {
    ctx.fillStyle = n > 0 ? PALETTE.text : PALETTE.muted;
    ctx.fillText(`${name}`, 22, 176 + i * 16);
    ctx.textAlign = 'right';
    ctx.fillText(`${n}`, 152, 176 + i * 16);
    ctx.textAlign = 'left';
  });
  // Survey log, right side.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, FIELD.width - 312, 10, 300, 196, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; roundRect(ctx, FIELD.width - 312, 10, 300, 196, 8); ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText('SURVEY LOG', FIELD.width - 300, 18);
  ctx.font = `11px ${FONT}`;
  const lines = world.log.slice(-7);
  lines.forEach((entry, i) => {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(entry.t, FIELD.width - 300, 40 + i * 20);
    ctx.fillStyle = PALETTE.text;
    const text = entry.text.length > 38 ? entry.text.slice(0, 38) + '…' : entry.text;
    ctx.fillText(text, FIELD.width - 252, 40 + i * 20);
  });
  // Planet checklist under the log.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, FIELD.width - 312, 214, 300, 30 + PLANETS.length * 17, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; roundRect(ctx, FIELD.width - 312, 214, 300, 30 + PLANETS.length * 17, 8); ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('WORLDS', FIELD.width - 300, 222);
  PLANETS.forEach((p, i) => {
    const done = world.planets[i].scanned;
    ctx.fillStyle = done ? '#7ef0c1' : PALETTE.text;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`${done ? '✓' : '○'} ${p.name}`, FIELD.width - 300, 238 + i * 17);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(p.resource, FIELD.width - 22, 238 + i * 17);
    ctx.textAlign = 'left';
  });
  // Controls hint.
  ctx.fillStyle = 'rgba(5, 7, 15, 0.6)';
  roundRect(ctx, 12, FIELD.height - 30, 560, 20, 6); ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.fillText('WASD / arrows — fly   ·   S — brake   ·   click a planet — set course   ·   hold E to scan   ·   M — mute', 20, FIELD.height - 23);
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `700 54px ${FONT}`;
  ctx.fillText('STARLIGHT SURVEYOR', FIELD.width / 2, 210);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Chart all seven worlds of Veridia before the clock runs out.', FIELD.width / 2, 252);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Thrust burns fuel. Gravity bends every course. A scan takes time —', FIELD.width / 2, 286);
  ctx.fillText('hold E close and nearly still, and the log will remember what you found.', FIELD.width / 2, 308);
  ctx.fillStyle = '#7ef0c1';
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText('Press ENTER or click to launch the Kestrel', FIELD.width / 2, 360);
  if (best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT}`;
    ctx.fillText(`Best survey so far: ${best} DATA`, FIELD.width / 2, 392);
  }
  ctx.textAlign = 'left';
}

function drawOver(ctx, world, best) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = world.won ? '#7ef0c1' : PALETTE.accent;
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText(world.won ? 'SURVEY COMPLETE' : 'MISSION ENDED', FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `19px ${FONT}`;
  ctx.fillText(world.won
    ? 'All seven worlds of Veridia charted. Meridian will sing of this.'
    : world.overReason, FIELD.width / 2, 292);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(`${world.data} DATA  ·  ${world.surveyed} / 7 worlds`, FIELD.width / 2, 340);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  const cargo = Object.entries(world.resources).filter(([, n]) => n > 0).map(([k, n]) => `${k} ${n}`).join('  ·  ');
  ctx.fillText(cargo || 'Cargo hold empty.', FIELD.width / 2, 372);
  if (world.data > best) {
    ctx.fillStyle = '#7ef0c1';
    ctx.fillText('A new best survey!', FIELD.width / 2, 404);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText('Press R to fly again', FIELD.width / 2, 448);
  ctx.textAlign = 'left';
}

export function render(ctx, world, view) {
  const time = world.elapsed;
  ctx.save();
  if (view.shake > 0.2) ctx.translate((Math.random() - 0.5) * view.shake, (Math.random() - 0.5) * view.shake);
  // Deep space.
  const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  bg.addColorStop(0, '#070b1a');
  bg.addColorStop(1, PALETTE.backdrop);
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  // Nebulae.
  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.hue === 0 ? 'rgba(27, 42, 82, 0.5)' : 'rgba(58, 31, 77, 0.45)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
  }
  // Parallax starfield, drifting with the ship.
  const px = (world.ship.x - FIELD.width / 2) * 0.02;
  const py = (world.ship.y - FIELD.height / 2) * 0.02;
  for (const st of world.stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * 2 + st.tw);
    ctx.globalAlpha = twinkle * (0.5 + st.layer * 0.2);
    ctx.fillStyle = '#dfe8ff';
    const ox = (st.x - px * (st.layer + 1) + FIELD.width) % FIELD.width;
    const oy = (st.y - py * (st.layer + 1) + FIELD.height) % FIELD.height;
    ctx.beginPath(); ctx.arc(ox, oy, st.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The star.
  const sg = ctx.createRadialGradient(STAR.x, STAR.y, 0, STAR.x, STAR.y, STAR.radius * 2.6);
  sg.addColorStop(0, 'rgba(255, 214, 120, 0.55)');
  sg.addColorStop(0.4, 'rgba(255, 150, 60, 0.18)');
  sg.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(STAR.x, STAR.y, STAR.radius * 2.6, 0, Math.PI * 2); ctx.fill();
  const starG = ctx.createRadialGradient(STAR.x - 12, STAR.y - 12, 4, STAR.x, STAR.y, STAR.radius);
  starG.addColorStop(0, '#fff3c4');
  starG.addColorStop(0.6, '#ffb347');
  starG.addColorStop(1, '#e07b2a');
  ctx.fillStyle = starG;
  ctx.beginPath(); ctx.arc(STAR.x, STAR.y, STAR.radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  if (world.screen !== SCREEN_TITLE) ctx.fillText(STAR.name, STAR.x, STAR.y - STAR.radius - 8);
  ctx.textBaseline = 'alphabetic';
  // Home station.
  ctx.strokeStyle = '#8b93a3';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(STATION.x, STATION.y, STATION.radius, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath(); ctx.arc(STATION.x, STATION.y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = Math.floor(time * 2) % 2 === 0 ? '#ffd166' : '#8a6d1f';
  ctx.beginPath(); ctx.arc(STATION.x + STATION.radius, STATION.y - STATION.radius, 2.5, 0, Math.PI * 2); ctx.fill();
  if (world.screen !== SCREEN_TITLE) {
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('MERIDIAN', STATION.x, STATION.y + STATION.radius + 16);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('dock to refuel', STATION.x, STATION.y + STATION.radius + 30);
  }
  // Asteroids.
  for (const a of world.asteroids) {
    const ax = STAR.x + Math.cos(a.angle) * a.rx;
    const ay = STAR.y + Math.sin(a.angle) * a.ry;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a.spin);
    ctx.fillStyle = '#6d7688';
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const ang = (i / 7) * Math.PI * 2;
      const r = a.size * (0.75 + 0.25 * Math.sin(a.seed * 20 + i * 2.3));
      if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Planets, near to far.
  for (let i = 0; i < world.planets.length; i += 1) drawPlanet(ctx, world, i, time);
  // Course line to the chosen target.
  if (world.target !== null && world.screen === SCREEN_PLAY) {
    const tp = planetPos(world, world.target);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(world.ship.x, world.ship.y); ctx.lineTo(tp.x, tp.y); ctx.stroke();
    ctx.setLineDash([]);
  }
  drawShip(ctx, world, time);
  // Particles.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Floating score texts.
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  if (world.screen === SCREEN_PLAY) drawHud(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world, view.best);
  if (world.screen === SCREEN_OVER) drawOver(ctx, world, view.best);
  ctx.restore();
}
