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
/* Overworld: zones 0-7 last 3 rhymes each; the Core (8) runs from rhyme 22 to 63 (five word changes).
   Underworld: zone 9 = layer -1, zone 10 = layer -2, ... each 3 rhymes, ten themes repeating forever. */
const CORE_FIRST = 22, UNDER_FIRST = 64;
const UWT = [
  { id: 'code', bg: ['#020a05', '#031208'], rock: '#06140b', rim: '#16e08a', frac: 0.12, dark: 0.35, color: '#3dff9a', dust: '#3dff9a', pat: 'grid' },
  { id: 'glitch', bg: ['#0c0414', '#120621'], rock: '#1a0a2a', rim: '#ff2bd6', frac: 0.11, dark: 0.3, color: '#ff4fe0', dust: '#4ff2ff', pat: 'scan' },
  { id: 'hell', bg: ['#2a0303', '#3a0505'], rock: '#1e0202', rim: '#ff3b1f', frac: 0.1, dark: 0.22, color: '#ff4a2a', dust: '#ff7a3a' },
  { id: 'atlantis', bg: ['#04304a', '#06405e'], rock: '#0b3346', rim: '#3fd6d0', frac: 0.1, dark: 0.25, color: '#45e0e8', dust: '#bff6ff' },
  { id: 'liminal', bg: ['#6b5f2e', '#5e5326'], rock: '#c8b66a', rim: '#8c7d3e', frac: 0.16, dark: 0.32, color: '#e8d982', dust: '#fff5c2', wob: 0, pat: 'paper' },
  { id: 'void', bg: ['#02030a', '#050418'], rock: '#0a0a1a', rim: '#6a6aff', frac: 0.06, dark: 0.18, color: '#9fa8ff', dust: '#ffffff' },
  { id: 'candy', bg: ['#ffb7d8', '#ffc9e6'], rock: '#ff86bd', rim: '#ffffff', frac: 0.12, dark: 0.08, color: '#ff8ac6', dust: '#ffffff', pat: 'candy' },
  { id: 'clock', bg: ['#1f160c', '#2a1d0f'], rock: '#3a2a14', rim: '#d9a441', frac: 0.13, dark: 0.35, color: '#f0b84a', dust: '#ffd88a' },
  { id: 'sky', bg: ['#6fb8ff', '#a9d8ff'], rock: '#e9f4ff', rim: '#ffffff', frac: 0.09, dark: 0.0, color: '#bfe2ff', dust: '#ffffff', pat: 'cloud' },
  { id: 'sketch', bg: ['#f3ecd9', '#efe6cf'], rock: '#e2d6b6', rim: '#2b2b2b', frac: 0.13, dark: 0.0, color: '#f3ecd9', dust: '#2b2b2b', pat: 'hatch' },
];
ZONES.forEach((z, i) => { z.k = i; });
const ZCACHE = new Map();
const Z = (k) => {
  if (k < ZONES.length) return ZONES[k];
  if (!ZCACHE.has(k)) { const L = k - 8, th = UWT[(L - 1) % 10]; ZCACHE.set(k, { ...th, k, layer: L, theme: (L - 1) % 10, name: '−' + L, under: true }); }
  return ZCACHE.get(k);
};
const firstStep = (k) => k <= 0 ? 0 : k <= 8 ? (k === 8 ? CORE_FIRST : 3 * k - 2) : UNDER_FIRST + 3 * (k - 9);
const zoneIndexOfStep = (n) => n <= 0 ? 0 : n < CORE_FIRST ? Math.ceil(n / PER) : n < UNDER_FIRST ? 8 : 9 + Math.floor((n - UNDER_FIRST) / PER);
const zoneTop = (k) => k === 0 ? -1e9 : Y(firstStep(k)) - STEP / 2;
const zoneAtY = (y) => zoneIndexOfStep(Math.floor((y - 60 + STEP / 2) / STEP));
const metres = (n) => n * 12;

const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let cv, ctx, W = 0, H = 0, dpr = 1, camY = -600, camTarget = -600, step = 0, t0 = performance.now(), last = t0;
let cut = null, cut0 = null, focus = 0.52, words = [], decor = [], rings = [], parts = [], danger = 0, flash = 0, shake = 0, burstFx = null, mode = 'ready';

/* ---------- walls ---------- */
function propAt(y, key, def) {
  const k = zoneAtY(y), v = (z) => z[key] ?? def; let f = v(Z(k));
  { const b = zoneTop(k + 1), d = b - y; if (d < 90) f = f + (v(Z(k + 1)) - f) * (1 - d / 90) * 0.5; }
  if (k > 0) { const b = zoneTop(k), d = y - b; if (d < 90) f = f + (v(Z(k - 1)) - f) * (1 - d / 90) * 0.5; }
  return f;
}
const fracAt = (y) => propAt(y, 'frac', 0.12);
const noise = (y, s) => Math.sin(y * 0.012 + s) * 0.022 + Math.sin(y * 0.037 + s * 2.3) * 0.012 + Math.sin(y * 0.11 + s * 5.1) * 0.005;
const CW = () => Math.min(W, 860), OX = () => (W - CW()) / 2, AX = (f) => OX() + CW() * f;
const wallX = (side, y) => { const w = propAt(y, 'wob', 1); return side < 0 ? AX(fracAt(y) + noise(y, 1.3) * w) : AX(1 - fracAt(y) - noise(y, 4.7) * w); };

/* ---------- decor ---------- */
function build() {
  const R = rng(7331); decor = [];
  const add = (o) => decor.push(o);
  const range = (k) => [zoneTop(k), zoneTop(k + 1)];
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
    const cb = zoneTop(9); add({ t: 'rift', y: cb - 20 });
    for (let i = 0; i < 90; i++) add({ t: 'crystal', side: side(), y: a + R() * (cb - a), c: ['#9d8bff', '#6fe7ff', '#ffffff'][i % 3], s: 0.5 + R() * 0.9, ang: (R() - 0.5) * 0.8, ph: R() * 6, d: R() * 20 }); }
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
    const y = top + (bot - top) * i / 6, k = zoneAtY(y), z = Z(k);
    const zt = zoneTop(k), zb = zoneTop(k + 1);
    const f = clamp((y - zt) / (zb - zt), 0, 1);
    let c = mix(z.bg[0], z.bg[1], f);
    if (zb - y < 120) c = mix(z.bg[1], Z(k + 1).bg[0], 1 - (zb - y) / 120);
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
    const k = zoneAtY(camY + H / 2), z = Z(k), edge = wallX(s, camY + H / 2);
    const g = ctx.createLinearGradient(s < 0 ? 0 : W, 0, edge, 0);
    g.addColorStop(0, mix(z.rock, '#000000', 0.75)); g.addColorStop(0.7, mix(z.rock, '#000000', 0.25)); g.addColorStop(1, z.rock);
    ctx.fillStyle = g; ctx.fill();
    // rock texture: strata and cracks
    ctx.save(); ctx.clip();
    for (let i = Math.max(0, Math.floor((camY - 80) / 70)); i <= (camY + H + 80) / 70; i++) {
      const R2 = rng(i * 13 + (s < 0 ? 11 : 23));
      const y = i * 70 + R2() * 40, len = 30 + R2() * 90, d = 10 + R2() * 120, a = R2(); const yy = sy(y);
      if (yy < -60 || yy > H + 60) continue;
      const x = wallX(s, y) + s * d;
      ctx.strokeStyle = a < 0.5 ? 'rgba(0,0,0,.28)' : 'rgba(255,255,255,.07)'; ctx.lineWidth = a < 0.5 ? 2 : 1.5;
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.quadraticCurveTo(x + s * len * 0.5, yy + (R2() - 0.5) * 30, x + s * len, yy + (R2() - 0.5) * 20); ctx.stroke();
    }
    wallPattern(s, y0, y1);
    ctx.restore();
    // rim
    ctx.beginPath(); for (let y = y0; y <= y1; y += step) { const k2 = zoneAtY(y); ctx.strokeStyle = Z(k2).rim; ctx.lineTo(wallX(s, y), sy(y)); }
    ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); for (let y = y0; y <= y1; y += step) ctx.lineTo(wallX(s, y) - s * 7, sy(y));
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 6; ctx.stroke();
  }
  // pebbles on walls
  for (let i = Math.max(0, Math.floor((camY - 40) / 38)); i <= (camY + H + 40) / 38; i++) {
    const R = rng(i * 31 + 5);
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
const UWD = new Map();
function layerDecor(k) {
  if (!UWD.has(k)) UWD.set(k, buildUnder(k));
  return UWD.get(k);
}
function visibleDecor() {
  const ka = zoneAtY(camY - 300), kb = zoneAtY(camY + H + 300), out = ka <= 8 ? decor.slice() : [];
  for (let k = Math.max(9, ka); k <= kb; k++) out.push(...layerDecor(k));
  for (const k of UWD.keys()) if (k < ka - 20 || k > kb + 20) UWD.delete(k); // forget layers far away
  return out;
}
function drawDecor(t) {
  lights.length = 0;
  for (const d of visibleDecor()) {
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
      case 'core': drawCore(W / 2, sy(Math.min(zoneTop(9) - 380, Math.max(d.y, camY + H * 0.6))), t); break;
      case 'rift': drawRift(yy, t); break;
      default: drawUnder(d, yy, t);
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


/* ===================== the Underworld (layers −1, −2, … forever) ===================== */
const CODECH = '01{}<>/=;#$&*+abcdefxyz()[]!?';
function wallPattern(s, y0, y1) {
  const t = performance.now() / 1000;
  for (let y = Math.floor(y0 / 40) * 40; y < y1; y += 40) {
    const z = Z(zoneAtY(y)); if (!z.pat) continue;
    const yy = sy(y), x0 = s < 0 ? Math.max(0, wallX(-1, y) - 170) : wallX(1, y) - 10, x1 = s < 0 ? wallX(-1, y) + 10 : Math.min(W, wallX(1, y) + 170);
    if (z.pat === 'grid') {
      ctx.strokeStyle = 'rgba(61,255,154,.10)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = x0 - (x0 % 24); x < x1; x += 24) { ctx.moveTo(x, yy); ctx.lineTo(x, yy + 40); }
      ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.moveTo(x0, yy + 20); ctx.lineTo(x1, yy + 20); ctx.stroke();
      const R = rng(Math.floor(y / 40) * 7 + s); ctx.font = '600 11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i < 3; i++) { const x = x0 + R() * (x1 - x0); ctx.fillStyle = `rgba(61,255,154,${0.15 + 0.35 * ((Math.sin(t * 3 + i + y) + 1) / 2)})`; ctx.fillText(CODECH[Math.floor(R() * CODECH.length)], x, yy + R() * 40); }
    } else if (z.pat === 'scan') {
      for (let i = 0; i < 40; i += 4) { ctx.fillStyle = 'rgba(255,255,255,.035)'; ctx.fillRect(x0, yy + i, x1 - x0, 1.5); }
      const R = rng(Math.floor(y / 40) * 11 + Math.floor(t * 6)); if (R() < 0.35) { ctx.fillStyle = R() < 0.5 ? 'rgba(255,43,214,.35)' : 'rgba(79,242,255,.35)'; ctx.fillRect(x0 + R() * (x1 - x0) * 0.5, yy + R() * 34, 20 + R() * 80, 3 + R() * 6); }
    } else if (z.pat === 'paper') {
      for (let x = x0 - (x0 % 16); x < x1; x += 16) { ctx.fillStyle = (x / 16) % 2 ? 'rgba(120,100,30,.18)' : 'rgba(255,250,210,.12)'; ctx.fillRect(x, yy, 8, 40); }
      ctx.fillStyle = 'rgba(90,75,20,.25)'; for (let x = x0 - (x0 % 16) + 4; x < x1; x += 16) { ctx.beginPath(); ctx.arc(x, yy + 10, 1.4, 0, 7); ctx.arc(x + 8, yy + 30, 1.4, 0, 7); ctx.fill(); }
    } else if (z.pat === 'candy') {
      ctx.save(); ctx.beginPath(); ctx.rect(x0, yy, x1 - x0, 40); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 9;
      for (let x = x0 - 60 - (y % 36); x < x1 + 60; x += 36) { ctx.beginPath(); ctx.moveTo(x, yy + 40); ctx.lineTo(x + 40, yy); ctx.stroke(); } ctx.restore();
    } else if (z.pat === 'cloud') {
      const R = rng(Math.floor(y / 40) * 5 + s); ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x0 + R() * (x1 - x0), yy + R() * 40, 10 + R() * 18, 0, 7); ctx.fill(); }
    } else if (z.pat === 'hatch') {
      ctx.strokeStyle = 'rgba(40,40,40,.28)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = x0 - 40 - (y % 10); x < x1 + 40; x += 9) { ctx.moveTo(x, yy + 40); ctx.lineTo(x + 26, yy); } ctx.stroke();
    }
  }
}
function buildUnder(k) {
  const z = Z(k), a = zoneTop(k), b = zoneTop(k + 1), R = rng(k * 977 + 13), out = [], add = (o) => out.push(o);
  const yr = () => a + 20 + R() * (b - a - 40), side = () => (R() < 0.5 ? -1 : 1);
  switch (z.id) {
    case 'code':
      for (let i = 0; i < 6; i++) add({ t: 'codecrack', side: side(), y: yr(), len: 50 + R() * 90, seed: R() * 1e6 });
      for (let i = 0; i < 6; i++) add({ t: 'codefall', x: 0.2 + R() * 0.6, y: yr(), sp: 30 + R() * 50, seed: R() * 1e6 });
      for (let i = 0; i < 3; i++) add({ t: 'codetag', side: side(), y: yr(), txt: ['</>', '{ }', '0x1F', '#!', '=>', 'null', '404', 'echo()'][Math.floor(R() * 8)], ph: R() * 6 });
      break;
    case 'glitch':
      for (let i = 0; i < 7; i++) add({ t: 'gbar', y: yr(), h: 4 + R() * 16, ph: R() * 9 });
      for (let i = 0; i < 6; i++) add({ t: 'gblock', x: 0.15 + R() * 0.7, y: yr(), w: 10 + R() * 40, h: 10 + R() * 30, c: ['#ff2bd6', '#4ff2ff', '#fff94f', '#ffffff'][Math.floor(R() * 4)], ph: R() * 9 });
      add({ t: 'errwin', side: side(), y: yr(), ph: R() * 9 });
      break;
    case 'hell':
      for (let i = 0; i < 7; i++) add({ t: 'flame', side: side(), y: yr(), ph: R() * 9, s: 0.8 + R() * 0.8 });
      for (let i = 0; i < 3; i++) add({ t: 'chain', x: 0.25 + R() * 0.5, y: a + 10, len: 80 + R() * 160, ph: R() * 6 });
      for (let i = 0; i < 4; i++) add({ t: 'brim', side: side(), y: yr(), seed: R() * 1e6 });
      add({ t: 'firepit', y: b - 50 });
      break;
    case 'atlantis':
      for (let i = 0; i < 4; i++) add({ t: 'column', side: i % 2 ? 1 : -1, y: a + 60 + i * (b - a - 100) / 4, h: 90 + R() * 40 });
      for (let i = 0; i < 7; i++) add({ t: 'weed', side: side(), y: yr(), ph: R() * 6, len: 40 + R() * 60 });
      for (let i = 0; i < 4; i++) add({ t: 'bubbles', x: 0.2 + R() * 0.6, y: yr(), ph: R() * 6 });
      for (let i = 0; i < 3; i++) add({ t: 'ray', x: 0.2 + R() * 0.6, y: a, ph: R() * 6 });
      for (let i = 0; i < 4; i++) add({ t: 'fish', y: yr(), ph: R() * 6, sp: 0.2 + R() * 0.3, c: ['#ffd25a', '#ff8a5a', '#7ff0ff'][i % 3] });
      break;
    case 'liminal':
      for (let y = a + 40; y < b; y += 110) add({ t: 'fluor', y, ph: R() * 50 });
      for (let i = 0; i < 2; i++) add({ t: 'door', side: i ? 1 : -1, y: yr() });
      add({ t: 'exit', side: side(), y: yr() });
      for (let i = 0; i < 3; i++) add({ t: 'stain', x: 0.3 + R() * 0.4, y: yr(), r: 14 + R() * 26 });
      break;
    case 'void':
      for (let i = 0; i < 40; i++) add({ t: 'star', x: R(), y: yr(), r: 0.6 + R() * 1.6, ph: R() * 9 });
      add({ t: 'nebula', x: 0.3 + R() * 0.4, y: yr(), r: 160 + R() * 120, c: ['#7a3cff', '#ff3c9a', '#3cc8ff'][Math.floor(R() * 3)] });
      add({ t: 'planet', x: 0.25 + R() * 0.5, y: yr(), r: 28 + R() * 26, c: ['#ffb36b', '#7fd0ff', '#c79bff'][Math.floor(R() * 3)], ring: R() < 0.7 });
      for (let i = 0; i < 4; i++) add({ t: 'aster', x: 0.15 + R() * 0.7, y: yr(), r: 6 + R() * 12, ph: R() * 6, sp: (R() - 0.5) * 1.5 });
      break;
    case 'candy':
      for (let i = 0; i < 4; i++) add({ t: 'lolli', side: side(), y: yr(), c: ['#ff4f9a', '#4fd2ff', '#9b5cff', '#ffb84f'][i % 4], ph: R() * 6 });
      for (let i = 0; i < 3; i++) add({ t: 'cane', side: side(), y: yr() });
      for (let i = 0; i < 5; i++) add({ t: 'gum', side: side(), y: yr(), c: ['#ff5a7a', '#5ad27a', '#ffd25a', '#8a7aff'][Math.floor(R() * 4)] });
      for (let i = 0; i < 24; i++) add({ t: 'sprinkle', x: R(), y: yr(), c: ['#ff4f9a', '#4fd2ff', '#ffe14f', '#7aff8a', '#ffffff'][Math.floor(R() * 5)], ang: R() * 3 });
      break;
    case 'clock':
      for (let i = 0; i < 5; i++) add({ t: 'gear', side: side(), y: yr(), r: 22 + R() * 30, teeth: 8 + Math.floor(R() * 6), sp: (R() < 0.5 ? -1 : 1) * (0.3 + R() * 0.6), c: R() < 0.5 ? '#d9a441' : '#b87333' });
      for (let i = 0; i < 2; i++) add({ t: 'pipe', side: i ? 1 : -1, y: yr(), ph: R() * 6 });
      add({ t: 'pendulum', y: a + 30, ph: R() * 6 });
      break;
    case 'sky':
      for (let i = 0; i < 6; i++) add({ t: 'cloud', x: R(), y: yr(), s: 0.6 + R() * 0.9, sp: 6 + R() * 12 });
      for (let i = 0; i < 2; i++) add({ t: 'island', x: 0.3 + R() * 0.4, y: yr(), w: 60 + R() * 50 });
      for (let i = 0; i < 4; i++) add({ t: 'bird', y: yr(), ph: R() * 9, sp: 0.15 + R() * 0.2 });
      break;
    case 'sketch':
      for (let i = 0; i < 9; i++) add({ t: 'doodle', x: 0.18 + R() * 0.64, y: yr(), g: Math.floor(R() * 5), s: 0.7 + R() * 0.8, ph: R() * 6 });
      break;
  }
  return out;
}
function flame(x, y, t, s, c1, c2) {
  const f = Math.sin(t * 13) * 3 + Math.sin(t * 21) * 2;
  ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(x - 10 * s, y); ctx.quadraticCurveTo(x - 12 * s, y - 20 * s, x + f * 0.4, y - (36 + f) * s); ctx.quadraticCurveTo(x + 12 * s, y - 20 * s, x + 10 * s, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(x - 5 * s, y); ctx.quadraticCurveTo(x - 6 * s, y - 10 * s, x + f * 0.2, y - (20 + f * 0.5) * s); ctx.quadraticCurveTo(x + 6 * s, y - 10 * s, x + 5 * s, y); ctx.closePath(); ctx.fill();
}
function drawUnder(d, yy, t) {
  const R = (n) => rng(n);
  switch (d.t) {
    // ---- −1 code ----
    case 'codecrack': { const x0 = wallX(d.side, d.y), r = R(d.seed); ctx.strokeStyle = '#3dff9a'; ctx.lineWidth = 2; ctx.shadowColor = '#3dff9a'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(x0, yy);
      let x = x0, y = yy; const pts = []; for (let i = 0; i < 6; i++) { x += -d.side * d.len / 6 * (d.side < 0 ? -1 : 1) * -1; x = x0 + d.side * (i + 1) * d.len / 6 * 1; y += (r() - 0.5) * 22; pts.push([x, y]); ctx.lineTo(x, y); } ctx.stroke(); ctx.shadowBlur = 0;
      ctx.font = '700 10px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i < pts.length; i++) { const [px, py] = pts[i]; ctx.fillStyle = `rgba(61,255,154,${0.5 + 0.5 * Math.sin(t * 5 + i + d.seed)})`; ctx.fillText(CODECH[Math.floor((t * 8 + i * 3 + d.seed) % CODECH.length)], px, py - 9); }
      lights.push([x0 + d.side * d.len / 2, yy, d.len * 0.9, '#3dff9a', 0.28]); break; }
    case 'codefall': { const x = AX(d.x), r = R(d.seed); ctx.font = '700 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i < 10; i++) { const off = ((t * d.sp + i * 14) % 140); ctx.fillStyle = `rgba(61,255,154,${(1 - off / 140) * 0.55})`; ctx.fillText(CODECH[Math.floor(r() * CODECH.length + t * 2) % CODECH.length], x, yy - 70 + off); }
      break; }
    case 'codetag': { const x = wallX(d.side, d.y) - d.side * 46; ctx.font = '700 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#3dff9a'; ctx.shadowColor = '#3dff9a'; ctx.shadowBlur = 12; ctx.globalAlpha = 0.6 + Math.sin(t * 2 + d.ph) * 0.3; ctx.fillText(d.txt, x, yy); ctx.globalAlpha = 1; ctx.shadowBlur = 0; break; }
    // ---- −2 glitch ----
    case 'gbar': { if (Math.sin(t * 7 + d.ph) < 0.4) break; const off = Math.sin(t * 31 + d.ph) * 30; ctx.fillStyle = 'rgba(255,43,214,.35)'; ctx.fillRect(AX(0.05) + off, yy, CW() * 0.9, d.h); ctx.fillStyle = 'rgba(79,242,255,.35)'; ctx.fillRect(AX(0.05) - off, yy + d.h * 0.4, CW() * 0.9, d.h * 0.6); break; }
    case 'gblock': { const j = Math.floor(t * 8 + d.ph) % 4; if (j === 0) break; ctx.fillStyle = d.c; ctx.globalAlpha = 0.55; ctx.fillRect(AX(d.x) + (j - 2) * 6, yy, d.w, d.h); ctx.globalAlpha = 1; lights.push([AX(d.x), yy, 40, d.c === '#ffffff' ? '#ff2bd6' : d.c, 0.2]); break; }
    case 'errwin': { const x = wallX(d.side, d.y) - d.side * 80, j = Math.sin(t * 9 + d.ph) > 0.8 ? 5 : 0; ctx.save(); ctx.translate(x + j, yy); ctx.fillStyle = '#d9d9e8'; ctx.fillRect(-60, -30, 120, 60); ctx.fillStyle = '#2b2bff'; ctx.fillRect(-60, -30, 120, 12); ctx.fillStyle = '#fff'; ctx.font = '700 9px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('error.exe', -56, -24); ctx.fillStyle = '#ff2b4f'; ctx.font = '800 13px monospace'; ctx.textAlign = 'center'; ctx.fillText('ECHO_OVERFLOW', 0, 2); ctx.fillStyle = '#555'; ctx.font = '600 9px monospace'; ctx.fillText('[ OK ]', 0, 19); ctx.restore(); break; }
    // ---- −3 hell ----
    case 'flame': { const x = wallX(d.side, d.y) - d.side * 10; flame(x, yy, t + d.ph, d.s, '#ff3b1f', '#ffd25a'); lights.push([x, yy - 20, 90 * d.s, '#ff4a1f', 0.5]); if (Math.random() < 0.06) parts.push({ x, y: d.y - 30, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 40, life: 1.2, c: '#ffb347', r: 1.5 + Math.random() }); break; }
    case 'chain': { const x = AX(d.x) + Math.sin(t * 0.8 + d.ph) * 6; ctx.strokeStyle = '#3a3030'; ctx.lineWidth = 3; for (let i = 0; i < d.len; i += 12) { ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 0.8 + d.ph) * i * 0.04, yy + i, 4, 6, (i / 12) % 2 ? 1.57 : 0, 0, 7); ctx.stroke(); } break; }
    case 'brim': { const x = wallX(d.side, d.y) - d.side * 6, r = R(d.seed); ctx.strokeStyle = '#ff5a1f'; ctx.lineWidth = 2; ctx.shadowColor = '#ff3b1f'; ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(x, yy); for (let i = 1; i < 5; i++) ctx.lineTo(x + d.side * i * 14, yy + (r() - 0.5) * 24); ctx.stroke(); ctx.shadowBlur = 0; break; }
    case 'firepit': { const xl = wallX(-1, d.y), xr = wallX(1, d.y); for (let x = xl + 12; x < xr - 12; x += 24) flame(x, yy + 20, t + x * 0.1, 1.3, '#ff2a12', '#ffb43a'); lights.push([(xl + xr) / 2, yy, (xr - xl) * 0.7, '#ff3b1f', 0.55]); break; }
    // ---- −4 atlantis ----
    case 'column': { const x = wallX(d.side, d.y) - d.side * 32; ctx.fillStyle = '#d9e3e6'; ctx.fillRect(x - 13, yy - d.h / 2, 26, d.h); ctx.fillStyle = '#e3b44a'; ctx.fillRect(x - 18, yy - d.h / 2 - 9, 36, 9); ctx.fillRect(x - 18, yy + d.h / 2, 36, 9); ctx.strokeStyle = 'rgba(0,60,80,.3)'; ctx.lineWidth = 2; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 7, yy - d.h / 2 + 3); ctx.lineTo(x + i * 7, yy + d.h / 2 - 3); ctx.stroke(); } break; }
    case 'weed': { const x = wallX(d.side, d.y) - d.side * 4; ctx.strokeStyle = '#2fbf7a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, yy); for (let i = 1; i <= 6; i++) ctx.lineTo(x - d.side * i * 4 + Math.sin(t * 1.5 + d.ph + i * 0.6) * i * 2.5, yy - i * d.len / 6); ctx.stroke(); ctx.lineCap = 'butt'; break; }
    case 'bubbles': { const x = AX(d.x); for (let i = 0; i < 6; i++) { const p = ((t * 0.35 + i / 6 + d.ph) % 1); ctx.strokeStyle = `rgba(200,250,255,${0.7 * (1 - p)})`; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x + Math.sin(t * 2 + i) * 6, yy - p * 140, 2 + i % 3 * 1.5, 0, 7); ctx.stroke(); } break; }
    case 'ray': { const x = AX(d.x), a = 0.08 + Math.sin(t * 0.7 + d.ph) * 0.04; const g = ctx.createLinearGradient(0, yy, 0, yy + 450); g.addColorStop(0, `rgba(190,250,255,${a})`); g.addColorStop(1, 'rgba(190,250,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 14, yy); ctx.lineTo(x + 14, yy); ctx.lineTo(x + 70, yy + 450); ctx.lineTo(x - 30, yy + 450); ctx.closePath(); ctx.fill(); break; }
    case 'fish': { const p = (t * d.sp + d.ph) % 1, x = AX(0.1) + p * CW() * 0.8, y = yy + Math.sin(t * 2 + d.ph) * 8; ctx.fillStyle = d.c; ctx.beginPath(); ctx.ellipse(x, y, 10, 5, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x - 16, y - 5); ctx.lineTo(x - 16, y + 5); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(x + 5, y - 2, 2, 2); break; }
    // ---- −5 liminal ----
    case 'fluor': { const on = Math.sin(t * 40 + d.ph) > -0.95 && !(Math.sin(t * 1.3 + d.ph) > 0.97), xl = wallX(-1, d.y) + 20, xr = wallX(1, d.y) - 20, cx = (xl + xr) / 2; ctx.fillStyle = on ? '#fffbe0' : '#9a9070'; ctx.fillRect(cx - 50, yy - 6, 100, 12); ctx.strokeStyle = '#8a8060'; ctx.lineWidth = 2; ctx.strokeRect(cx - 52, yy - 8, 104, 16); if (on) lights.push([cx, yy, 170, '#fff4c2', 0.45]); break; }
    case 'door': { const x = wallX(d.side, d.y) - d.side * 6; ctx.fillStyle = '#a8955a'; ctx.fillRect(d.side < 0 ? x : x - 36, yy - 50, 36, 74); ctx.strokeStyle = '#6e6035'; ctx.lineWidth = 2; ctx.strokeRect(d.side < 0 ? x : x - 36, yy - 50, 36, 74); ctx.fillStyle = '#5b4f2a'; ctx.beginPath(); ctx.arc(d.side < 0 ? x + 29 : x - 29, yy - 12, 2.5, 0, 7); ctx.fill(); break; }
    case 'exit': { const x = wallX(d.side, d.y) - d.side * 50; ctx.fillStyle = '#1f6b3a'; ctx.fillRect(x - 26, yy - 10, 52, 20); ctx.fillStyle = '#d9ffe4'; ctx.font = '800 11px Unbounded, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('EXIT', x, yy + 1); lights.push([x, yy, 50, '#5aff8a', 0.25]); break; }
    case 'stain': { ctx.fillStyle = 'rgba(80,65,20,.18)'; ctx.beginPath(); ctx.ellipse(AX(d.x), yy, d.r, d.r * 0.6, 0, 0, 7); ctx.fill(); break; }
    // ---- −6 void ----
    case 'star': { const a = 0.4 + 0.6 * ((Math.sin(t * 2 + d.ph) + 1) / 2); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(d.x * W, yy, d.r, 0, 7); ctx.fill(); break; }
    case 'nebula': { lights.push([AX(d.x), yy, d.r, d.c, 0.28]); lights.push([AX(d.x) + d.r * 0.4, yy + d.r * 0.2, d.r * 0.6, '#ffffff', 0.06]); break; }
    case 'planet': { const x = AX(d.x); if (d.ring) { ctx.strokeStyle = rgba(d.c, 0.6); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, yy, d.r * 1.9, d.r * 0.45, -0.3, Math.PI, Math.PI * 2); ctx.stroke(); } const g = ctx.createRadialGradient(x - d.r * 0.4, yy - d.r * 0.4, 2, x, yy, d.r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, d.c); g.addColorStop(1, '#1a1030'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, yy, d.r, 0, 7); ctx.fill(); if (d.ring) { ctx.strokeStyle = rgba(d.c, 0.8); ctx.beginPath(); ctx.ellipse(x, yy, d.r * 1.9, d.r * 0.45, -0.3, 0, Math.PI); ctx.stroke(); } lights.push([x, yy, d.r * 3, d.c, 0.18]); break; }
    case 'aster': { const x = AX(d.x) + Math.sin(t * 0.3 + d.ph) * 20; ctx.save(); ctx.translate(x, yy + Math.cos(t * 0.4 + d.ph) * 10); ctx.rotate(t * d.sp); ctx.fillStyle = '#3a3550'; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, r = d.r * (0.75 + ((i * 37) % 10) / 30); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.restore(); break; }
    // ---- −7 candy ----
    case 'lolli': { const x = wallX(d.side, d.y) - d.side * 30; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x, yy + 50); ctx.stroke(); ctx.save(); ctx.translate(x, yy); ctx.rotate(t * 0.5 + d.ph); ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); for (let a = 0; a < 12; a += 0.3) ctx.lineTo(Math.cos(a) * a * 1.4, Math.sin(a) * a * 1.4); ctx.stroke(); ctx.restore(); break; }
    case 'cane': { const x = wallX(d.side, d.y) - d.side * 14; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (const [c, off] of [['#ffffff', 0], ['#ff3b5a', 1]]) { ctx.strokeStyle = c; ctx.setLineDash(off ? [6, 6] : []); ctx.beginPath(); ctx.moveTo(x, yy + 40); ctx.lineTo(x, yy - 10); ctx.arc(x - d.side * 10, yy - 10, 10, 0, Math.PI, true); ctx.stroke(); } ctx.setLineDash([]); ctx.lineCap = 'butt'; break; }
    case 'gum': { const x = wallX(d.side, d.y) - d.side * 10; ctx.fillStyle = d.c; ctx.beginPath(); ctx.moveTo(x - 12, yy + 8); ctx.quadraticCurveTo(x - 12, yy - 14, x, yy - 14); ctx.quadraticCurveTo(x + 12, yy - 14, x + 12, yy + 8); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(x - 4, yy - 7, 3, 4, 0, 0, 7); ctx.fill(); break; }
    case 'sprinkle': { ctx.save(); ctx.translate(AX(d.x), yy); ctx.rotate(d.ang + t * 0.2); ctx.fillStyle = d.c; ctx.fillRect(-5, -1.5, 10, 3); ctx.restore(); break; }
    // ---- −8 clockwork ----
    case 'gear': { const x = wallX(d.side, d.y) - d.side * d.r * 0.5; ctx.save(); ctx.translate(x, yy); ctx.rotate(t * d.sp); ctx.fillStyle = d.c; ctx.beginPath(); for (let i = 0; i < d.teeth * 2; i++) { const a = i / (d.teeth * 2) * 6.283, r = i % 2 ? d.r : d.r * 0.82; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = '#2a1d0f'; ctx.beginPath(); ctx.arc(0, 0, d.r * 0.32, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,230,160,.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, d.r * 0.6, 0, 7); ctx.stroke(); ctx.restore(); lights.push([x, yy, d.r * 1.6, '#f0b84a', 0.12]); break; }
    case 'pipe': { const x = wallX(d.side, d.y), xe = x - d.side * 70; ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(xe, yy); ctx.lineTo(xe, yy - 30); ctx.stroke(); ctx.fillStyle = '#b87333'; ctx.fillRect(xe - 8, yy - 36, 16, 8); for (let i = 0; i < 4; i++) { const p = (t * 0.6 + i / 4 + d.ph) % 1; ctx.fillStyle = `rgba(230,230,230,${0.35 * (1 - p)})`; ctx.beginPath(); ctx.arc(xe + Math.sin(i + t) * 6, yy - 40 - p * 60, 6 + p * 12, 0, 7); ctx.fill(); } break; }
    case 'pendulum': { const cx = W / 2, a = Math.sin(t * 1.6 + d.ph) * 0.5, L = 220; const bx = cx + Math.sin(a) * L, by = yy + Math.cos(a) * L; ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, yy); ctx.lineTo(bx, by); ctx.stroke(); ctx.fillStyle = '#f0b84a'; ctx.beginPath(); ctx.arc(bx, by, 18, 0, 7); ctx.fill(); lights.push([bx, by, 70, '#f0b84a', 0.3]); break; }
    // ---- −9 sky ----
    case 'cloud': { const x = ((d.x * W + t * d.sp) % (W + 200)) - 100; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.ellipse(x, yy, 50 * d.s, 16 * d.s, 0, 0, 7); ctx.ellipse(x + 26 * d.s, yy - 10 * d.s, 30 * d.s, 16 * d.s, 0, 0, 7); ctx.ellipse(x - 22 * d.s, yy - 6 * d.s, 24 * d.s, 12 * d.s, 0, 0, 7); ctx.fill(); break; }
    case 'island': { const x = AX(d.x), b = Math.sin(t + d.w) * 5; ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.moveTo(x - d.w, yy + b); ctx.lineTo(x + d.w, yy + b); ctx.lineTo(x + d.w * 0.3, yy + 50 + b); ctx.lineTo(x - d.w * 0.2, yy + 44 + b); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#5ccf6a'; ctx.fillRect(x - d.w, yy - 6 + b, d.w * 2, 8); ctx.fillStyle = '#3f9a4a'; ctx.beginPath(); ctx.arc(x + d.w * 0.4, yy - 22 + b, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x + d.w * 0.4 - 2, yy - 12 + b, 4, 8); break; }
    case 'bird': { const p = (t * d.sp + d.ph) % 1, x = p * W, y = yy + Math.sin(t * 3 + d.ph) * 6, f = Math.sin(t * 12 + d.ph) * 5; ctx.strokeStyle = '#2a3a4a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 8, y - f); ctx.quadraticCurveTo(x - 4, y - 3, x, y); ctx.quadraticCurveTo(x + 4, y - 3, x + 8, y - f); ctx.stroke(); break; }
    // ---- −10 sketchbook ----
    case 'doodle': { const x = AX(d.x); ctx.save(); ctx.translate(x, yy); ctx.rotate(Math.sin(t * 0.5 + d.ph) * 0.1); ctx.scale(d.s, d.s); ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
      if (d.g === 0) { for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.283 - 1.57, r = i % 2 ? 9 : 22; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
      else if (d.g === 1) { for (let a = 0; a < 18; a += 0.3) ctx.lineTo(Math.cos(a) * a * 1.3, Math.sin(a) * a * 1.3); }
      else if (d.g === 2) { ctx.arc(0, 0, 20, 0, 7); ctx.moveTo(-7, -5); ctx.arc(-7, -5, 1.5, 0, 7); ctx.moveTo(9, -5); ctx.arc(7, -5, 1.5, 0, 7); ctx.moveTo(10, 4); ctx.arc(0, 4, 10, 0, Math.PI); }
      else if (d.g === 3) { ctx.moveTo(-24, 0); ctx.lineTo(20, 0); ctx.moveTo(10, -9); ctx.lineTo(20, 0); ctx.lineTo(10, 9); }
      else { ctx.moveTo(0, 18); ctx.bezierCurveTo(-26, -4, -12, -24, 0, -8); ctx.bezierCurveTo(12, -24, 26, -4, 0, 18); }
      ctx.stroke(); ctx.restore(); break; }
  }
}
/* the rift at the bottom of the Core: the way into the underworld */
function drawRift(yy, t) {
  if (yy < -200 || yy > H + 200) return;
  const xl = wallX(-1, yy + camY), xr = wallX(1, yy + camY), R = rng(99), open = step >= UNDER_FIRST;
  ctx.fillStyle = open ? 'rgba(10,0,0,.85)' : 'rgba(30,0,10,.5)'; ctx.beginPath(); ctx.moveTo(xl, yy);
  const pts = []; for (let x = xl; x <= xr; x += 16) pts.push([x, yy + (R() - 0.5) * (open ? 40 : 16)]);
  pts.forEach(([x, y]) => ctx.lineTo(x, y - (open ? 14 : 4))); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] + (open ? 14 : 4)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = `rgba(255,${open ? 40 : 90},${open ? 60 : 120},${0.7 + Math.sin(t * 4) * 0.25})`; ctx.lineWidth = open ? 3 : 2; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  lights.push([(xl + xr) / 2, yy, (xr - xl) * 0.6, '#ff2a4a', open ? 0.55 : 0.3]);
}

/* ---------- carved rhymes ---------- */
const STYLE = {
  code: { bg: 'rgba(0,20,8,.85)', bd: '#3dff9a', tx: '#b9ffd9', gl: '#3dff9a' },
  glitch: { bg: 'rgba(20,6,30,.85)', bd: '#ff2bd6', tx: '#ffffff', gl: '#4ff2ff' },
  hell: { bg: 'rgba(30,2,2,.9)', bd: '#ff3b1f', tx: '#ffd2b8', gl: '#ff3b1f' },
  atlantis: { bg: 'rgba(230,240,240,.85)', bd: '#e3b44a', tx: '#0b3346', gl: '#45e0e8' },
  liminal: { bg: '#f2ecd0', bd: '#8c7d3e', tx: '#4a4220', gl: '#fff4c2' },
  void: { bg: 'rgba(10,10,30,.8)', bd: '#9fa8ff', tx: '#ffffff', gl: '#9fa8ff' },
  candy: { bg: '#ffffff', bd: '#ff4f9a', tx: '#ff4f9a', gl: '#ffb7d8' },
  clock: { bg: 'rgba(42,29,15,.9)', bd: '#d9a441', tx: '#ffe2a8', gl: '#f0b84a' },
  sky: { bg: 'rgba(255,255,255,.9)', bd: '#7fbfff', tx: '#24507a', gl: '#ffffff' },
  sketch: { bg: '#fffaf0', bd: '#2b2b2b', tx: '#2b2b2b', gl: '#cfc6b0', dash: true },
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
    const z = Z(zoneIndexOfStep(w.step)), st = STYLE[z.id];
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
  const k = zoneAtY(camY + H / 2), dk = Z(k).dark + danger * 0.45;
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
  if (Math.random() < 0.3) parts.push({ x: Math.random() * W, y: camY + H + 10, vx: (Math.random() - 0.5) * 6, vy: -12 - Math.random() * 16, life: 4, c: Z(k).dust ? Z(k).dust : k === 4 ? '#d8b8ff' : k === 6 ? '#ffb347' : '#cfe6ff', r: 0.8 + Math.random() * 1.2 });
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
  ZONES, PER, metres, Z, firstStep, zoneIndexOfStep, UNDER_FIRST, CORE_FIRST,
  zoneOfStep: (n) => Z(zoneIndexOfStep(n)),
  jumpTo(k) { if (mode !== 'view' || cut) return; camTarget = Y(firstStep(k)) - H * 0.35; aim(false); },
  init(canvas) { cv = canvas; ctx = cv.getContext('2d'); build(); resize(); addEventListener('resize', resize); requestAnimationFrame((n) => { last = n; frame(n); }); },
  ready() { cut = null; cut0 = null; mode = 'ready'; step = 0; words = []; aim(false); },
  begin() { cut = null; cut0 = null; mode = 'play'; step = 0; words = []; aim(false); },
  view() { cut = null; mode = 'view'; camTarget = Y(step) - H * 0.5; aim(false); },
  pan(dy) { if (mode !== 'view' || cut) return; camTarget += dy; aim(false); },
  // fly from the cave mouth down to the deepest point reached, then hand back control
  cutscene(done) {
    mode = 'view'; const from = -ENT - H * 0.2, to = clamp(Y(step) - H * 0.5, from, Y(step) + STEP - H * 0.45);
    camY = from; camTarget = from; cut = { t0: performance.now() + 250, from, to, dur: Math.min(8000, 1400 + Math.sqrt(step) * 700) }; cut0 = done || null;
  },
  skipCutscene() { if (!cut) return; camY = camTarget = cut.to; cut = null; if (cut0) { const f = cut0; cut0 = null; f(); } },
  inCutscene: () => !!cut,
  // developer preview: the whole cave unlocked, no words
  preview(n = UNDER_FIRST + 29) { words = []; step = n; cut = null; mode = 'view'; camY = camTarget = -ENT - H * 0.2; },
  setDanger(v) { danger = clamp(v, 0, 1); },
  stepTo(n) { const prevZone = zoneIndexOfStep(step); step = n; aim(false); return zoneIndexOfStep(n) !== prevZone ? Z(zoneIndexOfStep(n)) : null; },
  carve(text, type, mult) {
    const n = step, side = sideFor(words.length, Y(n));
    words.push({ text, type, mult, step: n, y: Y(n) + (side < 0 ? -18 : 18), side, born: performance.now(), rot: (Math.random() - 0.5) * 0.08 });
    const c = STYLE[Z(zoneIndexOfStep(n)).id].gl;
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
