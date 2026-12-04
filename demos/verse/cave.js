/* =========================================================
   Echo — the illustrated cave (canvas). One correct rhyme = one step deeper.
   Zones: sea entrance, bat cave, ore tunnel, mineshaft, secret gem cave,
   stalactite hall, magma pools, lost ruins, the core.
   Each rhyme is carved into the wall in that zone's style.
   ========================================================= */
(function () {
'use strict';
const STEP = 150, PER = 3, ENT = 720;
const Y = (n) => 60 + n * STEP;
const ZONES = [
  { id: 'entrance', name: 'Sea cave entrance', bg: ['#0b1c26', '#0b1c26'], rock: '#3a4a52', rim: '#5d7380', frac: 0.18, dark: 0.15 },
  { id: 'bats', name: 'Bat cave', bg: ['#1f2f38', '#17232b'], rock: '#2b3b45', rim: '#3d5361', frac: 0.17, dark: 0.32 },
  { id: 'ore', name: 'Ore tunnel', bg: ['#16161e', '#101017'], rock: '#1e1e29', rim: '#2b2b38', frac: 0.22, dark: 0.62 },
  { id: 'mine', name: 'The mineshaft', bg: ['#2a1d12', '#1f150c'], rock: '#33241a', rim: '#4c3622', frac: 0.27, dark: 0.5 },
  { id: 'gems', name: 'Secret gem cave', bg: ['#251346', '#1a0d33'], rock: '#2a1650', rim: '#5a33a6', frac: 0.07, dark: 0.3 },
  { id: 'stal', name: 'Stalactite hall', bg: ['#0f2836', '#0b1f2b'], rock: '#173a4b', rim: '#2f6075', frac: 0.1, dark: 0.38 },
  { id: 'magma', name: 'Magma pools', bg: ['#2f0f08', '#3d1206'], rock: '#2e0f09', rim: '#7a2a10', frac: 0.1, dark: 0.25 },
  { id: 'ruins', name: 'Lost ruins', bg: ['#132219', '#0f1b14'], rock: '#1c3124', rim: '#2e5038', frac: 0.13, dark: 0.45 },
  { id: 'core', name: 'The Core', bg: ['#140b2b', '#0d0720'], rock: '#1b1342', rim: '#3d2c96', frac: 0.12, dark: 0.3 },
];
const zoneIndexOfStep = (n) => n <= 0 ? 0 : Math.min(ZONES.length - 1, Math.ceil(n / PER));
const zoneTop = (k) => k === 0 ? -1e9 : Y(PER * (k - 1) + 1) - STEP / 2;
const zoneAtY = (y) => { let k = 0; for (let i = 1; i < ZONES.length; i++) if (y >= zoneTop(i)) k = i; return k; };
const metres = (n) => n * 12;

const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let cv, ctx, W = 0, H = 0, dpr = 1, camY = -600, camTarget = -600, step = 0, t0 = performance.now(), last = t0;
let cut = null, cut0 = null, focus = 0.52, words = [], decor = [], rings = [], parts = [], danger = 0, flash = 0, shake = 0, burstFx = null, mode = 'ready';

/* ---------- walls ---------- */
function fracAt(y) {
  const k = zoneAtY(y); let f = ZONES[k].frac;
  if (k < ZONES.length - 1) { const b = zoneTop(k + 1), d = b - y; if (d < 90) f = f + (ZONES[k + 1].frac - f) * (1 - d / 90) * 0.5; }
  if (k > 0) { const b = zoneTop(k), d = y - b; if (d < 90) f = f + (ZONES[k - 1].frac - f) * (1 - d / 90) * 0.5; }
  return f;
}
const noise = (y, s) => Math.sin(y * 0.012 + s) * 0.022 + Math.sin(y * 0.037 + s * 2.3) * 0.012 + Math.sin(y * 0.11 + s * 5.1) * 0.005;
const CW = () => Math.min(W, 860), OX = () => (W - CW()) / 2, AX = (f) => OX() + CW() * f;
const wallX = (side, y) => side < 0 ? AX(fracAt(y) + noise(y, 1.3)) : AX(1 - fracAt(y) - noise(y, 4.7));

/* ---------- decor ---------- */
function build() {
  const R = rng(7331); decor = [];
  const add = (o) => decor.push(o);
  const range = (k) => [zoneTop(k), k === ZONES.length - 1 ? Y(70) : zoneTop(k + 1)];
  const side = () => (R() < 0.5 ? -1 : 1);
  // bats
  { const [a, b] = range(1); for (let i = 0; i < 7; i++) add({ t: 'bat', y: a + R() * (b - a), x: 0.3 + R() * 0.4, r: 30 + R() * 50, sp: 0.6 + R() * 0.8, ph: R() * 6 });
    for (let i = 0; i < 6; i++) { const s = side(); add({ t: 'hangbat', side: s, y: a + R() * (b - a), ph: R() * 6 }); }
    for (let i = 0; i < 9; i++) add({ t: 'drip', side: side(), y: a + R() * (b - a), ph: R() * 3, len: 60 + R() * 80 });
    for (let i = 0; i < 10; i++) add({ t: 'spike', side: side(), y: a + R() * (b - a), len: 14 + R() * 26 }); }
  // ore tunnel
  { const [a, b] = range(2); const C = ['#ffcf4a', '#e2803a', '#cbbfb0', '#46e3a6', '#9ff0ff', '#ff5d7a'];
    for (let i = 0; i < 26; i++) add({ t: 'ore', side: side(), y: a + R() * (b - a), c: C[Math.floor(R() * C.length)], n: 3 + Math.floor(R() * 4), seed: R() * 1e6, d: 6 + R() * 30 });
    for (let i = 0; i < 3; i++) add({ t: 'torch', side: i % 2 ? 1 : -1, y: a + (i + 0.6) * (b - a) / 3.2, ph: R() * 9 }); }
  // mineshaft
  { const [a, b] = range(3);
    for (let y = a + 40; y < b - 10; y += 115) add({ t: 'beam', y });
    add({ t: 'ladder', side: -1, y0: a + 10, y1: b - 30 });
    for (let i = 0; i < 3; i++) add({ t: 'lantern', x: 0.38 + R() * 0.24, y: a + 70 + i * (b - a - 120) / 3, ph: R() * 6 });
    add({ t: 'cart', side: 1, y: a + (b - a) * 0.55 });
    add({ t: 'crack', y: b - 4 }); }
  // gem cave
  { const [a, b] = range(4); const G = ['#b26bff', '#4ff0ff', '#ff6fd8', '#5cff9d', '#ffd36b', '#6f8bff'];
    for (let i = 0; i < 30; i++) add({ t: 'crystal', side: side(), y: a + R() * (b - a), c: G[Math.floor(R() * G.length)], s: 0.6 + R() * 1.1, ang: (R() - 0.5) * 0.9, ph: R() * 6, d: R() * 26 });
    for (let i = 0; i < 6; i++) add({ t: 'bigcrystal', x: 0.2 + R() * 0.6, y: a + R() * (b - a), c: G[Math.floor(R() * G.length)], s: 0.7 + R() * 0.6, ph: R() * 6 }); }
  // stalactites
  { const [a, b] = range(5);
    for (let i = 0; i < 14; i++) add({ t: 'stalac', side: side(), y: a + R() * (b - a), len: 50 + R() * 110, w: 14 + R() * 22, reach: R() * 0.7 });
    for (let i = 0; i < 8; i++) add({ t: 'stalag', side: side(), y: a + R() * (b - a), len: 30 + R() * 60, w: 14 + R() * 18 });
    for (let i = 0; i < 7; i++) add({ t: 'drip', side: side(), y: a + R() * (b - a), ph: R() * 3, len: 80 + R() * 90, blue: true });
    add({ t: 'pool', y: b - 40 }); }
  // magma
  { const [a, b] = range(6);
    add({ t: 'danger', side: -1, y: a + 50 });
    for (let i = 0; i < 3; i++) add({ t: 'lava', side: i % 2 ? 1 : -1, y: a + 150 + i * (b - a - 230) / 3, w: 70 + R() * 50, ph: R() * 6 });
    add({ t: 'lavafall', side: 1, y0: a + 20, y1: a + 190 });
    add({ t: 'lavalake', y: b - 34 }); }
  // ruins
  { const [a, b] = range(7);
    for (let i = 0; i < 6; i++) add({ t: 'pillar', side: i % 2 ? 1 : -1, y: a + 50 + i * (b - a - 80) / 6, h: 90 + R() * 50 });
    for (let i = 0; i < 12; i++) add({ t: 'rune', side: side(), y: a + R() * (b - a), g: Math.floor(R() * 6), ph: R() * 6 }); }
  // core
  { const [a] = range(8); add({ t: 'core', y: a + 260 });
    for (let i = 0; i < 24; i++) add({ t: 'crystal', side: side(), y: a + R() * 1600, c: ['#9d8bff', '#6fe7ff', '#ffffff'][i % 3], s: 0.5 + R() * 0.9, ang: (R() - 0.5) * 0.8, ph: R() * 6, d: R() * 20 }); }
}

/* ---------- drawing helpers ---------- */
const sy = (y) => y - camY;
function glow(x, y, r, color, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

function drawSky(t) {
  const top = sy(-ENT - 400), hz = sy(-ENT + 290);
  if (hz < 0) return;
  const g = ctx.createLinearGradient(0, top, 0, hz);
  g.addColorStop(0, '#5fb4f5'); g.addColorStop(0.65, '#a9d8f5'); g.addColorStop(1, '#ffe2b8');
  ctx.fillStyle = g; ctx.fillRect(0, Math.min(0, top), W, hz - Math.min(0, top));
  glow(W * 0.74, sy(-ENT + 200), 120, '#fff3c4', 0.9);
  ctx.fillStyle = '#fff8dc'; ctx.beginPath(); ctx.arc(W * 0.74, sy(-ENT + 200), 26, 0, 7); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 4; i++) { const cx = ((i * 0.31 + t * 0.006) % 1.3 - 0.15) * W, cy = sy(-ENT + 70 + i * 38); ctx.beginPath(); ctx.ellipse(cx, cy, 46, 12, 0, 0, 7); ctx.ellipse(cx + 26, cy - 8, 30, 12, 0, 0, 7); ctx.ellipse(cx - 24, cy - 4, 24, 9, 0, 0, 7); ctx.fill(); }
  // distant sea
  const sg = ctx.createLinearGradient(0, hz, 0, sy(-60));
  sg.addColorStop(0, '#3aa6d6'); sg.addColorStop(1, '#0d5b85');
  ctx.fillStyle = sg; ctx.fillRect(0, hz, W, sy(0) - hz);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) { const yy = hz + 8 + i * i * 6; ctx.beginPath(); for (let x = 0; x <= W; x += 12) ctx.lineTo(x, yy + Math.sin(x * 0.05 + t * 1.6 + i) * (1 + i * 0.4)); ctx.stroke(); }
}
function drawCliff(t) {
  const top = sy(-ENT + 250); if (top > H) return;
  const mouthTop = sy(-ENT * 0.58), base = sy(40);
  const xl = AX(ZONES[1].frac + noise(0, 1.3)), xr = AX(1 - ZONES[1].frac - noise(0, 4.7));
  ctx.save();
  // the dark inside of the mouth
  const ig = ctx.createLinearGradient(0, mouthTop, 0, base);
  ig.addColorStop(0, '#05090c'); ig.addColorStop(1, '#16232b');
  ctx.fillStyle = ig; ctx.beginPath(); ctx.moveTo(xl, base); ctx.lineTo(xl, mouthTop + (xr - xl) * 0.45);
  ctx.bezierCurveTo(xl, mouthTop - 10, xr, mouthTop - 10, xr, mouthTop + (xr - xl) * 0.45); ctx.lineTo(xr, base); ctx.closePath(); ctx.fill();
  // daylight spilling in at the bottom of the mouth
  glow(W / 2, base - 20, (xr - xl) * 0.5, '#7fc8e6', 0.25);
  const g = ctx.createLinearGradient(0, top, 0, base);
  g.addColorStop(0, '#6c7c80'); g.addColorStop(0.4, '#48565c'); g.addColorStop(1, '#2a353b');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, base);
  ctx.lineTo(0, top + 30);
  for (let x = 0; x <= W; x += W / 12) ctx.lineTo(x, top + Math.sin(x * 0.03) * 14 + (Math.abs(x - W / 2) < W * 0.2 ? -8 : 10));
  ctx.lineTo(W, base);
  // cut the mouth (arch)
  ctx.lineTo(xr, base);
  ctx.lineTo(xr, mouthTop + (xr - xl) * 0.45);
  ctx.bezierCurveTo(xr, mouthTop - 10, xl, mouthTop - 10, xl, mouthTop + (xr - xl) * 0.45);
  ctx.lineTo(xl, base); ctx.closePath(); ctx.fill();
  // grass cap
  ctx.fillStyle = '#4f8f5a'; ctx.beginPath(); ctx.moveTo(0, top + 30);
  for (let x = 0; x <= W; x += W / 12) ctx.lineTo(x, top + Math.sin(x * 0.03) * 14 + (Math.abs(x - W / 2) < W * 0.2 ? -8 : 10));
  for (let x = W; x >= 0; x -= W / 12) ctx.lineTo(x, top + 12 + Math.sin(x * 0.03) * 14 + (Math.abs(x - W / 2) < W * 0.2 ? -8 : 10));
  ctx.fill();
  // rock strata
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) { const yy = top + i * (base - top) / 6; ctx.beginPath(); ctx.moveTo(0, yy); ctx.quadraticCurveTo(W * 0.1, yy + 10, xl - 4, yy + 4); ctx.moveTo(xr + 4, yy + 6); ctx.quadraticCurveTo(W * 0.9, yy - 6, W, yy); ctx.stroke(); }
  // mouth rim light
  ctx.strokeStyle = 'rgba(255,240,210,.25)'; ctx.lineWidth = 3; ctx.beginPath();
  ctx.moveTo(xl, base); ctx.lineTo(xl, mouthTop + (xr - xl) * 0.45); ctx.bezierCurveTo(xl, mouthTop - 10, xr, mouthTop - 10, xr, mouthTop + (xr - xl) * 0.45); ctx.lineTo(xr, base); ctx.stroke();
  ctx.restore();
  // sea washing into the mouth
  for (let i = 0; i < 4; i++) {
    const yy = sy(-70 + i * 22);
    if (sy(70) < yy) continue;
    ctx.fillStyle = i === 0 ? 'rgba(26,132,176,.9)' : `rgba(${14 + i * 4},${95 - i * 14},${130 - i * 18},.9)`;
    ctx.beginPath(); ctx.moveTo(0, H + 400);
    for (let x = 0; x <= W; x += 10) ctx.lineTo(x, yy + Math.sin(x * 0.035 + t * (1.4 + i * 0.3) + i * 2) * 6 + Math.sin(x * 0.09 - t * 2) * 2);
    ctx.lineTo(W, sy(70)); ctx.lineTo(0, sy(70)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 - i * 0.12) + ')'; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= W; x += 10) ctx.lineTo(x, yy + Math.sin(x * 0.035 + t * (1.4 + i * 0.3) + i * 2) * 6 + Math.sin(x * 0.09 - t * 2) * 2);
    ctx.stroke();
  }
  const fg = ctx.createLinearGradient(0, sy(70), 0, sy(220)); fg.addColorStop(0, 'rgba(14,60,86,.85)'); fg.addColorStop(1, 'rgba(14,60,86,0)');
  ctx.fillStyle = fg; ctx.fillRect(0, sy(70), W, sy(220) - sy(70));
}
function drawBackground() {
  // vertical gradient through zone colours
  const top = camY, bot = camY + H;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  for (let i = 0; i <= 6; i++) {
    const y = top + (bot - top) * i / 6, k = zoneAtY(y), z = ZONES[k];
    const zt = zoneTop(k), zb = k < ZONES.length - 1 ? zoneTop(k + 1) : zt + 2000;
    const f = clamp((y - zt) / (zb - zt), 0, 1);
    let c = mix(z.bg[0], z.bg[1], f);
    if (k < ZONES.length - 1 && zb - y < 120) c = mix(z.bg[1], ZONES[k + 1].bg[0], 1 - (zb - y) / 120);
    g.addColorStop(i / 6, c);
  }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // distant back-wall blobs (parallax)
  const R = rng(99); ctx.fillStyle = 'rgba(0,0,0,.16)';
  for (let i = 0; i < 60; i++) { const y = -200 + i * 140, py = y - camY * 0.6 + (camY * 0.6 - camY) * 0; const yy = y - camY * 0.55; if (yy < -150 || yy > H + 150 || yy < sy(60)) { R(); R(); continue; } const x = R() * W, r = 40 + R() * 90; ctx.beginPath(); ctx.ellipse(x, yy, r, r * 0.6, 0, 0, 7); ctx.fill(); }
}
function drawWalls() {
  const step = 8, y0 = Math.max(camY - 20, 0), y1 = camY + H + 20; if (y1 <= y0) return;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s < 0 ? 0 : W, sy(y0));
    for (let y = y0; y <= y1; y += step) ctx.lineTo(wallX(s, y), sy(y));
    ctx.lineTo(s < 0 ? 0 : W, sy(y1)); ctx.closePath();
    const k = zoneAtY(camY + H / 2), z = ZONES[k], edge = wallX(s, camY + H / 2);
    const g = ctx.createLinearGradient(s < 0 ? 0 : W, 0, edge, 0);
    g.addColorStop(0, mix(z.rock, '#000000', 0.75)); g.addColorStop(0.7, mix(z.rock, '#000000', 0.25)); g.addColorStop(1, z.rock);
    ctx.fillStyle = g; ctx.fill();
    // rock texture: strata and cracks
    ctx.save(); ctx.clip();
    const R2 = rng(s < 0 ? 11 : 23);
    for (let i = 0; i < 220; i++) {
      const y = i * 70 + R2() * 40, len = 30 + R2() * 90, d = 10 + R2() * 120, a = R2(); const yy = sy(y);
      if (yy < -60 || yy > H + 60) continue;
      const x = wallX(s, y) + s * d;
      ctx.strokeStyle = a < 0.5 ? 'rgba(0,0,0,.28)' : 'rgba(255,255,255,.07)'; ctx.lineWidth = a < 0.5 ? 2 : 1.5;
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.quadraticCurveTo(x + s * len * 0.5, yy + (R2() - 0.5) * 30, x + s * len, yy + (R2() - 0.5) * 20); ctx.stroke();
    }
    ctx.restore();
    // rim
    ctx.beginPath(); for (let y = y0; y <= y1; y += step) { const k2 = zoneAtY(y); ctx.strokeStyle = ZONES[k2].rim; ctx.lineTo(wallX(s, y), sy(y)); }
    ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); for (let y = y0; y <= y1; y += step) ctx.lineTo(wallX(s, y) - s * 7, sy(y));
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 6; ctx.stroke();
  }
  // pebbles on walls
  const R = rng(5);
  for (let i = 0; i < 400; i++) {
    const y = 20 + i * 38, s = R() < 0.5 ? -1 : 1, d = 6 + R() * 40, r = 2 + R() * 5; const yy = sy(y);
    if (yy < -20 || yy > H + 20) continue;
    const x = wallX(s, y) + s * d; ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.beginPath(); ctx.ellipse(x, yy, r * 1.4, r, 0, 0, 7); ctx.fill();
  }
}
function drawBat(x, y, t, sc = 1) {
  const f = Math.sin(t * 14) * 0.9;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.fillStyle = '#0a0d10';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 10, -8 - f * 8, s * 20, -2 - f * 10); ctx.quadraticCurveTo(s * 15, 2, s * 12, 3 - f * 2); ctx.quadraticCurveTo(s * 7, 1, 0, 3); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(0, 1, 4, 5, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-3, -3); ctx.lineTo(-2, -7); ctx.lineTo(0, -4); ctx.lineTo(2, -7); ctx.lineTo(3, -3); ctx.fill();
  ctx.fillStyle = '#ff5a5a'; ctx.fillRect(-2, -1, 1.2, 1.2); ctx.fillRect(1, -1, 1.2, 1.2);
  ctx.restore();
}
function drawTorch(x, y, t, s) {
  ctx.save(); ctx.strokeStyle = '#5a3b1e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - s * 4, y + 22); ctx.lineTo(x + s * 4, y); ctx.stroke();
  const fl = Math.sin(t * 17) * 2 + Math.sin(t * 29) * 1.5;
  ctx.fillStyle = '#ff7a1f'; ctx.beginPath(); ctx.ellipse(x + s * 4, y - 8, 6, 12 + fl, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.ellipse(x + s * 4, y - 5, 3, 6 + fl * 0.5, 0, 0, 7); ctx.fill();
  ctx.restore();
}
function drawCrystal(x, y, s, ang, c, tw) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  const g = ctx.createLinearGradient(-10, 0, 10, -40);
  g.addColorStop(0, rgba(c, 0.95)); g.addColorStop(0.6, mix(c, '#ffffff', 0.45)); g.addColorStop(1, '#ffffff');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-9, -26); ctx.lineTo(0, -42); ctx.lineTo(9, -26); ctx.lineTo(8, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -42); ctx.moveTo(-9, -26); ctx.lineTo(9, -26); ctx.stroke();
  ctx.restore();
  if (tw > 0.85) { ctx.save(); ctx.translate(x + Math.sin(ang) * 30 * s, y - 34 * s); ctx.fillStyle = '#fff'; const r = (tw - 0.85) * 40; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.2, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.2, 0); ctx.closePath(); ctx.moveTo(-r, 0); ctx.lineTo(0, r * 0.2); ctx.lineTo(r, 0); ctx.lineTo(0, -r * 0.2); ctx.fill(); ctx.restore(); }
}
const lights = [];
function drawDecor(t) {
  lights.length = 0;
  for (const d of decor) {
    const yy = sy(d.y ?? d.y0);
    if (d.t === 'ladder') { if (sy(d.y1) < -50 || sy(d.y0) > H + 50) continue; }
    else if (d.t !== 'core' && (yy < -260 || yy > H + 260)) continue;
    switch (d.t) {
      case 'bat': drawBat(AX(d.x) + Math.cos(t * d.sp + d.ph) * d.r * 1.6, yy + Math.sin(t * d.sp * 1.7 + d.ph) * d.r * 0.5, t + d.ph, 1.1); break;
      case 'hangbat': { const x = wallX(d.side, d.y) - d.side * 6; ctx.save(); ctx.translate(x, yy); ctx.rotate(Math.sin(t + d.ph) * 0.08); ctx.fillStyle = '#07090b'; ctx.beginPath(); ctx.ellipse(0, 9, 5, 9, 0, 0, 7); ctx.fill(); ctx.fillRect(-1, 0, 2, 3); ctx.restore(); break; }
      case 'spike': { const x = wallX(d.side, d.y); ctx.fillStyle = ZONES[1].rock; ctx.beginPath(); ctx.moveTo(x, yy - 6); ctx.lineTo(x - d.side * d.len, yy + 2); ctx.lineTo(x, yy + 8); ctx.fill(); break; }
      case 'drip': { const x = wallX(d.side, d.y) - d.side * 18, p = ((t * 0.9 + d.ph) % 3) / 3; ctx.fillStyle = d.blue ? 'rgba(140,225,255,.85)' : 'rgba(170,210,230,.7)'; ctx.beginPath(); ctx.ellipse(x, yy + p * d.len, 2, 3.4, 0, 0, 7); ctx.fill(); if (p > 0.92) { ctx.strokeStyle = 'rgba(170,220,255,.5)'; ctx.beginPath(); ctx.ellipse(x, yy + d.len + 3, (p - 0.92) * 120, 2, 0, 0, 7); ctx.stroke(); } break; }
      case 'ore': { const x = wallX(d.side, d.y) + d.side * d.d; const R = rng(d.seed);
        for (let i = 0; i < d.n; i++) { const ox = x + (R() - 0.5) * 22, oy = yy + (R() - 0.5) * 16, r = 3 + R() * 4; ctx.fillStyle = d.c; ctx.beginPath(); ctx.moveTo(ox - r, oy); ctx.lineTo(ox - r * 0.3, oy - r); ctx.lineTo(ox + r, oy - r * 0.4); ctx.lineTo(ox + r * 0.6, oy + r); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(ox - 1, oy - r * 0.6, 1.5, 1.5); }
        if (Math.sin(t * 2 + d.seed) > 0.96) lights.push([x, yy, 18, d.c, 0.8]); lights.push([x, yy, 16, d.c, 0.22]); break; }
      case 'torch': { const x = wallX(d.side, d.y) - d.side * 6; drawTorch(x, yy, t + d.ph, -d.side); lights.push([x - d.side * 4, yy - 8, 120 + Math.sin(t * 13 + d.ph) * 6, '#ff9a3c', 0.55]); break; }
      case 'beam': { const xl = wallX(-1, d.y) - 10, xr = wallX(1, d.y) + 10; const g = ctx.createLinearGradient(0, yy - 8, 0, yy + 8); g.addColorStop(0, '#8a5d33'); g.addColorStop(1, '#4e321a'); ctx.fillStyle = g; ctx.fillRect(xl, yy - 8, xr - xl, 16); ctx.fillStyle = '#2d1c0e'; ctx.fillRect(xl, yy + 6, xr - xl, 2);
        for (const x of [xl + 14, xr - 18]) { ctx.fillStyle = '#6e4826'; ctx.fillRect(x, yy - 8, 8, 120); ctx.fillStyle = '#c9c9c9'; ctx.fillRect(x + 3, yy - 3, 2, 2); } break; }
      case 'ladder': { const x = wallX(-1, (d.y0 + d.y1) / 2) + 22; ctx.strokeStyle = '#7a542c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, sy(d.y0)); ctx.lineTo(x, sy(d.y1)); ctx.moveTo(x + 18, sy(d.y0)); ctx.lineTo(x + 18, sy(d.y1)); ctx.stroke(); ctx.lineWidth = 2.5; for (let y = d.y0 + 10; y < d.y1; y += 16) { ctx.beginPath(); ctx.moveTo(x, sy(y)); ctx.lineTo(x + 18, sy(y)); ctx.stroke(); } break; }
      case 'lantern': { const x = AX(d.x) + Math.sin(t * 1.3 + d.ph) * 4; ctx.strokeStyle = 'rgba(200,180,140,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(AX(d.x), yy - 60); ctx.lineTo(x, yy - 10); ctx.stroke(); ctx.fillStyle = '#3a2a18'; ctx.fillRect(x - 7, yy - 12, 14, 4); ctx.fillStyle = '#ffd58a'; roundRect(x - 6, yy - 8, 12, 16, 3); ctx.fill(); ctx.fillStyle = '#3a2a18'; ctx.fillRect(x - 7, yy + 8, 14, 3); lights.push([x, yy, 90, '#ffc062', 0.5]); break; }
      case 'cart': { const x = wallX(1, d.y); ctx.fillStyle = '#3b2a1a'; ctx.fillRect(x - 90, yy + 16, 90, 8); ctx.fillStyle = '#5b5f66'; ctx.beginPath(); ctx.moveTo(x - 80, yy - 14); ctx.lineTo(x - 20, yy - 14); ctx.lineTo(x - 26, yy + 10); ctx.lineTo(x - 74, yy + 10); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#7b8088'; ctx.fillRect(x - 82, yy - 17, 64, 4);
        ['#ffcf4a', '#9ff0ff', '#e2803a', '#ffcf4a'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x - 68 + i * 13, yy - 18, 5, 0, 7); ctx.fill(); });
        ctx.fillStyle = '#222'; for (const wx of [x - 66, x - 34]) { ctx.beginPath(); ctx.arc(wx, yy + 13, 5, 0, 7); ctx.fill(); } break; }
      case 'crack': { const xl = wallX(-1, d.y), xr = wallX(1, d.y), R = rng(42); const open = step >= PER * 3 + 1;
        lights.push([W / 2, yy, open ? 260 : 150 + Math.sin(t * 3) * 20, '#b26bff', open ? 0.75 : 0.5]);
        ctx.strokeStyle = open ? '#f1dcff' : '#d9b8ff'; ctx.lineWidth = open ? 6 : 3; ctx.beginPath(); ctx.moveTo(xl, yy);
        for (let x = xl; x < xr; x += 14) ctx.lineTo(x, yy + (R() - 0.5) * 16); ctx.lineTo(xr, yy); ctx.stroke(); break; }
      case 'crystal': { const x = wallX(d.side, d.y) + d.side * d.d; const tw = (Math.sin(t * 1.7 + d.ph) + 1) / 2; drawCrystal(x, yy, d.s, d.ang + (d.side < 0 ? 0.6 : -0.6), d.c, tw); lights.push([x, yy - 20 * d.s, 60 * d.s, d.c, 0.35 + tw * 0.15]); break; }
      case 'bigcrystal': { const x = AX(d.x), tw = (Math.sin(t * 1.2 + d.ph) + 1) / 2; ctx.globalAlpha = 0.5; drawCrystal(x, yy, d.s * 1.8, 0, d.c, tw); drawCrystal(x - 14 * d.s, yy, d.s * 1.2, -0.4, d.c, 0); drawCrystal(x + 14 * d.s, yy, d.s * 1.3, 0.4, d.c, 0); ctx.globalAlpha = 1; lights.push([x, yy - 30, 120 * d.s, d.c, 0.25 + tw * 0.1]); break; }
      case 'stalac': { const x0 = wallX(d.side, d.y), x = x0 - d.side * (8 + d.reach * 50); const g = ctx.createLinearGradient(0, yy, 0, yy + d.len); g.addColorStop(0, '#2c5568'); g.addColorStop(1, '#a8e3f2'); ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x0, yy - 10); ctx.lineTo(x - d.w / 2, yy); ctx.lineTo(x, yy + d.len); ctx.lineTo(x + d.w / 2, yy); ctx.lineTo(x0, yy + 10); ctx.closePath(); ctx.fill(); lights.push([x, yy + d.len, 26, '#9fe8ff', 0.18]); break; }
      case 'stalag': { const x = wallX(d.side, d.y) - d.side * 20; const g = ctx.createLinearGradient(0, yy, 0, yy - d.len); g.addColorStop(0, '#163846'); g.addColorStop(1, '#79c4d8'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - d.w / 2, yy); ctx.lineTo(x, yy - d.len); ctx.lineTo(x + d.w / 2, yy); ctx.closePath(); ctx.fill(); break; }
      case 'pool': { const xl = wallX(-1, d.y), xr = wallX(1, d.y); const g = ctx.createLinearGradient(0, yy - 20, 0, yy + 30); g.addColorStop(0, 'rgba(90,200,240,.75)'); g.addColorStop(1, 'rgba(10,60,90,.9)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse((xl + xr) / 2, yy, (xr - xl) / 2, 26, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(220,250,255,.5)'; ctx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const r = ((t * 22 + i * 40) % 120); ctx.globalAlpha = 1 - r / 120; ctx.beginPath(); ctx.ellipse((xl + xr) / 2, yy, r, r * 0.18, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; lights.push([(xl + xr) / 2, yy, 160, '#5fd0ff', 0.3]); break; }
      case 'lava': drawLavaPool(wallX(d.side, d.y) - d.side * d.w * 0.75, yy, d.w, d.w * 0.34, t, d.ph, d.y); break;
      case 'lavalake': { const xl = wallX(-1, d.y), xr = wallX(1, d.y); drawLavaPool((xl + xr) / 2, yy, (xr - xl) / 2 + 10, 46, t, 1.7, d.y); break; }
      case 'lavafall': drawLavaFall(wallX(d.side, (d.y0 + d.y1) / 2) - d.side * 26, sy(d.y0), sy(d.y1), t); break;
      case 'danger': { const x = wallX(-1, d.y) + 44; ctx.fillStyle = '#4a3220'; ctx.fillRect(x - 2.5, yy - 6, 5, 62);
        ctx.fillStyle = '#ffd400'; ctx.beginPath(); ctx.moveTo(x, yy - 46); ctx.lineTo(x + 28, yy + 2); ctx.lineTo(x - 28, yy + 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.fillStyle = '#111'; ctx.fillRect(x - 2.5, yy - 30, 5, 18); ctx.beginPath(); ctx.arc(x, yy - 6, 3, 0, 7); ctx.fill();
        ctx.fillStyle = '#c21d1d'; roundRect(x - 34, yy + 10, 68, 18, 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 10px Unbounded, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('DANGER', x, yy + 19.5); break; }
      case 'pillar': { const x = wallX(d.side, d.y) - d.side * 30; ctx.fillStyle = '#3d4d40'; ctx.fillRect(x - 12, yy - d.h / 2, 24, d.h); ctx.fillStyle = '#56695a'; ctx.fillRect(x - 17, yy - d.h / 2 - 8, 34, 10); ctx.fillRect(x - 17, yy + d.h / 2 - 2, 34, 10);
        ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 6, yy - d.h / 2 + 4); ctx.lineTo(x + i * 6, yy + d.h / 2 - 4); ctx.stroke(); }
        ctx.strokeStyle = '#3f8f4f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 12, yy - d.h / 2); ctx.bezierCurveTo(x + 10, yy - d.h / 4, x - 14, yy, x + 8, yy + d.h / 3); ctx.stroke(); break; }
      case 'rune': { const x = wallX(d.side, d.y) + d.side * 22, a = 0.5 + Math.sin(t * 2 + d.ph) * 0.4; ctx.strokeStyle = `rgba(125,255,176,${a})`; ctx.lineWidth = 2.2; ctx.beginPath();
        const G = [[[-6, -8, 6, 8], [6, -8, -6, 8]], [[0, -9, 0, 9], [-7, -3, 7, -3]], [[-7, 8, 0, -9], [0, -9, 7, 8], [-4, 2, 4, 2]], [[-6, -8, 6, -8], [6, -8, -6, 8], [-6, 8, 6, 8]], [[-7, 0, 7, 0], [0, -9, 0, 9], [-5, -6, 5, 6]], [[-6, -8, -6, 8], [-6, 0, 6, -8], [-6, 0, 6, 8]]][d.g];
        for (const [a1, b1, a2, b2] of G) { ctx.moveTo(x + a1, yy + b1); ctx.lineTo(x + a2, yy + b2); } ctx.stroke(); lights.push([x, yy, 34, '#7dffb0', a * 0.35]); break; }
      case 'core': drawCore(W / 2, sy(Math.max(d.y, camY + H * 0.6)), t); break;
    }
  }
}


/* keep floating words off the danger sign */
function sideFor(i, y) {
  let side = i % 2 ? 1 : -1;
  const d = decor.find((o) => o.t === 'danger');
  if (d && side < 0 && Math.abs(y - side * 18 - (d.y - 10)) < 80) side = 1;
  return side;
}
/* lava: a crusted, bubbling pool in a rock rim */
function blob(x, y, rx, ry, seed, wob) {
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, r = 1 + Math.sin(a * 3 + seed) * wob + Math.sin(a * 5 + seed * 2) * wob * 0.5; const px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath();
}
function drawLavaPool(x, y, rx, ry, t, ph, wy) {
  // rock rim
  blob(x, y + 4, rx + 14, ry + 9, ph, 0.08); ctx.fillStyle = '#1a0806'; ctx.fill();
  blob(x, y + 2, rx + 7, ry + 5, ph + 1, 0.07); ctx.fillStyle = '#3a130b'; ctx.fill();
  // molten surface
  ctx.save(); blob(x, y, rx, ry, ph + 2, 0.06); ctx.clip();
  const g = ctx.createRadialGradient(x, y, 2, x, y, rx); g.addColorStop(0, '#fff5b0'); g.addColorStop(0.3, '#ffc23a'); g.addColorStop(0.7, '#ff6a14'); g.addColorStop(1, '#b3230b');
  ctx.fillStyle = g; ctx.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, ry * 2 + 4);
  // flowing streaks
  ctx.strokeStyle = 'rgba(255,240,170,.55)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) { const yy = y - ry + (i + 0.5) * ry * 2 / 6; ctx.beginPath(); for (let k = 0; k <= 16; k++) { const xx = x - rx + k * rx * 2 / 16; ctx.lineTo(xx, yy + Math.sin(xx * 0.06 + t * 1.3 + i * 1.7 + ph) * 2.2); } ctx.stroke(); }
  // drifting dark crust plates with glowing cracks
  for (let i = 0; i < 6; i++) {
    const cx = x + (((i * 0.37 + t * 0.03 + ph * 0.1) % 1) * 2 - 1) * rx * 0.85, cy = y + Math.sin(i * 2.1 + ph) * ry * 0.5, s = 0.18 + (i % 3) * 0.06;
    blob(cx, cy, rx * s, ry * s * 1.4, i * 3.3 + ph, 0.25); ctx.fillStyle = 'rgba(40,10,6,.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,150,40,.85)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // bubbles that swell and pop
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.55 + i * 0.21 + ph) % 1, bx = x + Math.sin(i * 2.7 + ph * 3) * rx * 0.6, by = y + Math.cos(i * 1.9 + ph) * ry * 0.4, r = 2 + p * 9;
    if (p < 0.85) { const bg = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.4, 0.5, bx, by, r); bg.addColorStop(0, '#fffbe0'); bg.addColorStop(0.6, '#ffb52e'); bg.addColorStop(1, 'rgba(230,80,20,.9)'); ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(bx, by - r * 0.3, r, r * 0.75, 0, 0, 7); ctx.fill(); }
    else { ctx.strokeStyle = `rgba(255,230,140,${(1 - p) * 6})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(bx, by, r * 1.4, r * 0.5, 0, 0, 7); ctx.stroke(); if (Math.random() < 0.3) parts.push({ x: bx, y: wy + (by - y), vx: (Math.random() - 0.5) * 70, vy: -70 - Math.random() * 60, g: 300, life: 0.8, c: '#ffcf5a', r: 1.5 + Math.random() * 1.5 }); }
  }
  ctx.restore();
  // rim highlight, heat haze and light
  blob(x, y, rx, ry, ph + 2, 0.06); ctx.strokeStyle = 'rgba(255,120,40,.7)'; ctx.lineWidth = 2; ctx.stroke();
  lights.push([x, y, rx * 2.4, '#ff6a1f', 0.55]); lights.push([x, y - ry * 2, rx * 1.4, '#ffb347', 0.18 + Math.sin(t * 3 + ph) * 0.05]);
  if (Math.random() < 0.15) parts.push({ x: x + (Math.random() - 0.5) * rx * 1.6, y: wy, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 50, life: 1.6, c: Math.random() < 0.5 ? '#ffb347' : '#ff5a1f', r: 1.5 + Math.random() * 1.5 });
}
function drawLavaFall(x, y0, y1, t) {
  if (y1 < -50 || y0 > H + 50) return;
  const g = ctx.createLinearGradient(x - 9, 0, x + 9, 0); g.addColorStop(0, '#b3230b'); g.addColorStop(0.5, '#ffd25a'); g.addColorStop(1, '#b3230b');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 6, y0); ctx.quadraticCurveTo(x - 12, (y0 + y1) / 2, x - 9, y1); ctx.lineTo(x + 9, y1); ctx.quadraticCurveTo(x + 12, (y0 + y1) / 2, x + 6, y0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,250,200,.7)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) { const p = ((t * 0.9 + i / 5) % 1), yy = y0 + p * (y1 - y0); ctx.beginPath(); ctx.moveTo(x - 4, yy); ctx.lineTo(x + 3, yy + 12); ctx.stroke(); }
  lights.push([x, (y0 + y1) / 2, 110, '#ff7a2a', 0.45]); lights.push([x, y1, 70, '#ffd25a', 0.4]);
  if (Math.random() < 0.3) parts.push({ x: x + (Math.random() - 0.5) * 16, y: y1 + camY, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 40, g: 260, life: 0.9, c: '#ffcf5a', r: 1.5 + Math.random() });
}
/* the Core: a floating, rotating crystal heart that powers the cave */
function drawCore(x, y, t) {
  if (y < -500 || y > H + 500) return;
  const beat = 1 + Math.sin(t * 2.2) * 0.04 + Math.max(0, Math.sin(t * 2.2 * 2)) * 0.03;
  const R = Math.min(84, Math.max(52, W * 0.075)) * beat, fy = y + Math.sin(t * 0.9) * 8;
  // light column and aura
  const col = ctx.createLinearGradient(x - 70, 0, x + 70, 0); col.addColorStop(0, 'rgba(150,120,255,0)'); col.addColorStop(0.5, 'rgba(190,170,255,.16)'); col.addColorStop(1, 'rgba(150,120,255,0)');
  ctx.fillStyle = col; ctx.fillRect(x - 70, fy - 900, 140, 1800);
  lights.push([x, fy, 420, '#7b5cff', 0.42]); lights.push([x, fy, 240, '#5fe1ff', 0.22 + Math.sin(t * 1.3) * 0.06]); lights.push([x, fy, 130, '#ffffff', 0.25]);
  // energy arcs to the walls
  const k = Math.floor(t * 3);
  for (let a = 0; a < 2; a++) {
    const R2 = rng(k * 7 + a), side = R2() < 0.5 ? -1 : 1, ty = fy + (R2() - 0.5) * 260, tx = wallX(side, ty + camY);
    if (R2() < 0.55) continue;
    ctx.strokeStyle = `rgba(200,190,255,${0.35 + R2() * 0.4})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + side * R * 0.6, fy);
    for (let i = 1; i <= 8; i++) { const f = i / 8; ctx.lineTo(x + side * R * 0.6 + (tx - x - side * R * 0.6) * f, fy + (ty - fy) * f + (R2() - 0.5) * 30 * (1 - Math.abs(f - 0.5))); }
    ctx.stroke(); lights.push([tx, ty, 50, '#b9a8ff', 0.4]);
  }
  // orbit rings (back halves)
  const rings = [[R * 2.1, 0.32, 0.5, '#9d8bff'], [R * 2.7, 0.22, -0.35, '#5fe1ff'], [R * 1.6, 0.55, 0.8, '#ff8ff0']];
  const ring = (rr, tilt, sp, c, front) => {
    ctx.save(); ctx.translate(x, fy); ctx.rotate(tilt); ctx.strokeStyle = rgba(c, 0.55); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * 0.28, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 4; i++) { const a = t * sp + i * Math.PI / 2, s = Math.sin(a); if ((s > 0) !== front) continue; ctx.fillStyle = '#fff'; ctx.shadowColor = c; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(Math.cos(a) * rr, s * rr * 0.28, 2.6, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
    ctx.restore();
  };
  for (const r of rings) ring(r[0], r[1], r[2], r[3], false);
  // orbiting rock shards
  for (let i = 0; i < 7; i++) { const a = t * 0.35 + i * 0.9, rr = R * (2.3 + (i % 3) * 0.35), sx = x + Math.cos(a) * rr, sy2 = fy + Math.sin(a) * rr * 0.35 - 10, sc = 0.7 + 0.3 * Math.sin(a);
    ctx.save(); ctx.translate(sx, sy2); ctx.rotate(a * 1.7); ctx.scale(sc, sc); ctx.fillStyle = '#231a4a'; ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(-2, -10); ctx.lineTo(9, -3); ctx.lineTo(6, 7); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#a996ff'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore(); }
  // the crystal heart: a rotating faceted gem
  const top = [x, fy - R * 1.45], bot = [x, fy + R * 1.25], ringV = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + t * 0.6; ringV.push([x + Math.cos(a) * R, fy - R * 0.15 + Math.sin(a) * R * 0.22, Math.sin(a)]); }
  const faces = [];
  for (let i = 0; i < 6; i++) { const a = ringV[i], b = ringV[(i + 1) % 6], z = (a[2] + b[2]) / 2; faces.push([top, a, b, z, 1]); faces.push([bot, a, b, z, 0]); }
  faces.sort((p, q) => p[3] - q[3]);
  for (const [p0, a, b, z, up] of faces) {
    const light = (z + 1) / 2 * (up ? 1 : 0.75);
    ctx.fillStyle = mix('#2a1580', up ? '#e8e0ff' : '#9fdcff', Math.min(1, light));
    ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = `rgba(255,255,255,${0.15 + light * 0.45})`; ctx.lineWidth = 1; ctx.stroke();
  }
  // inner heart
  const hg = ctx.createRadialGradient(x, fy - R * 0.1, 0, x, fy - R * 0.1, R * 0.6); hg.addColorStop(0, `rgba(255,255,255,${0.75 + Math.sin(t * 4.4) * 0.2})`); hg.addColorStop(0.5, 'rgba(200,180,255,.35)'); hg.addColorStop(1, 'rgba(150,120,255,0)');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, fy - R * 0.1, R * 0.6, 0, 7); ctx.fill();
  for (const r of rings) ring(r[0], r[1], r[2], r[3], true);
  // rune circle
  ctx.save(); ctx.translate(x, fy); ctx.rotate(-t * 0.15); ctx.strokeStyle = 'rgba(220,210,255,.45)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.beginPath(); ctx.moveTo(R * 3.2, -5); ctx.lineTo(R * 3.2 + 6, 0); ctx.lineTo(R * 3.2, 5); if (i % 2) { ctx.moveTo(R * 3.2 - 4, 0); ctx.lineTo(R * 3.2 + 10, 0); } ctx.stroke(); }
  ctx.restore();
  // motes drawn upward into the core
  if (Math.random() < 0.6) { const a = Math.random() * Math.PI * 2, d = R * 4; parts.push({ x: x + Math.cos(a) * d, y: fy + camY + Math.sin(a) * d * 0.5, vx: -Math.cos(a) * d * 0.8, vy: -Math.sin(a) * d * 0.4, life: 1.2, c: Math.random() < 0.5 ? '#c9b8ff' : '#7fe8ff', r: 1.2 + Math.random() * 1.2 }); }
}

/* ---------- carved rhymes ---------- */
const STYLE = {
  entrance: { bg: 'rgba(255,255,255,.12)', bd: 'rgba(255,255,255,.6)', tx: '#ffffff', gl: '#bfe8ff' },
  bats: { bg: 'rgba(230,240,255,.07)', bd: 'rgba(230,240,255,.55)', tx: '#eef5ff', gl: '#cfe0ff', dash: true },
  ore: { bg: 'rgba(40,28,6,.75)', bd: '#d9a43a', tx: '#ffd36b', gl: '#ffbf3a' },
  mine: { bg: '#7a5330', bd: '#3d2712', tx: '#fff1d6', gl: '#ffc062', wood: true },
  gems: { bg: 'rgba(178,107,255,.28)', bd: '#e3c6ff', tx: '#ffffff', gl: '#c78bff' },
  stal: { bg: 'rgba(110,210,250,.14)', bd: '#9fe8ff', tx: '#e3fbff', gl: '#7fdcff' },
  magma: { bg: 'rgba(24,8,6,.9)', bd: '#ff7a2f', tx: '#ffd7b8', gl: '#ff6a1f' },
  ruins: { bg: 'rgba(40,62,46,.85)', bd: '#7dffb0', tx: '#dcffe9', gl: '#7dffb0' },
  core: { bg: 'rgba(150,120,255,.22)', bd: '#d7ccff', tx: '#ffffff', gl: '#a996ff' },
};
const TYPEC = { perfect: '#4d6bff', long: '#a46bff', mosaic: '#19d3c5', near: '#ffa630', accent: '#ffa630' };
function drawWords(now) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const w of words) {
    const y = sy(w.y); if (y < -60 || y > H + 60) continue;
    const z = ZONES[zoneIndexOfStep(w.step)], st = STYLE[z.id];
    const age = (now - w.born) / 1000, p = clamp(age / 0.55, 0, 1), e = 1 - Math.pow(1 - p, 3);
    ctx.font = `700 ${W < 520 ? 14 : 17}px Unbounded, sans-serif`;
    const label = w.text.toUpperCase(), tw = Math.min(ctx.measureText(label).width, W * 0.42), bw = tw + 32, bh = W < 520 ? 32 : 36;
    const wall = wallX(w.side, w.y), x = w.side < 0 ? Math.max(wall + bw / 2 + 8, bw / 2 + 8) : Math.min(wall - bw / 2 - 8, W - bw / 2 - 8);
    w.sx = x; w.bw = bw; w.st = st;
    let fy = 0, fr = 0, fa = 1;
    if (w.fall) { const ft = (now - w.fall) / 1000; fy = 420 * ft * ft; fr = w.side * ft * 1.6; fa = Math.max(0, 1 - ft / 1.3); }
    ctx.save(); ctx.translate(x, y + fy); ctx.rotate(fr); ctx.globalAlpha = fa; const sc = 1.5 - 0.5 * e; ctx.scale(sc, sc); ctx.globalAlpha = e * fa;
    ctx.rotate(w.rot);
    ctx.shadowColor = st.gl; ctx.shadowBlur = 14 + (1 - e) * 30;
    roundRect(-bw / 2, -bh / 2, bw, bh, st.wood ? 4 : 9); ctx.fillStyle = st.bg; ctx.fill();
    ctx.shadowBlur = 0; ctx.lineWidth = 1.6; ctx.strokeStyle = st.bd; if (st.dash) ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([]);
    if (st.wood) { ctx.fillStyle = '#c9c9c9'; ctx.fillRect(-bw / 2 + 5, -2, 2.5, 2.5); ctx.fillRect(bw / 2 - 7.5, -2, 2.5, 2.5); ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.moveTo(-bw / 2 + 2, 7); ctx.lineTo(bw / 2 - 2, 7); ctx.stroke(); }
    ctx.fillStyle = TYPEC[w.type] || '#fff'; ctx.beginPath(); ctx.arc(-bw / 2 + 11, 0, 3.5, 0, 7); ctx.fill();
    ctx.fillStyle = st.tx; ctx.shadowColor = st.gl; ctx.shadowBlur = 8; ctx.fillText(label, 5, 1, tw); ctx.shadowBlur = 0;
    if (w.mult > 1) { ctx.fillStyle = '#ffcf3f'; roundRect(bw / 2 - 12, -bh / 2 - 9, 26, 16, 8); ctx.fill(); ctx.fillStyle = '#111'; ctx.font = '800 10px Unbounded, sans-serif'; ctx.fillText('×' + w.mult, bw / 2 + 1, -bh / 2 - 1); }
    ctx.restore();
    if (age < 1.2 && !w.fall) lights.push([x, y, 90 * (1 - age / 1.2) + 30, st.gl, 0.5 * (1 - age / 1.2)]);
  }
}

/* ---------- frame ---------- */
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000;
  if (cut) { const p = Math.max(0, Math.min(1, (now - cut.t0) / cut.dur)), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; camY = cut.from + (cut.to - cut.from) * e; camTarget = camY; if (p >= 1) { cut = null; if (cut0) { const f = cut0; cut0 = null; f(); } } }
  else camY += (camTarget - camY) * Math.min(1, dt * 2.6);
  const shx = shake > 0 ? (Math.random() - 0.5) * shake : 0; shake = Math.max(0, shake - dt * 30);
  ctx.setTransform(dpr, 0, 0, dpr, shx * dpr, 0);
  drawBackground(); drawSky(t); drawWalls(); drawCliff(t); drawDecor(t); drawWords(now);
  // darkness: deeper zones are darker; a dying fuse closes the light in
  const k = zoneAtY(camY + H / 2), dk = ZONES[k].dark + danger * 0.45;
  const g = ctx.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * (0.25 - danger * 0.12), W / 2, H * 0.5, Math.max(W, H) * 0.75);
  g.addColorStop(0, `rgba(0,0,0,${dk * 0.25})`); g.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, dk + 0.2)})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (danger > 0.01) { ctx.fillStyle = `rgba(255,40,70,${danger * 0.12 * (0.6 + Math.sin(t * 8) * 0.4)})`; ctx.fillRect(0, 0, W, H); }
  // lights pierce the dark
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, c, a] of lights) if (y > -r && y < H + r) glow(x, y, r, c, a);
  // rings (echo) and particles
  for (const r of rings) { r.t += dt; const p = r.t / r.d; if (p >= 1 || p <= 0) continue; ctx.strokeStyle = rgba(r.c, (1 - p) * 0.7); ctx.lineWidth = 3 * (1 - p) + 0.5; ctx.beginPath(); ctx.ellipse(r.x, sy(r.y), r.r * p + 6, (r.r * p + 6) * 0.6, 0, 0, 7); ctx.stroke(); }
  for (let i = rings.length - 1; i >= 0; i--) if (rings[i].t >= rings[i].d) rings.splice(i, 1);
  for (const q of parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt; ctx.fillStyle = rgba(q.c, clamp(q.life, 0, 1)); ctx.beginPath(); ctx.arc(q.x, sy(q.y), q.r, 0, 7); ctx.fill(); }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
  if (parts.length > 400) parts.splice(0, parts.length - 400);
  // ambient dust in the light
  if (Math.random() < 0.3) parts.push({ x: Math.random() * W, y: camY + H + 10, vx: (Math.random() - 0.5) * 6, vy: -12 - Math.random() * 16, life: 4, c: k === 4 ? '#d8b8ff' : k === 6 ? '#ffb347' : '#cfe6ff', r: 0.8 + Math.random() * 1.2 });
  ctx.globalCompositeOperation = 'source-over';
  if (flash > 0) { ctx.fillStyle = rgba(burstFx || '#ffffff', flash * 0.5); ctx.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 1.8); }
  requestAnimationFrame(frame);
}
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  aim(true);
}
function aim(instant) {
  if (mode === 'view') { camTarget = clamp(camTarget, -ENT - H * 0.2, Y(step) + STEP - H * 0.45); if (instant) camY = camTarget; return; }
  camTarget = Y(step) - H * focus;
  if (mode === 'ready') camTarget = Math.min(-H * 0.6, -ENT + 40 - Math.max(0, H - ENT - 100) * 0.5);
  if (instant) camY = camTarget;
}

window.Cave = {
  ZONES, PER, metres,
  zoneOfStep: (n) => ZONES[zoneIndexOfStep(n)],
  init(canvas) { cv = canvas; ctx = cv.getContext('2d'); build(); resize(); addEventListener('resize', resize); requestAnimationFrame((n) => { last = n; frame(n); }); },
  ready() { cut = null; cut0 = null; mode = 'ready'; step = 0; words = []; aim(false); },
  begin() { cut = null; cut0 = null; mode = 'play'; step = 0; words = []; aim(false); },
  view() { cut = null; mode = 'view'; camTarget = Y(step) - H * 0.5; aim(false); },
  pan(dy) { if (mode !== 'view' || cut) return; camTarget += dy; aim(false); },
  // fly from the cave mouth down to the deepest point reached, then hand back control
  cutscene(done) {
    mode = 'view'; const from = -ENT - H * 0.2, to = clamp(Y(step) - H * 0.5, from, Y(step) + STEP - H * 0.45);
    camY = from; camTarget = from; cut = { t0: performance.now() + 250, from, to, dur: Math.min(6000, 1400 + step * 170) }; cut0 = done || null;
  },
  skipCutscene() { if (!cut) return; camY = camTarget = cut.to; cut = null; if (cut0) { const f = cut0; cut0 = null; f(); } },
  inCutscene: () => !!cut,
  // developer preview: the whole cave unlocked, no words
  preview(n = 27) { words = []; step = n; cut = null; mode = 'view'; camY = camTarget = -ENT - H * 0.2; },
  setDanger(v) { danger = clamp(v, 0, 1); },
  stepTo(n) { const prevZone = zoneIndexOfStep(step); step = n; aim(false); return zoneIndexOfStep(n) !== prevZone ? ZONES[zoneIndexOfStep(n)] : null; },
  carve(text, type, mult) {
    const n = step, side = sideFor(words.length, Y(n));
    words.push({ text, type, mult, step: n, y: Y(n) + (side < 0 ? -18 : 18), side, born: performance.now(), rot: (Math.random() - 0.5) * 0.08 });
    const c = STYLE[ZONES[zoneIndexOfStep(n)].id].gl;
    for (let i = 0; i < 3; i++) rings.push({ x: W / 2, y: Y(n), r: Math.min(W, 520) * (0.4 + i * 0.18), t: -i * 0.12, d: 1.1, c });
  },
  burst(color, big) {
    flash = big ? 1 : 0.4; burstFx = color; shake = big ? 10 : 4;
    for (let i = 0; i < (big ? 90 : 40); i++) { const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * (big ? 320 : 180); parts.push({ x: W / 2, y: Y(step), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, g: 260, life: 1.2 + Math.random() * 0.8, c: color, r: 2 + Math.random() * 2.5 }); }
  },
  wobble(v = 6) { shake = v; },
  restore(list, total) { words = []; for (const e of list) { const n = e.step; const side = sideFor(words.length, Y(n)); words.push({ text: e.display, type: e.type, mult: e.cm || e.mult || 1, step: n, y: Y(n) + side * 18, side, born: 0, rot: 0 }); } step = total; mode = 'play'; aim(false); },
  crumble() {
    const now = performance.now();
    for (const w of words) {
      if (w.fall) continue; w.fall = now;
      const st = w.st || STYLE.bats, x = w.sx || W / 2;
      for (let i = 0; i < 14; i++) parts.push({ x: x + (Math.random() - 0.5) * (w.bw || 80), y: w.y + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 80, g: 520, life: 1 + Math.random() * 0.6, c: i % 3 ? st.bd.startsWith('#') ? st.bd : '#cfd8e6' : st.gl, r: 1.5 + Math.random() * 2.5 });
    }
    shake = 8;
    setTimeout(() => { words = words.filter((w) => !w.fall); }, 1400);
  },
  setFocus(f) { focus = f; aim(false); },
};
})();
