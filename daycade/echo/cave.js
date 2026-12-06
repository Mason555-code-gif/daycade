/* =========================================================
   Echo — the illustrated cave (canvas). One correct rhyme = one step deeper.
   Zones: sea entrance, bat cave, ore tunnel, mineshaft, secret gem cave,
   stalactite hall, magma pools, lost ruins, the core.
   Each rhyme is carved into the wall in that zone's style.
   ========================================================= */
(function () {
'use strict';
const ENT = 720;
/* Every zone keeps a fixed size on screen; the pace (rhymes needed to cross it) depends on the mode.
   Unlimited: 2 per overworld zone, 15 for the Core (two word changes), 2 per underworld layer,
   3 per liminal space, and 5 for ω, the white room. Daily: the same, but the Core takes 4, and it ends after −10. */
const LIM_K = 19;
const PACES = { free: { o: 2, c: 15, u: 2, l: 3, w: 5 }, daily: { o: 2, c: 4, u: 2, l: 3, w: 5 } };
let PACE = PACES.free, limLock = false;
const ZPX = { o: 450, c: 2250, l: 1350 }, ZT1 = 135, VOIDH = 1700;   // VOIDH: the black void between the Core and the Underworld
const coreFirst = () => 1 + 7 * PACE.o, underFirst = () => coreFirst() + PACE.c, limFirst = () => underFirst() + 10 * PACE.u, cycleLen = () => 23 * PACE.l + PACE.w;
const zoneHeight = (k) => k < 8 ? ZPX.o : k === 8 ? ZPX.c : ZPX.l;
const isOmega = (k) => k >= LIM_K && (k - LIM_K) % 24 === 23;
const zoneCount = (k) => k < 8 ? PACE.o : k === 8 ? PACE.c : k < LIM_K ? PACE.u : isOmega(k) ? PACE.w : PACE.l;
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
/* Overworld: zones 0-8 (the Core is 8). Underworld: zones 9-18 = layers −1…−10.
   Liminality: zone 19+ = layers α, β, … ω, then α+1 … forever. */
const UWT = [
  { id: 'code', label: 'Code', bg: ['#020a05', '#031208'], rock: '#06140b', rim: '#16e08a', frac: 0.12, dark: 0.35, color: '#3dff9a', dust: '#3dff9a', pat: 'grid' },
  { id: 'glitch', label: 'Glitch', bg: ['#0c0414', '#120621'], rock: '#1a0a2a', rim: '#ff2bd6', frac: 0.11, dark: 0.3, color: '#ff4fe0', dust: '#4ff2ff', pat: 'scan' },
  { id: 'hell', label: 'Hell', bg: ['#2a0303', '#3a0505'], rock: '#1e0202', rim: '#ff3b1f', frac: 0.1, dark: 0.22, color: '#ff4a2a', dust: '#ff7a3a' },
  { id: 'atlantis', label: 'Atlantis', bg: ['#04304a', '#06405e'], rock: '#0b3346', rim: '#3fd6d0', frac: 0.1, dark: 0.25, color: '#45e0e8', dust: '#bff6ff' },
  { id: 'backrooms', label: 'Backrooms', bg: ['#6b5f2e', '#5e5326'], rock: '#c8b66a', rim: '#8c7d3e', frac: 0.16, dark: 0.3, color: '#e8d982', dust: '#fff5c2', wob: 0, pat: 'paper' },
  { id: 'poolrooms', label: 'Poolrooms', bg: ['#cfeef0', '#bfe6ea'], rock: '#e9f6f7', rim: '#9fd6dc', frac: 0.13, dark: 0.04, color: '#9fe8f0', dust: '#ffffff', wob: 0, pat: 'tiles' },
  { id: 'void', label: 'Space', bg: ['#02030a', '#050418'], rock: '#0a0a1a', rim: '#6a6aff', frac: 0.06, dark: 0.18, color: '#9fa8ff', dust: '#ffffff' },
  { id: 'clock', label: 'Clockwork', bg: ['#1f160c', '#2a1d0f'], rock: '#3a2a14', rim: '#d9a441', frac: 0.13, dark: 0.35, color: '#f0b84a', dust: '#ffd88a' },
  { id: 'sky', label: 'Sky', bg: ['#6fb8ff', '#a9d8ff'], rock: '#e9f4ff', rim: '#ffffff', frac: 0.09, dark: 0.0, color: '#bfe2ff', dust: '#ffffff', pat: 'cloud' },
  { id: 'sketch', label: 'Sketchbook', bg: ['#f3ecd9', '#efe6cf'], rock: '#e2d6b6', rim: '#2b2b2b', frac: 0.13, dark: 0.0, color: '#f3ecd9', dust: '#2b2b2b', pat: 'hatch' },
];
const GREEK = 'αβγδεζηθικλμνξοπρστυφχψω'.split('');
const GREEK_NAMES = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa', 'Lambda', 'Mu', 'Nu', 'Xi', 'Omicron', 'Pi', 'Rho', 'Sigma', 'Tau', 'Upsilon', 'Phi', 'Chi', 'Psi', 'Omega'];
/* the 24 liminal spaces (one per Greek letter). color = the glow of the word on screen; dark = how dim the space is */
const LIM = [
  ['Holiday Inn courtyard', '#f1e3b0', 0.12], ['Strawberry field', '#ff7a9a', 0.02], ['Kids playroom', '#ffd25a', 0.08], ['Endless airport', '#bfd8ff', 0.08],
  ['Infinite IKEA', '#ffd800', 0.3], ['Hotel hallway', '#e8b86a', 0.2], ['Great poolrooms', '#d7f6f8', 0.0], ['Empty mall', '#ffcfa0', 0.12],
  ['Perfect town', '#a9e07a', 0.02], ['School hallway', '#8fb8ff', 0.12], ['Parking garage', '#ffb84a', 0.35], ['Subway station', '#e6e0a0', 0.22],
  ['Night laundromat', '#a8f0ff', 0.25], ['Office floor', '#cfd8e6', 0.12], ['Gas station at night', '#fff1a8', 0.38], ['Endless stairwell', '#d8d0c0', 0.3],
  ['Hospital corridor', '#b8f0d8', 0.1], ['Empty cinema', '#ff6a6a', 0.45], ['Indoor waterpark', '#6fe7ff', 0.05], ['Bowling alley', '#ff7ae0', 0.35],
  ['Abandoned arcade', '#7a8cff', 0.45], ['Highway tunnel', '#ffae4a', 0.35], ['Supermarket at night', '#bff0a0', 0.25], ['The white room', '#ffffff', 0.0],
].map(([label, color, dark], i) => ({ id: 'lim' + i, label, color, dark, bg: ['#1a1a1a', '#1a1a1a'], rock: '#222', rim: '#444', frac: 0.06, wob: 0, dust: '#ffffff' }));
ZONES.forEach((z, i) => { z.k = i; z.section = 'over'; });
const ZCACHE = new Map();
const Z = (k) => {
  if (k < ZONES.length) return ZONES[k];
  if (!ZCACHE.has(k)) {
    if (k < LIM_K) { const L = k - 8; ZCACHE.set(k, { ...UWT[L - 1], k, layer: L, name: '−' + L, under: true, section: 'under' }); }
    else { const L = k - LIM_K, i = L % 24, cyc = Math.floor(L / 24); ZCACHE.set(k, { ...LIM[i], k, li: L, theme: i, name: GREEK[i] + (cyc ? '+' + cyc : ''), greek: GREEK_NAMES[i], lim: true, section: 'lim' }); }
  }
  return ZCACHE.get(k);
};
function firstStep(k) {
  if (k <= 0) return 0; if (k < 8) return 1 + PACE.o * (k - 1); if (k === 8) return coreFirst(); if (k < LIM_K) return underFirst() + PACE.u * (k - 9);
  const L = k - LIM_K; return limFirst() + Math.floor(L / 24) * cycleLen() + (L % 24) * PACE.l;
}
function zoneIndexOfStep(n) {
  if (n <= 0) return 0; if (n < coreFirst()) return 1 + Math.floor((n - 1) / PACE.o); if (n < underFirst()) return 8; if (n < limFirst()) return 9 + Math.floor((n - underFirst()) / PACE.u);
  const m = n - limFirst(), c = Math.floor(m / cycleLen()); return LIM_K + c * 24 + Math.min(23, Math.floor((m - c * cycleLen()) / PACE.l));
}
const coreEnd = () => ZT1 + ZPX.o * 7 + ZPX.c;
const zoneTop = (k) => k <= 0 ? -1e9 : k <= 8 ? ZT1 + ZPX.o * (k - 1) : coreEnd() + VOIDH + ZPX.l * (k - 9);
const zoneAtY = (y) => y < ZT1 ? 0 : y < zoneTop(8) ? 1 + Math.floor((y - ZT1) / ZPX.o) : y < zoneTop(9) ? 8 : 9 + Math.floor((y - zoneTop(9)) / ZPX.l);
/* where the n-th rhyme sits: spread evenly through its zone */
function Y(n) { if (n <= 0) return 60; const k = zoneIndexOfStep(n), i = n - firstStep(k); return zoneTop(k) + (i + 0.5) * zoneHeight(k) / zoneCount(k); }
const metres = (n) => n <= 0 ? 0 : Math.round((Y(n) - 60) / 12.5);
const zoneMetres = (k) => k <= 0 ? 0 : Math.round((zoneTop(k) - 60) / 12.5);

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
    const cb = coreEnd(); add({ t: 'void', y: cb, y0: cb, y1: zoneTop(9) }); add({ t: 'rift', y: cb - 20 });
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
  // everything in the sky is placed from the middle of the screen, like the island, so it doesn't move when the window changes shape
  const M = W / 2, sunX = M + 340, sunY = sy(-ENT + 200);
  glow(sunX, sunY, 130, '#fff3c4', 0.9);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';                                   // soft sunbeams, turning slowly
  for (let i = 0; i < 9; i++) { const a = t * 0.03 + i * (Math.PI * 2 / 9), w = 0.06, rg = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 190); rg.addColorStop(0, `rgba(255,236,190,${0.07 + Math.sin(t * 0.7 + i) * 0.015})`); rg.addColorStop(1, 'rgba(255,236,190,0)'); ctx.fillStyle = rg;
    ctx.beginPath(); ctx.moveTo(sunX, sunY); ctx.arc(sunX, sunY, 190, a - w, a + w); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#fff8dc'; ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, 7); ctx.fill();
  // puffy clouds, white on top with a soft blue-grey underside, drifting along
  const cloud = (x, y, s) => {
    const puffs = [[-34, 2, 16], [-14, -8, 21], [10, -12, 24], [32, -2, 17], [48, 4, 12]];
    const cg = ctx.createLinearGradient(0, y - 36 * s, 0, y + 12 * s); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.6, '#f4f8fb'); cg.addColorStop(1, '#cddbe7'); ctx.fillStyle = cg;
    ctx.beginPath(); for (const [dx, dy, r] of puffs) { ctx.moveTo(x + dx * s + r * s, y + dy * s); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); } ctx.moveTo(x - 34 * s, y); ctx.roundRect ? ctx.roundRect(x - 40 * s, y - 2 * s, 94 * s, 14 * s, 7 * s) : ctx.rect(x - 40 * s, y - 2 * s, 94 * s, 14 * s); ctx.fill();
  };
  for (let i = 0; i < 6; i++) { const span = 2600, u = ((i * 470 + t * (6 + i)) % span) - span / 2; cloud(M + u, sy(-ENT + 60 + (i % 3) * 52), 0.7 + (i % 3) * 0.18); }
  // gulls gliding over the cliff
  ctx.strokeStyle = 'rgba(52,64,76,.85)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) { const span = 2200, x = M + ((i * 610 + t * (14 + i * 5)) % span) - span / 2, y = sy(-ENT + 40 + (i % 3) * 46) + Math.sin(t * 0.9 + i * 2) * 6, f = Math.sin(t * (3 + i * 0.4) + i) * 3, s2 = 7 - (i % 3);
    ctx.beginPath(); ctx.moveTo(x - s2, y - f * 0.6); ctx.quadraticCurveTo(x - s2 * 0.4, y - 3 - f, x, y); ctx.quadraticCurveTo(x + s2 * 0.4, y - 3 - f, x + s2, y - f * 0.6); ctx.stroke(); }
  ctx.lineCap = 'butt';
  // distant sea
  const sg = ctx.createLinearGradient(0, hz, 0, sy(-60));
  sg.addColorStop(0, '#3aa6d6'); sg.addColorStop(1, '#0d5b85');
  ctx.fillStyle = sg; ctx.fillRect(0, hz, W, sy(0) - hz);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) { const yy = hz + 8 + i * i * 6; ctx.beginPath(); for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, yy + Math.sin((x - W / 2) * 0.05 + t * 1.6 + i) * (1 + i * 0.4)); ctx.stroke(); }
}
/* ---------- the way in: a rocky island cliff with a sea cave in it ----------
   The still parts (rock, mouth, dripstones, turf, bushes) are drawn once per screen size; grass, vines, drips,
   the light on the cave roof and the surf move every frame. Nothing here uses Math.random while playing. */
let CLIFF = null;
/* The island is one fixed thing, laid out from the middle of the screen: a wider screen shows more of it, a narrower one less,
   but nothing moves or changes shape. u = distance from the middle of the screen. */
const ISLE = 1650;
const hash = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const inPoly = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r; } return r; };
function cliffShape() {
  const top = -ENT + 250, base = 40, R = rng(5150);
  // the top of the island: gently rolling, a little higher over the cave, falling into the sea at its far ends
  const edge = (u) => { let y = top + Math.sin(u * 0.0042 + 1.1) * 12 + Math.sin(u * 0.011 + 0.4) * 5 - 12 * Math.exp(-((u / 300) ** 2)); const e = Math.abs(u) - (ISLE - 220); if (e > 0) y += (e / 220) ** 2 * 520; return y; };
  const soil = (u) => edge(u) + 40 + Math.sin(u * 0.05 + 2) * 3 + Math.sin(u * 0.13) * 2;   // where the soil gives way to rock
  // the mouth: an arch whose outline is a little uneven, like broken rock (same on every screen)
  const rx = 176, crown = -366, shoulder = crown + 150, mouth = [], J = (i, k) => hash(i, 77, k) - 0.5;
  for (let i = 0; i <= 6; i++) mouth.push([-rx - (1 - i / 6) * 10 + J(i, 1) * 10, base - (base - shoulder) * (i / 6)]);
  for (let i = 1; i < 16; i++) { const a = Math.PI - (i / 16) * Math.PI, r = 1 + J(i, 2) * 0.09; mouth.push([Math.cos(a) * rx * r, shoulder - Math.sin(a) * (shoulder - crown) * r]); }
  for (let i = 6; i >= 0; i--) mouth.push([rx + (1 - i / 6) * 10 + J(i, 3) * 10, base - (base - shoulder) * (i / 6)]);
  const archY = (u) => (Math.abs(u) >= rx ? shoulder : shoulder - Math.sqrt(1 - (u / rx) ** 2) * (shoulder - crown));
  const drips = []; for (let i = 0; i < 15; i++) { const u = -rx * 0.86 + (i / 14) * rx * 1.72 + (R() - 0.5) * 10, mid = 1 - Math.abs(u) / rx;
    if (R() < 0.25) continue; drips.push({ u, y: archY(u) - 8, len: 16 + mid * 50 * (0.5 + R() * 0.7), w: 9 + R() * 8 + mid * 6, ph: R() * 9, per: 2.6 + R() * 3.4 }); }
  const trees = [[-1180, 1.1], [-560, 0.9], [-470, 0.7], [690, 1], [1240, 0.85], [1330, 1.15]];
  const bushes = Array.from({ length: 26 }, () => ({ u: (R() - 0.5) * 2 * (ISLE - 280), s: 10 + R() * 10 }));
  const rocks = [[-rx - 44, 46, 40], [-rx + 26, 28, 22], [rx + 50, 54, 44], [rx - 24, 24, 18], [-620, 40, 26], [520, 36, 24], [-1020, 50, 30], [980, 44, 28]];
  return { top, base, edge, soil, rx, crown, shoulder, mouth, archY, drips, trees, bushes, rocks, R };
}
function buildCliff() {
  const S = cliffShape(), y0 = S.top - 140, y1 = S.base + 20, mid = W / 2, uL = -mid - 4, uR = mid + 4, cvs = document.createElement('canvas');
  cvs.width = Math.ceil(W * dpr); cvs.height = Math.ceil((y1 - y0) * dpr);
  const c = cvs.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, mid * dpr, -y0 * dpr);   // draw in island coordinates: u across, world y down
  const R = rng(808), poly = (P) => { c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
  const lerp = (a, b, f) => a + (b - a) * f, vis = (u, pad = 80) => u > uL - pad && u < uR + pad;
  const u0 = Math.max(uL, -ISLE), u1 = Math.min(uR, ISLE);
  const along = (fn, a = u0, b = u1, st = 6) => { const P = []; for (let u = a; u <= b + st; u += st) { const v = Math.min(u, b); P.push([v, fn(v)]); } return P; };
  // ---- the rock: big flat-shaded facets, lit by the low sun on the right; inside the mouth they carry on into the dark
  let g;
  const GX = 62, GY = 54, VP = [0, -140], Lx = 0.62, Ly = -0.78;
  const pt = (i, j) => [i * GX + (hash(i, j, 1) - 0.5) * GX * 0.75, S.top - 30 + j * GY + (hash(i, j, 2) - 0.5) * GY * 0.7];
  const mix3 = (A, B, f) => A.map((v, q) => v + (B[q] - v) * f), LIT = [168, 176, 178], DIM = [70, 82, 92], DEEP = [6, 9, 12], NEAR = [50, 60, 68];
  c.save(); poly([...along(S.soil).map(([x, y]) => [x, y - 4]), [u1, y1], [u0, y1]]); c.clip();
  for (let i = Math.floor(u0 / GX) - 1; i <= Math.ceil(u1 / GX); i++) for (let j = 0; j * GY < y1 - S.top + 60; j++) {
    const p00 = pt(i, j), p10 = pt(i + 1, j), p01 = pt(i, j + 1), p11 = pt(i + 1, j + 1), flip = hash(i, j, 3) < 0.5;
    for (const [T, k] of [[flip ? [p00, p10, p11] : [p00, p10, p01], 0], [flip ? [p00, p11, p01] : [p10, p11, p01], 1]]) {
      const cx = (T[0][0] + T[1][0] + T[2][0]) / 3, cy = (T[0][1] + T[1][1] + T[2][1]) / 3, th = hash(i, j, 4 + k) * Math.PI * 2, st = 0.35 + hash(i, j, 6 + k) * 0.5;
      const lam = 0.88 + (Math.cos(th) * Lx + Math.sin(th) * Ly) * st * 0.32;
      let col;
      if (inPoly(S.mouth, cx, cy)) { const d = Math.min(1, Math.hypot((cx - VP[0]) / S.rx, (cy - VP[1]) / (S.base - S.crown) * 1.6)); col = mix3(DEEP, NEAR, d ** 1.4).map((v) => v * (0.92 + (lam - 0.88) * 0.6)); }
      else { const f = Math.max(0, Math.min(1, (cy - S.top) / (S.base - S.top))), warm = Math.max(0, cx / 900) * 0.1;
        col = mix3(LIT, DIM, f ** 0.85).map((v, q) => v * lam * (1 + (q === 0 ? warm : q === 1 ? warm * 0.5 : -warm * 0.2)));
        const near = Math.hypot(cx / (S.rx + 50), (cy - (S.shoulder + 60)) / (S.base - S.crown + 40)); if (near < 1.15) col = col.map((v) => v * (0.82 + Math.min(1, (near - 0.85) / 0.3) * 0.18));
        if (Math.sin(th) < -0.5 && cy < S.top + 230 && hash(i, j, 9 + k) < 0.55) col = mix3(col, [104, 146, 84], 0.3 * (1 - (cy - S.top) / 230)); }   // moss on the ledges near the top
      const rgb = `rgb(${col.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`;
      poly(T); c.fillStyle = rgb; c.fill(); c.lineWidth = 0.8; c.strokeStyle = rgb; c.stroke();
    }
  }
  c.restore();
  // the mouth's edge: a soft shadow just inside, the sea glowing at the bottom, a lit lip on the roof
  c.save(); poly(S.mouth); c.clip();
  { const sh = c.createRadialGradient(0, S.base - 40, S.rx * 0.55, 0, S.base - 40, S.rx * 1.25); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = sh; c.fillRect(-S.rx - 30, S.crown - 20, S.rx * 2 + 60, S.base - S.crown + 30); }
  g = c.createLinearGradient(0, S.base - 130, 0, S.base); g.addColorStop(0, 'rgba(30,110,140,0)'); g.addColorStop(1, 'rgba(30,110,140,.3)'); c.fillStyle = g; c.fillRect(-S.rx - 20, S.base - 130, S.rx * 2 + 40, 130);
  c.restore();
  // wet rock and weed at the tide line
  g = c.createLinearGradient(0, S.base - 80, 0, S.base); g.addColorStop(0, 'rgba(10,26,30,0)'); g.addColorStop(1, 'rgba(10,26,30,.55)'); c.fillStyle = g; c.fillRect(u0, S.base - 80, u1 - u0, 100);
  c.fillStyle = '#2f5a45'; c.beginPath(); c.moveTo(u0, S.base);
  for (let u = Math.floor(u0 / 14) * 14; u <= u1 + 14; u += 14) { c.lineTo(u, S.base - 34 - hash(u, 5, 9) * 8); c.quadraticCurveTo(u + 7, S.base - 22, u + 14, S.base - 34); } c.lineTo(u1, S.base); c.closePath(); c.fill();
  // ---- dripstones on the roof of the mouth: lit on the sun side
  for (const d of S.drips) {
    c.fillStyle = '#56636b'; c.beginPath(); c.moveTo(d.u - d.w / 2, d.y); c.lineTo(d.u - d.w * 0.12, d.y + d.len * 0.6); c.lineTo(d.u, d.y + d.len); c.lineTo(d.u, d.y); c.closePath(); c.fill();
    c.fillStyle = '#8f9ca2'; c.beginPath(); c.moveTo(d.u + d.w / 2, d.y); c.lineTo(d.u + d.w * 0.12, d.y + d.len * 0.6); c.lineTo(d.u, d.y + d.len); c.lineTo(d.u, d.y); c.closePath(); c.fill();
    c.fillStyle = 'rgba(220,240,248,.8)'; c.beginPath(); c.arc(d.u, d.y + d.len - 1.5, 1.6, 0, 7); c.fill();
  }
  // ---- faceted rocks at the waterline
  for (const [u, w, h] of S.rocks) { if (!vis(u)) continue; const y = S.base - 30, P = [];
    for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; P.push([u + Math.cos(a) * w * (0.85 + hash(i, u | 0, 1) * 0.3), y + Math.sin(a) * h * (0.8 + hash(i, u | 0, 2) * 0.35)]); }
    const top = [u + w * 0.12, y - h * 0.55];
    for (let i = 0; i < 6; i++) { const A = P[i], B = P[i + 1], nx = (A[0] + B[0]) / 2 - u, ny = (A[1] + B[1]) / 2 - y, lam = 0.75 + ((nx / w) * Lx + (ny / h) * Ly) * 0.45;
      const col = mix3(LIT, DIM, 0.45).map((v) => Math.round(Math.max(0, Math.min(255, v * lam))));
      c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.closePath(); c.fillStyle = `rgb(${col.join(',')})`; c.fill(); c.lineWidth = 0.8; c.strokeStyle = c.fillStyle; c.stroke(); } }
  // ---- soil under the grass: brown, with pebbles, and roots poking out over the rock
  const soilP = [...along((u) => S.edge(u) + 8), ...along(S.soil).reverse()];
  poly(soilP); g = c.createLinearGradient(0, S.top - 10, 0, S.top + 50); g.addColorStop(0, '#8b6a47'); g.addColorStop(1, '#5e4430'); c.fillStyle = g; c.fill();
  c.lineWidth = 3; c.strokeStyle = 'rgba(40,26,16,.55)'; c.beginPath(); along(S.soil).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  for (let u = u0; u < u1; u += 9 + R() * 16) { const y = lerp(S.edge(u) + 14, S.soil(u) - 5, R()); c.fillStyle = R() < 0.5 ? '#a88a66' : '#7a634c'; c.beginPath(); c.ellipse(u, y, 2.5 + R() * 2.5, 1.8 + R() * 1.4, 0, 0, 7); c.fill(); }
  c.lineCap = 'round'; c.strokeStyle = '#4a3322'; c.lineWidth = 1.6;
  for (let u = u0; u < u1; u += 40 + R() * 90) { if (Math.abs(u) < S.rx + 40) continue; const y = S.soil(u); c.beginPath(); c.moveTo(u, y - 2); c.quadraticCurveTo(u + 6, y + 8, u + (R() - 0.5) * 8, y + 12 + R() * 14); c.stroke(); }
  c.lineCap = 'butt';
  // ---- the grass: a thick cap whose edge curls down over the soil in rounded tufts
  const capTop = along((u) => S.edge(u) - 3, u0, u1, 6);
  c.beginPath(); capTop.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  for (let u = u1; u >= u0; u -= 22) { const y = S.edge(u) + 13; c.quadraticCurveTo(u - 11, y + 7 + (Math.sin(u) + 1) * 2.5, u - 22, y); }
  c.closePath(); g = c.createLinearGradient(0, S.top - 25, 0, S.top + 25); g.addColorStop(0, '#86d063'); g.addColorStop(0.55, '#55a544'); g.addColorStop(1, '#3e8a3a'); c.fillStyle = g; c.fill();
  c.lineWidth = 2; c.strokeStyle = 'rgba(190,240,140,.55)'; c.beginPath(); capTop.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  // ---- trees and bushes on top, and wildflowers
  for (const [u, s] of S.trees) { if (!vis(u, 120)) continue; const y = S.edge(u) + 2;
    c.fillStyle = '#5b3f2b'; c.fillRect(u - 3.5 * s, y - 44 * s, 7 * s, 46 * s);
    for (const [dx, dy, r, col] of [[-14, -48, 20, '#2f6f37'], [14, -50, 19, '#2f6f37'], [0, -66, 22, '#3b8440'], [-8, -56, 15, '#4f9c4a'], [8, -70, 13, '#6cbc58']]) { c.fillStyle = col; c.beginPath(); c.arc(u + dx * s, y + dy * s, r * s, 0, 7); c.fill(); } }
  for (const b of S.bushes) { if (!vis(b.u)) continue; const y = S.edge(b.u) + 2, s = b.s;
    for (const [dx, dy, r, col] of [[-0.7, -0.4, 0.65, '#2f6f37'], [0.6, -0.45, 0.6, '#2f6f37'], [0, -0.75, 0.7, '#3b8440'], [0.25, -0.95, 0.4, '#5fb052']]) { c.fillStyle = col; c.beginPath(); c.arc(b.u + dx * s, y + dy * s, r * s, 0, 7); c.fill(); } }
  for (let u = u0; u < u1; u += 18 + R() * 30) { c.fillStyle = ['#fff6d8', '#ffd36b', '#ffb3c8'][Math.floor(R() * 3)]; c.beginPath(); c.arc(u, S.edge(u) - 4 - R() * 4, 1.6, 0, 7); c.fill(); }
  CLIFF = { cvs, y0, y1, w: W, dpr, S, mid,
    blades: Array.from({ length: Math.max(0, Math.round((u1 - u0) / 5)) }, (_, i) => ({ u: u0 + i * 5 + R() * 4, h: 5 + R() * 9, l: R() < 0.4 })),
    vines: [[-S.rx * 0.62, 30], [-S.rx * 0.2, 44], [S.rx * 0.36, 26], [S.rx * 0.75, 38], [-S.rx * 1.6, 40], [S.rx * 1.9, 52], [-420, 46], [380, 34], [-900, 50], [880, 40]].filter(([u]) => vis(u)).map(([u, len]) => ({ u, y: Math.abs(u) < S.rx ? S.archY(u) - 30 : S.soil(u) - 4, len, ph: R() * 6 })) };
}
function drawCliff(t) {
  const top = sy(-ENT + 250 - 140); if (top > H) return;
  if (!CLIFF) buildCliff();
  else if (CLIFF.w !== W || CLIFF.dpr !== dpr) {                                // the window is being resized: redraw once it settles
    const now = performance.now(); if (CLIFF.key !== W + '|' + dpr) { CLIFF.key = W + '|' + dpr; CLIFF.since = now; }
    if (now - CLIFF.since > 220) buildCliff();
  }
  const C = CLIFF, S = C.S, X = (u) => C.mid + u;
  if (sy(C.y1) > -40) {
    ctx.drawImage(C.cvs, 0, sy(C.y0), C.w, C.y1 - C.y0);
    // light off the water rippling along the roof of the mouth
    ctx.save(); ctx.beginPath(); S.mouth.forEach(([u, y], i) => (i ? ctx.lineTo(X(u), sy(y)) : ctx.moveTo(X(u), sy(y)))); ctx.closePath(); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 5; k++) { ctx.lineWidth = 2; ctx.beginPath();
      for (let u = -S.rx * 0.9; u <= S.rx * 0.9; u += 8) { const y = S.archY(u) + 22 + k * 12 + Math.sin(u * 0.06 + t * 1.7 + k) * 3 + Math.sin(u * 0.13 - t * 2.4) * 1.5; u === -S.rx * 0.9 ? ctx.moveTo(X(u), sy(y)) : ctx.lineTo(X(u), sy(y)); }
      ctx.strokeStyle = `rgba(150,225,255,${0.09 - k * 0.015 + Math.sin(t * 2 + k) * 0.02})`; ctx.stroke(); }
    ctx.restore();
    // drips falling from the dripstones, and their rings in the water
    for (const d of S.drips) { const p = ((t + d.ph) % d.per) / d.per, fall = S.base - 24 - (d.y + d.len), y = d.y + d.len + p * p * fall * 1.05;
      if (p < 0.12) { ctx.fillStyle = 'rgba(190,230,245,.8)'; ctx.beginPath(); ctx.ellipse(X(d.u), sy(d.y + d.len + p * 12), 1.6, 1.6 + p * 14, 0, 0, 7); ctx.fill(); }
      else if (y < S.base - 24) { ctx.fillStyle = 'rgba(190,230,245,.75)'; ctx.beginPath(); ctx.ellipse(X(d.u), sy(y), 1.4, 3.2, 0, 0, 7); ctx.fill(); }
      const q = ((t + d.ph) % d.per - d.per * 0.97) / 0.9; if (q > 0 && q < 1) { ctx.strokeStyle = `rgba(200,240,255,${0.5 * (1 - q)})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(X(d.u), sy(S.base - 24), 3 + q * 16, 1 + q * 4, 0, 0, 7); ctx.stroke(); } }
    // vines swaying
    ctx.lineCap = 'round';
    for (const v of C.vines) { const sw = Math.sin(t * 1.1 + v.ph) * 4, x = X(v.u); ctx.strokeStyle = '#2f6b36'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, sy(v.y)); ctx.quadraticCurveTo(x + sw * 0.5, sy(v.y + v.len * 0.5), x + sw, sy(v.y + v.len)); ctx.stroke();
      ctx.fillStyle = '#4c9a4b'; for (let i = 1; i < 5; i++) { const f = i / 5, lx = x + sw * f * f + (i % 2 ? 3 : -3); ctx.beginPath(); ctx.ellipse(lx, sy(v.y + v.len * f), 3, 1.8, i % 2 ? 0.5 : -0.5, 0, 7); ctx.fill(); } }
    // grass blowing in the wind along the top
    ctx.lineWidth = 1.6;
    for (const pass of [0, 1]) { ctx.strokeStyle = pass ? '#9be07a' : '#4fa04c'; ctx.beginPath();
      for (const b of C.blades) { if (b.l !== !!pass) continue; const x = X(b.u), y = sy(S.edge(b.u) - 1), sw = Math.sin(t * 1.8 + b.u * 0.02) * 2.4 + 1; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sw * 0.4, y - b.h * 0.6, x + sw, y - b.h); }
      ctx.stroke(); }
    ctx.lineCap = 'butt';
  }
  // the sea washing into the mouth
  for (let i = 0; i < 4; i++) {
    const yy = sy(-70 + i * 22);
    if (sy(70) < yy) continue;
    ctx.fillStyle = i === 0 ? 'rgba(26,132,176,.9)' : `rgba(${14 + i * 4},${95 - i * 14},${130 - i * 18},.9)`;
    ctx.beginPath(); ctx.moveTo(0, H + 400);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, yy + Math.sin((x - W / 2) * 0.035 + t * (1.4 + i * 0.3) + i * 2) * 6 + Math.sin((x - W / 2) * 0.09 - t * 2) * 2);
    ctx.lineTo(W, sy(70)); ctx.lineTo(0, sy(70)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 - i * 0.12) + ')'; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, yy + Math.sin((x - W / 2) * 0.035 + t * (1.4 + i * 0.3) + i * 2) * 6 + Math.sin((x - W / 2) * 0.09 - t * 2) * 2);
    ctx.stroke();
  }
  // surf breaking along the foot of the cliff
  ctx.fillStyle = 'rgba(240,250,255,.75)';
  for (let x = 0; x < W; x += 7) { const u = x - W / 2; if (Math.abs(u) > ISLE) continue; const v = Math.sin(u * 0.05 + t * 2.1) + Math.sin(u * 0.017 - t * 1.3); if (v > 0.7) { const r = 1.5 + (v - 0.7) * 2.2; ctx.beginPath(); ctx.arc(x, sy(-72) + Math.sin(u + t * 3) * 2, r, 0, 7); ctx.fill(); } }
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
    // each zone's stretch of wall in its own rock colour
    ctx.save(); ctx.clip();
    for (let k = zoneAtY(y0); k <= zoneAtY(y1); k++) {
      const z = Z(k), ya = Math.max(y0, k ? zoneTop(k) : y0), yb = Math.min(y1, zoneTop(k + 1)), edge = wallX(s, (ya + yb) / 2);
      if (yb <= ya) continue;
      const g = ctx.createLinearGradient(s < 0 ? 0 : W, 0, edge, 0);
      g.addColorStop(0, mix(z.rock, '#000000', 0.75)); g.addColorStop(0.7, mix(z.rock, '#000000', 0.25)); g.addColorStop(1, z.rock);
      ctx.fillStyle = g; ctx.fillRect(0, sy(ya) - 1, W, sy(yb) - sy(ya) + 2);
    }
    ctx.restore();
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
  for (let k = Math.max(9, ka); k <= (limLock ? Math.min(kb, LIM_K - 1) : kb); k++) out.push(...layerDecor(k));
  for (const k of UWD.keys()) if (k < ka - 20 || k > kb + 20) UWD.delete(k); // forget layers far away
  return out;
}
function drawDecor(t) {
  lights.length = 0; const late = [];
  for (const d of visibleDecor()) {
    if (d.t === 'tear') { late.push(d); continue; }
    const yy = sy(d.y ?? d.y0);
    if (d.y1 != null) { if (sy(d.y1) < -60 || sy(d.y0) > H + 60) continue; }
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
      case 'crack': { const xl = wallX(-1, d.y), xr = wallX(1, d.y), R = rng(42); const open = step >= firstStep(4);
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
      case 'core': drawCore(W / 2, sy(Math.min(coreEnd() - 380, Math.max(d.y, camY + H * 0.6))), t); break;
      case 'void': drawVoid(d, t); break;
      case 'rift': drawRift(yy, t); break;
      default: drawUnder(d, yy, t);
    }
  }
  if (limLock) drawLockedVoid(t);
  for (const d of late) drawTear(sy(d.y), t);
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
    } else if (z.pat === 'tiles') {
      ctx.strokeStyle = 'rgba(120,190,200,.55)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = x0 - (x0 % 18); x < x1; x += 18) { ctx.moveTo(x, yy); ctx.lineTo(x, yy + 40); }
      for (let k = 0; k < 40; k += 18) { const yv = yy + ((y + k) % 18 === 0 ? k : k - (y % 18)); ctx.moveTo(x0, yv); ctx.lineTo(x1, yv); } ctx.stroke();
    } else if (z.pat === 'hatch') {
      ctx.strokeStyle = 'rgba(40,40,40,.28)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = x0 - 40 - (y % 10); x < x1 + 40; x += 9) { ctx.moveTo(x, yy + 40); ctx.lineTo(x + 26, yy); } ctx.stroke();
    }
  }
}
function buildUnder(k) {
  const z = Z(k), a = zoneTop(k), b = zoneTop(k + 1), mid = (a + b) / 2, R = rng(k * 977 + 13), out = [], add = (o) => out.push(o);
  const yr = (lo = a, hi = b) => lo + 20 + R() * (hi - lo - 40), side = () => (R() < 0.5 ? -1 : 1), n = (c) => Math.round(c * (b - a) / 450);
  if (z.lim) { add({ t: 'scene', y: a, y0: a, y1: b, th: z.theme, li: z.li, k }); return out; }
  switch (z.id) {
    case 'code':
      for (let i = 0; i < n(6); i++) add({ t: 'codecrack', side: side(), y: yr(), len: 50 + R() * 90, seed: R() * 1e6 });
      for (let i = 0; i < n(6); i++) add({ t: 'codefall', x: 0.2 + R() * 0.6, y: yr(), sp: 30 + R() * 50, seed: R() * 1e6 });
      for (let i = 0; i < n(3); i++) add({ t: 'codetag', side: side(), y: yr(), txt: ['</>', '{ }', '0x1F', '#!', '=>', 'null', '404', 'echo()', 'if(!rhyme)', 'while(true)'][Math.floor(R() * 10)], ph: R() * 6 });
      break;
    case 'glitch':
      for (let i = 0; i < n(7); i++) add({ t: 'gbar', y: yr(), h: 4 + R() * 16, ph: R() * 9 });
      for (let i = 0; i < n(6); i++) add({ t: 'gblock', x: 0.15 + R() * 0.7, y: yr(), w: 10 + R() * 40, h: 10 + R() * 30, c: ['#ff2bd6', '#4ff2ff', '#fff94f', '#ffffff'][Math.floor(R() * 4)], ph: R() * 9 });
      for (let i = 0; i < 3; i++) add({ t: 'errwin', side: i % 2 ? 1 : -1, y: a + (i + 0.5) * (b - a) / 3, ph: R() * 9 });
      break;
    case 'hell':
      for (let i = 0; i < n(7); i++) add({ t: 'flame', side: side(), y: yr(), ph: R() * 9, s: 0.8 + R() * 0.8 });
      for (let i = 0; i < 4; i++) add({ t: 'chain', x: 0.2 + R() * 0.6, y: a + 10 + i * (b - a) / 4, len: 80 + R() * 160, ph: R() * 6 });
      for (let i = 0; i < n(4); i++) add({ t: 'brim', side: side(), y: yr(), seed: R() * 1e6 });
      for (let i = 0; i < 3; i++) add({ t: 'lava', side: i % 2 ? 1 : -1, y: a + 220 + i * (b - a - 330) / 3, w: 70 + R() * 50, ph: R() * 6, hell: true });
      break;
    case 'atlantis':
      for (let i = 0; i < n(4); i++) add({ t: 'column', side: i % 2 ? 1 : -1, y: a + 60 + i * (b - a - 100) / n(4), h: 90 + R() * 40 });
      for (let i = 0; i < n(7); i++) add({ t: 'weed', side: side(), y: yr(), ph: R() * 6, len: 40 + R() * 60 });
      for (let i = 0; i < n(4); i++) add({ t: 'bubbles', x: 0.2 + R() * 0.6, y: yr(), ph: R() * 6 });
      for (let i = 0; i < 3; i++) add({ t: 'ray', x: 0.2 + R() * 0.6, y: a + i * (b - a) / 3, ph: R() * 6 });
      for (let i = 0; i < n(4); i++) add({ t: 'fish', y: yr(), ph: R() * 6, sp: 0.2 + R() * 0.3, c: ['#ffd25a', '#ff8a5a', '#7ff0ff'][i % 3] });
      break;
    case 'backrooms':
      // first half: the classic level — wallpaper, buzzing lights, doors set into the walls; second half: the Pitfalls
      add({ t: 'brscene', y: a, y0: a, y1: mid });
      add({ t: 'pitfalls', y: mid, y0: mid, y1: b, seed: k });
      break;
    case 'poolrooms':
      add({ t: 'tilebg', y: a, y0: a, y1: b });
      for (let i = 0; i < 4; i++) add({ t: 'arch', y: a + 120 + i * (b - a - 200) / 4 });
      for (let i = 0; i < 3; i++) add({ t: 'pool2', y: a + 120 + (i + 0.5) * (b - a - 200) / 4 + 40, ph: R() * 6 });
      for (let i = 0; i < n(5); i++) add({ t: 'caustic', side: side(), y: yr(), ph: R() * 6 });
      break;
    case 'void':
      for (let i = 0; i < n(40); i++) add({ t: 'star', x: R(), y: yr(), r: 0.6 + R() * 1.6, ph: R() * 9 });
      for (let i = 0; i < 2; i++) add({ t: 'nebula', x: 0.3 + R() * 0.4, y: a + (i + 0.5) * (b - a) / 2, r: 160 + R() * 120, c: ['#7a3cff', '#ff3c9a', '#3cc8ff'][Math.floor(R() * 3)] });
      for (let i = 0; i < 2; i++) add({ t: 'planet', x: 0.25 + R() * 0.5, y: a + (i + 0.3) * (b - a) / 2, r: 28 + R() * 26, c: ['#ffb36b', '#7fd0ff', '#c79bff'][Math.floor(R() * 3)], ring: R() < 0.7 });
      for (let i = 0; i < n(4); i++) add({ t: 'aster', x: 0.15 + R() * 0.7, y: yr(), r: 6 + R() * 12, ph: R() * 6, sp: (R() - 0.5) * 1.5 });
      break;
    case 'clock':
      for (let i = 0; i < n(5); i++) add({ t: 'gear', side: side(), y: yr(), r: 22 + R() * 30, teeth: 8 + Math.floor(R() * 6), sp: (R() < 0.5 ? -1 : 1) * (0.3 + R() * 0.6), c: R() < 0.5 ? '#d9a441' : '#b87333' });
      for (let i = 0; i < n(2); i++) add({ t: 'pipe', side: i % 2 ? 1 : -1, y: yr(), ph: R() * 6 });
      for (let i = 0; i < 2; i++) add({ t: 'pendulum', y: a + 30 + i * (b - a) / 2, ph: R() * 6 });
      break;
    case 'sky':
      for (let i = 0; i < n(6); i++) add({ t: 'cloud', x: R(), y: yr(), s: 0.6 + R() * 0.9, sp: 6 + R() * 12 });
      for (let i = 0; i < n(2); i++) add({ t: 'island', x: 0.3 + R() * 0.4, y: yr(), w: 60 + R() * 50 });
      for (let i = 0; i < n(4); i++) add({ t: 'bird', y: yr(), ph: R() * 9, sp: 0.15 + R() * 0.2 });
      break;
    case 'sketch': {
      for (let i = 0; i < n(3.5); i++) add({ t: 'doodle', x: 0.3 + R() * 0.4, y: yr(a, b - 200), g: Math.floor(R() * 8), s: 0.7 + R() * 0.8, ph: R() * 6 });
      // the page has been torn and taped back together
      for (let i = 0; i < n(1.2); i++) add({ t: 'rip', x: 0.22 + R() * 0.56, y: yr(a + 80, b - 260), w: 50 + R() * 110, h: 26 + R() * 50, seed: R() * 1e6, rot: (R() - 0.5) * 0.6 });
      // and someone has been writing on the walls. It gets worse further down the page.
      const SCR = ['IT KEEPS GOING', 'who is drawing this', 'TURN BACK', 'i was here', 'the lights hum', 'COUNT THE PAGES', 'it was not me', 'NO EXIT', 'HELP', 'keep rhyming', 'dont stop', 'they erased the door', 'STAY ON THE PAGE', 'did you hear that', 'its not finished', 'WHO TORE THIS'];
      const nScr = n(3.4);
      for (let i = 0; i < nScr; i++) { const f = i / nScr, y = a + 60 + Math.pow(f, 0.8) * (b - a - 300); add({ t: 'scrawl', side: i % 2 ? 1 : -1, y, txt: SCR[Math.floor(R() * SCR.length)], red: R() < 0.25 + f * 0.4, mad: f, rot: (R() - 0.5) * (0.15 + f * 0.5), s: 0.85 + R() * 0.5 }); }
      for (let i = 0; i < n(1.4); i++) add({ t: 'arrow', side: side(), y: yr(a, b - 120), dir: R() < 0.7 ? 1 : 0, red: R() < 0.4, s: 0.8 + R() * 0.6 });
      for (let i = 0; i < n(1); i++) add({ t: 'tally', side: side(), y: yr(), c: 4 + Math.floor(R() * 14) });
      for (let i = 0; i < n(1.2); i++) add({ t: 'creep', side: side(), y: yr(a + 200, b - 160), g: Math.floor(R() * 4), s: 0.8 + R() * 0.5, ph: R() * 6 });
      add({ t: 'scrawl', side: 0, y: b - 120, txt: 'don’t look for the exit', red: true, mad: 1, rot: -0.03, s: 1.5, last: true });
      add({ t: 'tear', y: b });
      break; }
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
    case 'scene': case 'brscene': drawScene(d, t); break;
    case 'pitfalls': drawPitfalls(d, t); break;
    case 'arch': case 'pool2': case 'caustic': case 'tilebg': drawPoolBits(d, yy, t); break;
    // ---- −10 sketchbook ----
    case 'doodle': { const x = AX(d.x); ctx.save(); ctx.translate(x, yy); ctx.rotate(Math.sin(t * 0.5 + d.ph) * 0.1); ctx.scale(d.s, d.s); ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
      if (d.g === 0) { for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.283 - 1.57, r = i % 2 ? 9 : 22; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
      else if (d.g === 1) { for (let a = 0; a < 18; a += 0.3) ctx.lineTo(Math.cos(a) * a * 1.3, Math.sin(a) * a * 1.3); }
      else if (d.g === 2) { ctx.arc(0, 0, 20, 0, 7); ctx.moveTo(-7, -5); ctx.arc(-7, -5, 1.5, 0, 7); ctx.moveTo(9, -5); ctx.arc(7, -5, 1.5, 0, 7); ctx.moveTo(10, 4); ctx.arc(0, 4, 10, 0, Math.PI); }
      else if (d.g === 3) { ctx.moveTo(-24, 0); ctx.lineTo(20, 0); ctx.moveTo(10, -9); ctx.lineTo(20, 0); ctx.lineTo(10, 9); }
      else if (d.g === 4) { ctx.moveTo(0, 18); ctx.bezierCurveTo(-26, -4, -12, -24, 0, -8); ctx.bezierCurveTo(12, -24, 26, -4, 0, 18); }
      else if (d.g === 5) { ctx.ellipse(0, 0, 22, 11, 0, 0, 7); ctx.moveTo(7, 0); ctx.arc(0, 0, 7, 0, 7); for (let i = -3; i <= 3; i++) { ctx.moveTo(i * 6, -11); ctx.lineTo(i * 7, -17); } }
      else if (d.g === 6) { ctx.moveTo(0, -12); ctx.arc(0, -18, 6, Math.PI / 2, Math.PI * 2.5); ctx.moveTo(0, -12); ctx.lineTo(0, 8); ctx.lineTo(-7, 22); ctx.moveTo(0, 8); ctx.lineTo(7, 22); ctx.moveTo(-14, -4); ctx.lineTo(14, -4); }
      else { ctx.rect(-12, -20, 24, 40); ctx.moveTo(6, 2); ctx.arc(5, 2, 1.5, 0, 7); }
      ctx.stroke(); ctx.restore(); break; }
    case 'rip': drawRip(d, yy); break;
    case 'scrawl': drawScrawl(d, yy, t); break;
    case 'arrow': { const x = d.side < 0 ? wallX(-1, d.y) + 40 : wallX(1, d.y) - 40; ctx.save(); ctx.translate(x, yy); ctx.scale(d.s, d.s); ctx.strokeStyle = d.red ? 'rgba(150,24,24,.8)' : 'rgba(40,40,40,.7)'; ctx.lineWidth = d.red ? 4 : 2.4; ctx.lineCap = 'round'; ctx.beginPath();
      if (d.dir) { ctx.moveTo(0, -34); ctx.quadraticCurveTo(4, 0, 0, 30); ctx.moveTo(-12, 16); ctx.lineTo(0, 31); ctx.lineTo(11, 15); } else { const s2 = -d.side; ctx.moveTo(-30 * s2, 2); ctx.quadraticCurveTo(0, -5, 28 * s2, 0); ctx.moveTo(14 * s2, -11); ctx.lineTo(29 * s2, 0); ctx.lineTo(15 * s2, 10); }
      ctx.stroke(); ctx.restore(); break; }
    case 'tally': { const x0 = d.side < 0 ? wallX(-1, d.y) + 26 : wallX(1, d.y) - 26 - Math.ceil(d.c / 5) * 34; ctx.strokeStyle = 'rgba(40,40,40,.65)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
      for (let i = 0; i < d.c; i++) { const g = Math.floor(i / 5), j = i % 5, x = x0 + g * 34 + j * 6; if (j < 4) { ctx.moveTo(x + Math.sin(i * 7) * 1.5, yy - 12); ctx.lineTo(x - Math.sin(i * 3) * 1.5, yy + 12); } else { ctx.moveTo(x0 + g * 34 - 4, yy + 8); ctx.lineTo(x0 + g * 34 + 24, yy - 9); } }
      ctx.stroke(); break; }
    case 'creep': drawCreep(d, yy, t); break;
  }
}

/* ===================== Scenes: 3D one-point-perspective spaces seen through a layer =====================
   The space faces the camera; descending moves you forward through it. Used by Liminality, the Backrooms and the Pitfalls. */
let SV = [0, 0];
const P3 = (u, h, z) => { const x = -W * 0.06 + W * 1.12 * u, y = H * 1.04 - H * 1.08 * h, s = 1 / (1 + Math.max(z, -0.9)); return [SV[0] + (x - SV[0]) * s, SV[1] + (y - SV[1]) * s]; };
const SS = (z) => 1 / (1 + Math.max(z, -0.9));
function poly(pts, fill, stroke, lw) { ctx.beginPath(); for (let i = 0; i < pts.length; i++) { const p = pts[i]; i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); } }
const wallQ = (u, h0, h1, z0, z1) => [P3(u, h0, z0), P3(u, h1, z0), P3(u, h1, z1), P3(u, h0, z1)];
const flatQ = (u0, u1, h, z0, z1) => [P3(u0, h, z0), P3(u1, h, z0), P3(u1, h, z1), P3(u0, h, z1)];
const faceQ = (u0, u1, h0, h1, z) => [P3(u0, h0, z), P3(u1, h0, z), P3(u1, h1, z), P3(u0, h1, z)];
const hr = (i, s = 0) => rng(i * 131 + s * 977 + 7)();
const fogk = (z, zf) => Math.max(0, Math.min(1, 1 - z / zf));
function rep(gap, count, tr, fn, span = 0.35) { const off = ((tr % gap) + gap) % gap, base = Math.floor(tr / gap), lo = -Math.ceil(span / gap) - 1; for (let i = count; i >= lo; i--) { const z = i * gap - off + 0.04; if (z > -span && z > -0.85) fn(z, base + i); } }
function grad(pts, cn, cf, axis) {
  const [vx, vy] = SV, g = axis === 'x' ? ctx.createLinearGradient(pts[0][0], 0, vx, 0) : ctx.createLinearGradient(0, pts[0][1], 0, vy);
  g.addColorStop(0, cn); g.addColorStop(1, cf); return g;
}
/* the four planes of a room that runs away from you forever */
function room(o) {
  const V = [SV[0], SV[1]];
  if (o.floor) { const p = [P3(-0.6, 0, 0), P3(1.6, 0, 0), V]; poly(p, grad(p, o.floor[0], o.floor[1], 'y')); }
  if (o.ceil) { const p = [P3(-0.6, o.ch || 1, 0), P3(1.6, o.ch || 1, 0), V]; poly(p, grad(p, o.ceil[0], o.ceil[1], 'y')); }
  if (o.wl) { const p = [P3(o.ul ?? 0, 0, 0), P3(o.ul ?? 0, o.ch || 1, 0), V]; poly(p, grad(p, o.wl[0], o.wl[1], 'x')); }
  if (o.wr) { const p = [P3(o.ur ?? 1, 0, 0), P3(o.ur ?? 1, o.ch || 1, 0), V]; poly(p, grad(p, o.wr[0], o.wr[1], 'x')); }
}
/* a solid box standing in the room; draws only the faces you can see */
function box(u0, u1, h0, h1, z0, z1, cf, cs, ct) {
  const [vx, vy] = SV, eye = (H * 1.04 - vy) / (H * 1.08), cx = (P3(u0, h0, z0)[0] + P3(u1, h0, z0)[0]) / 2;
  if (cs) { if (P3(u1, h0, z0)[0] < vx) poly(wallQ(u1, h0, h1, z0, z1), cs); else if (P3(u0, h0, z0)[0] > vx) poly(wallQ(u0, h0, h1, z0, z1), cs); }
  if (ct && h1 < eye) poly(flatQ(u0, u1, h1, z0, z1), ct); else if (ct && h0 > eye) poly(flatQ(u0, u1, h0, z0, z1), ct);
  poly(faceQ(u0, u1, h0, h1, z0), cf);
  return cx;
}
function fogOver(c, a, r = 0.62) {
  const [vx, vy] = SV, R = Math.max(W, H) * r, g = ctx.createRadialGradient(vx, vy, 0, vx, vy, R);
  g.addColorStop(0, rgba(c, a)); g.addColorStop(0.18, rgba(c, a * 0.85)); g.addColorStop(0.5, rgba(c, a * 0.25)); g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function floorGrid(c, du, dz, tr, u0 = -0.6, u1 = 1.6, lw = 1) {
  ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath();
  for (let u = u0; u <= u1 + 1e-6; u += du) { const a = P3(u, 0, 0); ctx.moveTo(a[0], a[1]); ctx.lineTo(SV[0], SV[1]); }
  rep(dz, 60, tr, (z) => { const a = P3(u0, 0, z), b = P3(u1, 0, z); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); });
  ctx.stroke();
}
function ceilPanels(tr, gap, c, glowC, opts = {}) {
  rep(gap, 40, tr, (z, i) => {
    const off = opts.flicker && hr(i, 3) < opts.flicker && Math.sin(performance.now() / 40 + i) > -0.2;
    const on = !(opts.dead && hr(i, 4) < opts.dead) && !off;
    poly(flatQ(opts.u0 ?? 0.38, opts.u1 ?? 0.62, opts.h ?? 1, z, z + (opts.len ?? 0.14)), on ? c : '#5a5a50');
    if (on && glowC && z < 6) { const p = P3(0.5, opts.h ?? 1, z + 0.07); lights.push([p[0], p[1], 160 * SS(z), glowC, 0.35 * fogk(z, 6)]); }
  });
}
function textAt(txt, p, size, color, s) { ctx.font = `800 ${Math.max(4, size * s)}px Unbounded, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(txt, p[0], p[1]); }
/* caustic light for water: a small animated texture, stretched */
let CAU = null, CAUt = -1;
function caustics() {
  const now = Math.floor(performance.now() / 50);
  if (!CAU) { CAU = document.createElement('canvas'); CAU.width = CAU.height = 64; }
  if (now === CAUt) return CAU; CAUt = now;
  const c = CAU.getContext('2d'), im = c.createImageData(64, 64), t = now * 0.05;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const v = Math.sin(x * 0.35 + t) + Math.sin(y * 0.41 - t * 1.3) + Math.sin((x + y) * 0.27 + t * 0.7) + Math.sin(Math.hypot(x - 32, y - 32) * 0.5 - t);
    const a = Math.pow(Math.max(0, 1 - Math.abs(v) * 0.9), 3) * 255, o = (y * 64 + x) * 4;
    im.data[o] = 220; im.data[o + 1] = 255; im.data[o + 2] = 255; im.data[o + 3] = a;
  }
  c.putImageData(im, 0, 0); return CAU;
}
let GRAIN = null;
function grain(a) {
  if (!GRAIN) { GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 128; const c = GRAIN.getContext('2d'), im = c.createImageData(128, 128); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay'; const ox = Math.random() * 128, oy = Math.random() * 128;
  for (let x = -ox; x < W; x += 128) for (let y = -oy; y < H; y += 128) ctx.drawImage(GRAIN, x, y); ctx.restore();
}
function ground(c) { ctx.fillStyle = c; ctx.fillRect(0, SV[1] - 1, W, H - SV[1] + 2); }
function sky(top, bot, y1) { const g = ctx.createLinearGradient(0, 0, 0, y1); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(0, 0, W, y1 + 2); }
function puffs(t, c, n, y0, y1, sp) { ctx.fillStyle = c; for (let i = 0; i < n; i++) { const x = ((hr(i, 9) * W + t * sp * (0.5 + hr(i, 8))) % (W + 300)) - 150, y = y0 + hr(i, 7) * (y1 - y0), s = 0.6 + hr(i, 6); ctx.beginPath(); ctx.ellipse(x, y, 60 * s, 18 * s, 0, 0, 7); ctx.ellipse(x + 30 * s, y - 12 * s, 36 * s, 18 * s, 0, 0, 7); ctx.ellipse(x - 28 * s, y - 6 * s, 28 * s, 14 * s, 0, 0, 7); ctx.fill(); } }

/* text painted onto a side wall (u fixed), running along the wall between depths z0 and z1 and heights h0..h1.
   Each letter gets its own perspective, so it lies flat on the wall instead of facing the camera. */
function wallText(txt, u, h0, h1, z0, z1, color, o = {}) {
  const chars = [...txt]; if (!chars.length) return;
  ctx.save(); ctx.font = `${o.weight || 800} 100px ${o.font || 'Unbounded, sans-serif'}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = color;
  const ws = chars.map((c) => ctx.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0) || 1;
  if (o.fit) { const nat = (tot / 100) * (h1 - h0) * 1.08 * H / (1.12 * W), span = z1 - z0; if (nat < span) { const m = (z0 + z1) / 2; z0 = m - nat / 2; z1 = m + nat / 2; } }
  if (o.glow) { ctx.shadowColor = color; ctx.shadowBlur = o.glow; }
  const right = u > 0.5; let acc = 0;   // the right-hand wall reads from far to near, the left from near to far
  for (let i = 0; i < chars.length; i++) {
    const f0 = acc / tot, f1 = (acc + ws[i]) / tot; acc += ws[i];
    const za = right ? z1 - (z1 - z0) * f0 : z0 + (z1 - z0) * f0, zb = right ? z1 - (z1 - z0) * f1 : z0 + (z1 - z0) * f1;
    if (Math.min(za, zb) < -0.8 || chars[i] === ' ') continue;
    const A = P3(u, h1, za), B = P3(u, h1, zb), C = P3(u, h0, za);
    ctx.save(); ctx.transform((B[0] - A[0]) / ws[i], (B[1] - A[1]) / ws[i], (C[0] - A[0]) / 100, (C[1] - A[1]) / 100, A[0], A[1]); ctx.fillText(chars[i], 0, 50); ctx.restore();
  }
  ctx.restore();
}
/* one house of the perfect town: a real box with a pitched roof, its front door facing the road */
function townHouse(side, z, k, t) {
  const a = side < 0 ? -0.7 : 1.12, b = side < 0 ? -0.12 : 1.7, nu = side < 0 ? b : a, fu = side < 0 ? a : b, mid = (a + b) / 2;
  const z0 = z + 0.2, z1 = z + 0.78, ev = 0.5, rg = 0.8, oh = 0.04;
  ctx.globalAlpha = k;
  // lawn, path, picket fence and mailbox
  poly(flatQ(Math.min(nu, nu - side * 0.02), side < 0 ? 0.28 : 0.72, 0.001, z0 + 0.25, z0 + 0.33), '#d8d2c4');
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, 2.5 * SS(z)); ctx.beginPath(); const fu2 = side < 0 ? 0.21 : 0.79;
  for (let zz = z; zz < z + 1; zz += 0.05) { if (zz > z0 + 0.24 && zz < z0 + 0.34) continue; const p = P3(fu2, 0, zz), q = P3(fu2, 0.06, zz); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
  for (const [s0, s1] of [[z, z0 + 0.24], [z0 + 0.34, z + 1]]) { const p = P3(fu2, 0.045, s0), q = P3(fu2, 0.045, s1); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
  ctx.stroke();
  { const mu = side < 0 ? 0.24 : 0.76; box(mu - 0.004, mu + 0.004, 0, 0.09, z0 + 0.2, z0 + 0.208, '#5a4a3a', '#4a3a2a', null); box(mu - 0.016, mu + 0.016, 0.09, 0.12, z0 + 0.18, z0 + 0.23, '#2f5a8a', '#244a72', '#3a6a9a'); }
  // the front of the house, facing the road
  poly(wallQ(nu, 0, ev, z0, z1), '#f6f4ee');
  ctx.strokeStyle = 'rgba(120,110,90,.12)'; ctx.lineWidth = 1; ctx.beginPath(); for (let h = 0.035; h < ev; h += 0.035) { const p = P3(nu, h, z0), q = P3(nu, h, z1); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); } ctx.stroke();
  for (const [w0, w1] of [[z0 + 0.06, z0 + 0.17], [z0 + 0.41, z0 + 0.52]]) {
    poly(wallQ(nu, 0.14, 0.36, w0 - 0.008, w1 + 0.008), '#ffffff'); poly(wallQ(nu, 0.155, 0.345, w0, w1), '#8fbfe2');
    poly(wallQ(nu, 0.25, 0.255, w0, w1), '#ffffff'); poly(wallQ(nu, 0.14, 0.36, w0 - 0.03, w0 - 0.012), '#2f5a3a'); poly(wallQ(nu, 0.14, 0.36, w1 + 0.012, w1 + 0.03), '#2f5a3a');
  }
  poly(wallQ(nu, 0, 0.3, z0 + 0.255, z0 + 0.325), '#ffffff'); poly(wallQ(nu, 0, 0.285, z0 + 0.262, z0 + 0.318), '#b8322a');
  { const kn = P3(nu, 0.14, z0 + 0.31); ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.arc(kn[0], kn[1], Math.max(1, 2.5 * SS(z0)), 0, 7); ctx.fill(); }
  box(Math.min(nu, nu - side * 0.06), Math.max(nu, nu - side * 0.06), 0, 0.025, z0 + 0.24, z0 + 0.34, '#cfc9bb', '#b5afa2', '#dcd6c8');   // the front step
  // the roof slope you can see, then the gable end that faces you
  const eu = nu - side * oh;   // the eave hangs out over the front
  poly([P3(eu, ev - 0.02, z0 - 0.03), P3(mid, rg, z0 - 0.03), P3(mid, rg, z1 + 0.03), P3(eu, ev - 0.02, z1 + 0.03)], '#a8342a');
  ctx.strokeStyle = 'rgba(60,10,8,.25)'; ctx.lineWidth = 1; ctx.beginPath(); for (let f = 0.12; f < 1; f += 0.12) { const uu = eu + (mid - eu) * f, hh = ev - 0.02 + (rg - ev + 0.02) * f, p = P3(uu, hh, z0 - 0.03), q = P3(uu, hh, z1 + 0.03); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); } ctx.stroke();
  poly([P3(a, 0, z0), P3(b, 0, z0), P3(b, ev, z0), P3(mid, rg, z0), P3(a, ev, z0)], '#e7e3d9');
  for (const [p0, p1] of [[a + 0.1, a + 0.2], [b - 0.2, b - 0.1]]) { poly(faceQ(p0 - 0.008, p1 + 0.008, 0.14, 0.36, z0), '#ffffff'); poly(faceQ(p0, p1, 0.155, 0.345, z0), '#8fbfe2'); poly(faceQ(p0, p1, 0.248, 0.256, z0), '#ffffff'); }
  poly(faceQ(mid - 0.05, mid + 0.05, 0.56, 0.68, z0), '#ffffff'); poly(faceQ(mid - 0.04, mid + 0.04, 0.57, 0.67, z0), '#8fbfe2');
  ctx.strokeStyle = '#8a2a22'; ctx.lineWidth = Math.max(1.5, 6 * SS(z0)); ctx.lineJoin = 'round'; ctx.beginPath(); { const p = P3(a - 0.03, ev - 0.02, z0 - 0.03), q = P3(mid, rg + 0.01, z0 - 0.03), r = P3(b + 0.03, ev - 0.02, z0 - 0.03); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(r[0], r[1]); } ctx.stroke();
  box(mid - side * 0.12 - 0.03, mid - side * 0.12 + 0.03, 0.66, 0.92, z1 - 0.16, z1 - 0.1, '#9a5a44', '#7a4434', '#6a3a2c');
  // a tree on the lawn
  { const tp = P3(side < 0 ? 0.06 : 0.94, 0, z + 0.06), s = SS(z + 0.06); ctx.fillStyle = '#6a4a30'; ctx.fillRect(tp[0] - 5 * s, tp[1] - 120 * s, 10 * s, 120 * s); ctx.fillStyle = '#3f8a3a'; ctx.beginPath(); ctx.arc(tp[0], tp[1] - 150 * s, 60 * s, 0, 7); ctx.fill(); ctx.fillStyle = '#56a44a'; ctx.beginPath(); ctx.arc(tp[0] - 18 * s, tp[1] - 168 * s, 34 * s, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
}
/* ---------- the Backrooms (level 0): yellow wallpaper, buzzing lights, doors set into the walls ---------- */
function sceneBackrooms(tr, t) {
  room({ floor: ['#8f7e45', '#4a4022'], ceil: ['#d9d09a', '#6a6236'], wl: ['#d8c574', '#5e5326'], wr: ['#d2bf6c', '#5e5326'] });
  // wallpaper stripes
  ctx.strokeStyle = 'rgba(120,100,40,.25)'; ctx.lineWidth = 1; ctx.beginPath();
  rep(0.06, 120, tr, (z) => { for (const u of [0, 1]) { const a = P3(u, 0, z), b = P3(u, 1, z); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } }); ctx.stroke();
  // ceiling tile grid
  ctx.strokeStyle = 'rgba(90,80,40,.35)'; ctx.beginPath(); for (let u = 0; u <= 1.001; u += 0.25) { const a = P3(u, 1, 0); ctx.moveTo(a[0], a[1]); ctx.lineTo(SV[0], SV[1]); } rep(0.2, 50, tr, (z) => { const a = P3(0, 1, z), b = P3(1, 1, z); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }); ctx.stroke();
  // doors and doorways recessed into both walls
  rep(0.9, 14, tr, (z, i) => {
    for (const u of [0, 1]) {
      if (hr(i, u) < 0.35) continue;
      const d = 0.16, inset = u ? -0.035 : 0.035, open = hr(i, u + 5) < 0.3;
      poly([P3(u, 0, z), P3(u, 0.64, z), P3(u + inset, 0.64, z), P3(u + inset, 0, z)], '#4a4020');          // near reveal (depth of the doorway)
      poly(wallQ(u + inset, 0, 0.64, z, z + d), open ? '#141006' : '#8a6a3a');                                // the door (or a dark doorway)
      if (!open) { poly(wallQ(u + inset, 0.06, 0.3, z + 0.02, z + d - 0.02), null, 'rgba(60,40,15,.5)', 1); poly(wallQ(u + inset, 0.34, 0.58, z + 0.02, z + d - 0.02), null, 'rgba(60,40,15,.5)', 1); const k = P3(u + inset, 0.32, z + d - 0.03); ctx.fillStyle = '#d8c37a'; ctx.beginPath(); ctx.arc(k[0], k[1], Math.max(1, 3 * SS(z)), 0, 7); ctx.fill(); }
      poly(wallQ(u, 0.64, 0.68, z - 0.01, z + d + 0.01), '#b9a55c');                                         // frame top
      poly(wallQ(u, 0, 0.68, z - 0.015, z), '#b9a55c'); poly(wallQ(u, 0, 0.68, z + d, z + d + 0.015), '#b9a55c');
    }
  });
  ceilPanels(tr, 0.45, '#fffbe2', '#fff4c2', { flicker: 0.25, dead: 0.15 });
  rep(3.1, 3, tr, (z) => { const p = P3(0.5, 0.86, z); ctx.fillStyle = '#1f6b3a'; const s = SS(z); ctx.fillRect(p[0] - 26 * s, p[1] - 9 * s, 52 * s, 18 * s); textAt('EXIT', p, 11, '#d9ffe4', s); });
  fogOver('#2a2410', 0.85);
}
/* ---------- the Pitfalls: square holes in the floor that never end, facing you ---------- */
function drawPitfalls(d, t) {
  const top = sy(d.y0), bot = sy(d.y1); if (bot < 0 || top > H) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, Math.max(0, top), W, Math.min(H, bot) - Math.max(0, top)); ctx.clip();
  ctx.fillStyle = '#8f7e45'; ctx.fillRect(0, top, W, bot - top);
  // damp carpet texture
  for (let y = Math.floor((camY - d.y0) / 22) * 22 + d.y0; y < camY + H; y += 22) { const R = rng(Math.floor(y)); ctx.fillStyle = `rgba(60,50,20,${0.06 + R() * 0.08})`; ctx.fillRect(0, sy(y), W, 11); for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(70,58,25,.25)'; ctx.beginPath(); ctx.ellipse(R() * W, sy(y) + R() * 20, 10 + R() * 40, 4 + R() * 10, 0, 0, 7); ctx.fill(); } }
  const size = Math.min(150, CW() * 0.2), gap = size * 1.6, cols = Math.max(2, Math.floor(CW() / gap));
  const x0 = W / 2 - (cols - 1) * gap / 2;
  for (let row = 0; row * gap < d.y1 - d.y0; row++) {
    const wy = d.y0 + 110 + row * gap, cy = sy(wy); if (cy < -size || cy > H + size) continue;
    for (let c = 0; c < cols; c++) {
      if (hr(row * 7 + c, d.seed) < 0.25) continue;
      const cx = x0 + c * gap + (row % 2 ? gap / 4 : -gap / 4), hs = size / 2;
      const vx = cx + (W / 2 - cx) * 0.35, vy = cy + (H * 0.5 - cy) * 0.35; // inner vanishing point shifts as you move: depth
      const rim = [[cx - hs, cy - hs], [cx + hs, cy - hs], [cx + hs, cy + hs], [cx - hs, cy + hs]];
      const inner = (k) => rim.map(([x, y]) => [vx + (x - vx) * k, vy + (y - vy) * k]);
      const sides = [[0, 1, '#cbb96b'], [1, 2, '#9c8c4c'], [2, 3, '#7d6f3a'], [3, 0, '#b3a25a']];
      for (const [a, b, col] of sides) { const g = ctx.createLinearGradient(rim[a][0], rim[a][1], vx, vy); g.addColorStop(0, col); g.addColorStop(0.55, '#3a3216'); g.addColorStop(1, '#000'); poly([rim[a], rim[b], inner(0.05)[b], inner(0.05)[a]], g); }
      // depth rings: the endless drop
      for (let k = 0.82; k > 0.06; k *= 0.72) poly(inner(k), null, `rgba(0,0,0,${0.35 + (1 - k) * 0.4})`, 1);
      poly(inner(0.05), '#000');
      poly(rim, null, '#5e5326', 3);
    }
  }
  // the lights still buzz overhead: soft pools
  for (let i = 0; i < 3; i++) lights.push([W * (0.25 + i * 0.25), (top + bot) / 2, 260, '#fff4c2', 0.12]);
  ctx.restore();
}

/* ---------- Liminality: 24 spaces ---------- */
const LSC = [
  // α Holiday Inn courtyard: overcast sky, hotel wings full of windows, a mown lawn
  (tr, t) => {
    sky('#b9c7cf', '#ece7da', SV[1]); ground('#b8c9a2');
    room({ floor: ['#5f8f45', '#b8c9a2'] });
    rep(0.5, 40, tr, (z, i) => { if (i % 2) poly(flatQ(0.12, 0.88, 0, z, z + 0.25), 'rgba(140,190,100,.35)'); });
    for (const u of [0, 1]) { const p = [P3(u, 0, 0), P3(u, 0.9, 0), [SV[0], SV[1]]]; poly(p, grad(p, '#dccfb2', '#ece7da', 'x')); poly([P3(u, 0, 0), P3(u ? 0.88 : 0.12, 0, 0), [SV[0], SV[1]]], '#cfc8b8'); }
    rep(0.32, 60, tr, (z, i) => { for (const u of [0, 1]) for (let f = 0; f < 4; f++) { const h0 = 0.1 + f * 0.2, lit = hr(i * 4 + f, u) < 0.12, k = fogk(z, 9); ctx.globalAlpha = k; poly(wallQ(u, h0, h0 + 0.12, z, z + 0.16), lit ? '#ffe7a8' : '#46535c', '#efe9da', Math.max(0.5, 2 * SS(z))); ctx.globalAlpha = 1; } });
    fogOver('#ece7da', 0.75);
  },
  // β dreamcore field with strawberry houses
  (tr, t) => {
    sky('#3fa8ff', '#c8ecff', SV[1]); puffs(t, 'rgba(255,255,255,.95)', 6, 20, SV[1] - 40, 8);
    ground('#c9f5a0'); room({ floor: ['#3fcf4a', '#c9f5a0'] });
    rep(0.12, 80, tr, (z, i) => { const p = P3(hr(i, 1) * 1.2 - 0.1, 0, z); ctx.fillStyle = ['#ffffff', '#fff27a', '#ff9ad0'][i % 3]; ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(0.6, 4 * SS(z)), 0, 7); ctx.fill(); });
    rep(0.85, 14, tr, (z, i) => {
      const u = (i % 2 ? 0.16 : 0.84) + (hr(i) - 0.5) * 0.1, b = P3(u, 0, z), s = SS(z), r = 120 * s * (H / 800), x = b[0], y = b[1];
      ctx.globalAlpha = fogk(z, 10);
      ctx.fillStyle = 'rgba(0,60,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r * 0.18, 0, 0, 7); ctx.fill();
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 1.1, r * 0.1, x, y - r * 0.8, r); g.addColorStop(0, '#ff6b7a'); g.addColorStop(1, '#c4122e'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - r * 1.05, y - r * 0.3, x - r * 0.95, y - r * 1.6, x, y - r * 1.5); ctx.bezierCurveTo(x + r * 0.95, y - r * 1.6, x + r * 1.05, y - r * 0.3, x, y); ctx.fill();
      ctx.fillStyle = '#ffe27a'; const R2 = rng(i * 13); for (let k = 0; k < 18; k++) { const a = R2(), bb = R2(); ctx.beginPath(); ctx.ellipse(x + (a - 0.5) * r * 1.3 * (1 - bb * 0.4), y - r * (0.2 + bb * 1.1), r * 0.025, r * 0.045, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#2f9a3a'; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.45; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r * 0.32, y - r * 1.5 + Math.sin(a) * r * 0.12, r * 0.32, r * 0.1, a, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#6a3a1a'; ctx.beginPath(); ctx.moveTo(x - r * 0.16, y); ctx.lineTo(x - r * 0.16, y - r * 0.38); ctx.arc(x, y - r * 0.38, r * 0.16, Math.PI, 0); ctx.lineTo(x + r * 0.16, y); ctx.fill();
      ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(x + r * 0.42, y - r * 0.85, r * 0.13, 0, 7); ctx.fill(); ctx.strokeStyle = '#7a2a1a'; ctx.lineWidth = Math.max(1, r * 0.03); ctx.stroke();
      ctx.globalAlpha = 1;
    });
    fogOver('#e8f8ff', 0.5); ctx.fillStyle = 'rgba(255,170,220,.08)'; ctx.fillRect(0, 0, W, H);
  },
  // γ kids playroom
  (tr, t) => {
    room({ floor: ['#2f6fd8', '#8a9ab8'], ceil: ['#f4f4f0', '#9a9a96'], wl: ['#8fd0ff', '#6a8494'], wr: ['#ffd36b', '#8a8060'] });
    const C = ['#ff4a4a', '#2f6fd8', '#ffd02a', '#3ac25a'];
    rep(0.22, 50, tr, (z, i) => { for (let c = 0; c < 4; c++) if ((c + i) % 2) poly(flatQ(c * 0.25, c * 0.25 + 0.25, 0, z, z + 0.22), C[(c + i) % 4]); });
    for (const u of [0, 1]) { const p = [P3(u, 0.3, 0), P3(u, 0.36, 0), [SV[0], SV[1]]]; poly(p, '#ff6a8a'); }
    ceilPanels(tr, 0.5, '#ffffff', '#ffffff');
    rep(0.8, 12, tr, (z, i) => {
      const u = i % 2 ? 0.06 : 0.66, k = hr(i);
      if (k < 0.4) { box(u, u + 0.28, 0, 0.12, z, z + 0.35, '#ff4a4a', '#c23030', '#e03a3a'); const R2 = rng(i); for (let b = 0; b < 26; b++) { const p = P3(u + R2() * 0.28, 0.12, z + R2() * 0.35); ctx.fillStyle = C[b % 4]; ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(1, 6 * SS(z)), 0, 7); ctx.fill(); } }
      else if (k < 0.7) { box(u + 0.05, u + 0.13, 0, 0.1, z, z + 0.08, C[i % 4], '#00000033', C[(i + 1) % 4]); box(u + 0.15, u + 0.23, 0, 0.1, z + 0.05, z + 0.13, C[(i + 2) % 4], '#00000033', C[(i + 3) % 4]); box(u + 0.1, u + 0.18, 0.1, 0.2, z + 0.02, z + 0.1, C[(i + 1) % 4], '#00000033', C[i % 4]); }
      else { poly([P3(u, 0, z + 0.5), P3(u + 0.22, 0, z + 0.5), P3(u + 0.22, 0.3, z), P3(u, 0.3, z)], '#ffd02a'); box(u, u + 0.22, 0, 0.3, z - 0.05, z, '#ff7a2a', '#d65a1a', '#ff9a4a'); }
    });
    rep(0.6, 20, tr, (z, i) => { const p = P3(i % 2 ? 1 : 0, 0.55, z); textAt('ABCDEFGHIJKLMNOPQRSTUVWXYZ'[((i % 26) + 26) % 26], p, 70, C[((i % 4) + 4) % 4], SS(z)); });
    fogOver('#c8d4e0', 0.55);
  },
  // δ endless airport concourse: windows down the left, gate after gate down the right, each with its own electronic sign
  (tr, t) => {
    room({ floor: ['#56606e', '#262c34'], ceil: ['#f2f4f6', '#a4acb4'], wr: ['#e3e7eb', '#97a1ab'] });
    // patterned airport carpet
    ctx.strokeStyle = 'rgba(160,190,220,.08)'; ctx.lineWidth = 1; ctx.beginPath(); for (let u = 0.04; u < 1; u += 0.09) { const a = P3(u, 0, 0); ctx.moveTo(a[0], a[1]); ctx.lineTo(SV[0], SV[1]); } rep(0.09, 70, tr, (z) => { const a = P3(0, 0, z), b = P3(1, 0, z); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }); ctx.stroke();
    { const p = [P3(0, 0, 0), P3(0, 1, 0), [SV[0], SV[1]]]; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f3a56a'); g.addColorStop(0.55, '#f6d29a'); g.addColorStop(1, '#6c86b0'); poly(p, g); }
    rep(4.5, 3, tr, (z) => { const p = P3(-0.4, 0.55, z); const s = SS(z) * 2; ctx.fillStyle = '#3a4250'; ctx.beginPath(); ctx.ellipse(p[0], p[1], 60 * s, 8 * s, -0.08, 0, 7); ctx.fill(); ctx.fillRect(p[0] - 10 * s, p[1] - 22 * s, 14 * s, 22 * s); });
    rep(0.28, 50, tr, (z) => { const a = P3(0, 0.02, z), b = P3(0, 0.98, z); ctx.strokeStyle = '#2b3138'; ctx.lineWidth = Math.max(1, 9 * SS(z)); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
    { const a = P3(0, 0.08, 0); ctx.strokeStyle = '#2b3138'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(SV[0], SV[1]); ctx.stroke(); }
    // the gates
    rep(1.4, 10, tr, (z, i) => {
      const n = ((i % 60) + 60) % 60 + 1, k = fogk(z, 13), d0 = z + 0.22, d1 = z + 0.44, g0 = z + 0.14, g1 = z + 0.52, dm = (d0 + d1) / 2;
      ctx.globalAlpha = k;
      poly(wallQ(1, 0, 0.5, d0 - 0.025, d1 + 0.025), '#3c4450');                                    // door frame
      poly(wallQ(1, 0, 0.47, d0, d1), '#a8b3be');                                                     // brushed-steel jet-bridge doors
      poly(wallQ(1, 0, 0.47, dm - 0.003, dm + 0.003), '#3c4450');
      for (const [a, b] of [[d0 + 0.025, d0 + 0.08], [d1 - 0.08, d1 - 0.025]]) poly(wallQ(1, 0.26, 0.4, a, b), 'rgba(40,60,90,.75)');
      poly(wallQ(1, 0.49, 0.5, d0 - 0.025, d1 + 0.025), '#c9a227');                                   // painted stripe over the door
      // the electronic sign, mounted on the wall above the door
      poly(wallQ(1, 0.53, 0.72, g0 - 0.012, g1 + 0.012), '#2a313c');
      poly(wallQ(1, 0.542, 0.708, g0, g1), '#06080b');
      wallText('GATE ' + n, 1, 0.63, 0.698, g0 + 0.02, g1 - 0.02, '#ffb21e', { font: '"Courier New", monospace', weight: 700, glow: 6, fit: true });
      const st = hr(i, 5) < 0.55; wallText(st ? 'DELAYED' : 'BOARDING', 1, 0.556, 0.612, g0 + 0.03, g1 - 0.03, st ? '#ff4636' : '#46ff86', { font: '"Courier New", monospace', weight: 700, glow: 5, fit: true });
      ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1; ctx.beginPath(); for (let h = 0.548; h < 0.706; h += 0.012) { const a = P3(1, h, g0), b = P3(1, h, g1); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } ctx.stroke();  // LED rows
      { const c = P3(1, 0.62, (g0 + g1) / 2); lights.push([c[0], c[1], 90 * SS(z), '#ffb21e', 0.22 * k]); }
      // the gate desk in front of it, with a little screen
      box(0.83, 0.95, 0, 0.13, z + 0.26, z + 0.38, '#3a4250', '#2a313c', '#5a616d');
      poly(faceQ(0.86, 0.92, 0.135, 0.2, z + 0.3), '#141a22'); poly(faceQ(0.865, 0.915, 0.142, 0.193, z + 0.3), '#2e6bd8');
      ctx.globalAlpha = 1;
    }, 0.6);
    rep(0.7, 18, tr, (z) => { for (let r = 0; r < 2; r++) { const u = 0.42 + r * 0.17; box(u, u + 0.14, 0, 0.07, z, z + 0.08, '#2a2e34', '#1c2024', '#3a4048'); poly(faceQ(u, u + 0.14, 0.07, 0.14, z + 0.07), '#30353c'); } });
    poly([P3(0.38, 1, 0), P3(0.62, 1, 0), [SV[0], SV[1]]], '#ffffff');
    // hanging wayfinding signs
    rep(4.5, 3, tr, (z) => { const s = SS(z); box(0.36, 0.64, 0.83, 0.92, z, z + 0.015, '#1b2330', '#121821', '#2a3442'); textAt('GATES 1 – 60  →', P3(0.5, 0.875, z), 14, '#ffd02a', s); });
    rep(0.4, 40, tr, (z) => { const p = P3(0.5, 0, z + 0.2); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(p[0] - 30 * SS(z), p[1], 60 * SS(z), 2); });
    fogOver('#d8dde2', 0.7);
  },
  // ε SCP-3008: infinite IKEA
  (tr, t) => {
    room({ floor: ['#8a8a84', '#3a3a36'], ceil: ['#4a4a48', '#1a1a18'], wl: ['#2a2a28', '#121210'], wr: ['#2a2a28', '#121210'] });
    rep(0.6, 30, tr, (z, i) => { const a = P3(0.47, 0, z), b = P3(0.53, 0, z), c = P3(0.5, 0, z + 0.25); poly([a, b, c], 'rgba(255,216,0,.7)'); });
    rep(0.45, 30, tr, (z, i) => {
      for (const side of [0, 1]) {
        const u0 = side ? 0.78 : 0, u1 = side ? 1 : 0.22, k = fogk(z, 8);
        ctx.globalAlpha = k;
        for (const hh of [0, 0.25, 0.5, 0.75]) { poly(faceQ(u0, u1, hh, hh + 0.025, z), '#e0702a'); const R2 = rng(i * 9 + side * 3 + hh * 10); for (let b = 0; b < 3; b++) if (R2() < 0.8) box(u0 + 0.01 + b * 0.07, u0 + 0.065 + b * 0.07, hh + 0.025, hh + 0.025 + 0.08 + R2() * 0.1, z + 0.05, z + 0.3, '#b98a52', '#8a6438', '#caa06a'); }
        poly(faceQ(side ? u0 : u1 - 0.015, side ? u0 + 0.015 : u1, 0, 1, z), '#1f4aa8');
        ctx.globalAlpha = 1;
      }
    });
    rep(1.5, 10, tr, (z, i) => { const s = SS(z); poly(faceQ(0.4, 0.6, 0.86, 0.94, z), '#0a58ca'); textAt(String(((i % 99) + 99) % 99 + 1), P3(0.5, 0.9, z), 34, '#ffd800', s); });
    ceilPanels(tr, 0.7, '#fff8e0', '#fff4c2', { dead: 0.5, u0: 0.45, u1: 0.55 });
    fogOver('#0d0d0c', 0.9);
  },
  // ζ hotel hallway
  (tr, t) => {
    room({ floor: ['#7a1f2a', '#2a0b10'], ceil: ['#efe6d2', '#5a5244'], wl: ['#dccaa4', '#4e4636'], wr: ['#d6c39c', '#4e4636'] });
    ctx.strokeStyle = 'rgba(214,170,80,.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); rep(0.12, 80, tr, (z, i) => { const a = P3(0.25, 0, z), b = P3(0.5, 0, z + 0.06), c = P3(0.75, 0, z); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); }); ctx.stroke();
    for (const u of [0, 1]) { const p = [P3(u, 0.28, 0), P3(u, 0.3, 0), [SV[0], SV[1]]]; poly(p, '#a8895a'); }
    rep(0.55, 30, tr, (z, i) => {
      for (const u of [0, 1]) {
        const zz = z + (u ? 0.27 : 0), k = fogk(zz, 9); ctx.globalAlpha = k;
        poly(wallQ(u, 0, 0.62, zz - 0.012, zz + 0.172), '#efe1c0'); poly(wallQ(u, 0, 0.6, zz, zz + 0.16), '#5a321c');
        const pl = P3(u, 0.5, zz + 0.08); ctx.fillStyle = '#d9b56a'; const s = SS(zz); ctx.fillRect(pl[0] - 8 * s, pl[1] - 4 * s, 16 * s, 8 * s);
        const hd = P3(u, 0.3, zz + 0.135); ctx.beginPath(); ctx.arc(hd[0], hd[1], Math.max(1, 3 * s), 0, 7); ctx.fill();
        const sc = P3(u, 0.66, zz + 0.36); lights.push([sc[0], sc[1], 90 * s, '#ffb860', 0.4 * k]); ctx.fillStyle = '#ffe2a8'; ctx.fillRect(sc[0] - 5 * s, sc[1] - 7 * s, 10 * s, 14 * s);
        ctx.globalAlpha = 1;
      }
    }, 0.5);
    rep(5, 2, tr, (z) => { const s = SS(z); poly(faceQ(0.45, 0.55, 0.88, 0.94, z), '#b31a1a'); textAt('EXIT', P3(0.5, 0.91, z), 14, '#ffd8d8', s); });
    fogOver('#1a120a', 0.85);
  },
  // η the great poolrooms: white tile forever, a shallow pool you can't see the end of, ceiling lost in light
  (tr, t) => {
    const V = [SV[0], SV[1]];
    { const g = ctx.createLinearGradient(0, 0, 0, SV[1]); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e4f4f6'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, SV[1] + 2); }
    ground('#d6eef0'); room({ floor: ['#f4fbfc', '#d6eef0'] });
    floorGrid('rgba(150,190,196,.55)', 0.05, 0.1, tr, -1.6, 2.6, 1);
    const pz = 0.55; // the pool starts a little ahead of you and never ends
    const pp = [P3(0.1, 0, pz), P3(0.9, 0, pz), V];
    { const g = ctx.createLinearGradient(0, pp[0][1], 0, SV[1]); g.addColorStop(0, 'rgba(80,190,205,.75)'); g.addColorStop(1, 'rgba(170,225,232,.6)'); poly(pp, g); }
    ctx.save(); poly(pp, null); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; const c = caustics(); ctx.drawImage(c, 0, SV[1], W, pp[0][1] - SV[1]); ctx.restore();
    floorGrid('rgba(40,120,135,.25)', 0.05, 0.1, tr, 0.1, 0.9, 1);
    poly([P3(0.1, 0, pz - 0.03), P3(0.9, 0, pz - 0.03), P3(0.9, 0, pz), P3(0.1, 0, pz)], '#ffffff');
    { const a = P3(0.3, 0, pz), b = P3(0.3, 0.12, pz - 0.04); ctx.strokeStyle = '#c9d2d6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.moveTo(a[0] + 22, a[1]); ctx.lineTo(b[0] + 22, b[1]); ctx.stroke(); }
    rep(1.1, 16, tr, (z, i) => {
      for (const u of [-0.55, 1.4]) { const k = fogk(z, 12); ctx.globalAlpha = k; box(u, u + 0.16, 0, 3, z, z + 0.16, '#f2fafb', '#dceef0', null);
        ctx.strokeStyle = 'rgba(150,190,196,.5)'; ctx.lineWidth = 1; ctx.beginPath(); for (let h = 0; h < 3; h += 0.06) { const a = P3(u, h, z), b = P3(u + 0.16, h, z); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } ctx.stroke(); ctx.globalAlpha = 1; }
    });
    { const g = ctx.createLinearGradient(0, 0, 0, SV[1] + 40); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, SV[1] + 40); }
    fogOver('#f2fbfc', 0.85, 0.7); grain(0.05);
  },
  // θ empty mall
  (tr, t) => {
    room({ floor: ['#e2d6c2', '#8a8274'], ceil: ['#f4f2ea', '#a8a49a'], wl: ['#efe8da', '#8a8274'], wr: ['#efe8da', '#8a8274'] });
    floorGrid('rgba(140,128,110,.3)', 0.1, 0.18, tr);
    const S = ['#c9302c', '#2a6ad8', '#f0a020', '#2a9a5a', '#8a3ad8', '#e0408a'], N = ['SHOES', 'MUSIC', 'TOYS', 'BOOKS', 'GIFTS', 'CAFE', 'SPORTS', 'BEAUTY'];
    rep(0.7, 22, tr, (z, i) => {
      for (const u of [0, 1]) {
        const k = fogk(z, 9); ctx.globalAlpha = k;
        for (const [h0, h1] of [[0, 0.36], [0.56, 0.86]]) {
          poly(wallQ(u, h0, h1, z, z + 0.6), '#2a3038'); poly(wallQ(u, h0 + 0.02, h1 - 0.05, z + 0.03, z + 0.57), hr(i, u + h0 * 10) < 0.5 ? '#465664' : '#1c2228');
          poly(wallQ(u, h1 - 0.05, h1, z, z + 0.6), S[(((i * 3 + u + (h0 ? 2 : 0)) % 6) + 6) % 6]);
          if (hr(i, u + 7) < 0.4 && !h0) { ctx.strokeStyle = 'rgba(180,180,180,.5)'; ctx.lineWidth = 1; ctx.beginPath(); for (let h = 0.02; h < 0.3; h += 0.03) { const a = P3(u, h, z + 0.03), b = P3(u, h, z + 0.57); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } ctx.stroke(); }
          wallText(N[(((i + u * 3 + (h0 ? 5 : 0)) % 8) + 8) % 8], u, h1 - 0.047, h1 - 0.006, z + 0.04, z + 0.56, '#ffffff', { glow: 4, fit: true });
        }
        ctx.globalAlpha = 1;
      }
      const ub = 0.16; poly(flatQ(0, ub, 0.5, z, z + 0.7), '#d9d2c4'); poly(flatQ(1 - ub, 1, 0.5, z, z + 0.7), '#d9d2c4'); poly(wallQ(ub, 0.5, 0.56, z, z + 0.7), 'rgba(200,230,240,.35)'); poly(wallQ(1 - ub, 0.5, 0.56, z, z + 0.7), 'rgba(200,230,240,.35)');
      if (i % 2) { box(0.45, 0.55, 0, 0.06, z, z + 0.15, '#8a7a62', '#6a5a46', '#9a8a70'); const p = P3(0.5, 0.06, z + 0.07); ctx.fillStyle = '#3a8a3a'; ctx.beginPath(); ctx.arc(p[0], p[1] - 20 * SS(z), 26 * SS(z), 0, 7); ctx.fill(); }
    }, 0.75);
    poly([P3(0.3, 1, 0), P3(0.7, 1, 0), [SV[0], SV[1]]], '#ffffff');
    fogOver('#efe8da', 0.7);
  },
  // ι the perfect town: the same house, over and over, down both sides of the road, forever
  (tr, t) => {
    sky('#3f9cff', '#cfe9ff', SV[1]); puffs(t, 'rgba(255,255,255,.9)', 4, 30, SV[1] - 60, 6);
    ground('#a9d39a'); room({ floor: ['#4fae4a', '#b8d8a8'] });
    poly([P3(0.34, 0, 0), P3(0.66, 0, 0), [SV[0], SV[1]]], '#4a4e54'); poly([P3(0.28, 0, 0), P3(0.34, 0, 0), [SV[0], SV[1]]], '#d8d4cc'); poly([P3(0.66, 0, 0), P3(0.72, 0, 0), [SV[0], SV[1]]], '#d8d4cc');
    rep(0.4, 40, tr, (z) => poly(flatQ(0.495, 0.505, 0, z, z + 0.2), '#ffd02a'));
    rep(0.12, 60, tr, (z) => { for (const u of [0.28, 0.72]) { const a = P3(u, 0, z), b = P3(u + (u < 0.5 ? 0.06 : -0.06), 0, z); ctx.strokeStyle = 'rgba(120,115,105,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } });
    rep(1.0, 14, tr, (z, i) => { const k = fogk(z, 12); for (const side of [-1, 1]) townHouse(side, z, k, t); }, 1.0);
    fogOver('#dff0ff', 0.4);
  },
  // κ school hallway
  (tr, t) => {
    room({ floor: ['#d8d4c8', '#7a776e'], ceil: ['#eeeeea', '#8a8a86'], wl: ['#e6e2d6', '#7a776e'], wr: ['#e6e2d6', '#7a776e'] });
    ctx.fillStyle = 'rgba(60,70,90,.25)'; rep(0.12, 80, tr, (z, i) => { for (let c = 0; c < 8; c++) if ((c + i) % 2) poly(flatQ(c / 8, (c + 1) / 8, 0, z, z + 0.12), 'rgba(60,70,90,.22)'); });
    rep(0.07, 140, tr, (z, i) => { for (const u of [0, 1]) { const k = fogk(z, 8); ctx.globalAlpha = k; poly(wallQ(u, 0.02, 0.52, z, z + 0.065), i % 7 === 3 ? '#c83a3a' : '#2f5fb8'); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.beginPath(); for (let h = 0.4; h < 0.48; h += 0.02) { const a = P3(u, h, z + 0.015), b = P3(u, h, z + 0.05); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } ctx.stroke(); ctx.globalAlpha = 1; } });
    rep(1.3, 10, tr, (z, i) => { const u = i % 2; poly(wallQ(u, 0.6, 0.8, z, z + 0.4), '#b58a5a'); for (let p = 0; p < 4; p++) poly(wallQ(u, 0.63 + (p % 2) * 0.08, 0.7 + (p % 2) * 0.08, z + 0.05 + p * 0.08, z + 0.12 + p * 0.08), ['#fff07a', '#ff9ad0', '#9ad8ff', '#ffffff'][p]); }, 0.45);
    ceilPanels(tr, 0.45, '#ffffff', '#f4f8ff', { dead: 0.1 });
    fogOver('#3a3a36', 0.7);
  },
  // λ underground parking garage
  (tr, t) => {
    room({ floor: ['#5a5a58', '#1a1a1a'], ceil: ['#4a4a48', '#141414'], wl: ['#5e5e5a', '#181818'], wr: ['#5e5e5a', '#181818'], ch: 0.82 });
    rep(0.35, 50, tr, (z) => { for (const u of [0.1, 0.9]) { const a = P3(u - 0.08, 0, z), b = P3(u + 0.08, 0, z); ctx.strokeStyle = 'rgba(240,240,230,.7)'; ctx.lineWidth = Math.max(1, 3 * SS(z)); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } });
    rep(0.5, 40, tr, (z) => poly(flatQ(0.49, 0.51, 0, z, z + 0.25), 'rgba(240,210,40,.8)'));
    rep(0.4, 40, tr, (z) => poly(flatQ(-0.2, 1.2, 0.82, z, z + 0.05), '#3a3a38'));
    rep(1.0, 16, tr, (z, i) => { for (const u of [0.2, 0.72]) { const k = fogk(z, 7); ctx.globalAlpha = k; box(u, u + 0.08, 0, 0.82, z, z + 0.08, '#8a8a84', '#6a6a66', null); for (let s = 0; s < 6; s++) poly(faceQ(u + s * 0.0133, u + (s + 1) * 0.0133, 0, 0.08, z), s % 2 ? '#111' : '#f0c020'); textAt('P' + (3 + (((i % 7) + 7) % 7)), P3(u + 0.04, 0.5, z), 18, '#2a2a28', SS(z)); ctx.globalAlpha = 1; } });
    rep(0.8, 20, tr, (z) => { const p = P3(0.5, 0.82, z); lights.push([p[0], p[1] + 10, 160 * SS(z), '#ffb04a', 0.35 * fogk(z, 7)]); poly(flatQ(0.46, 0.54, 0.81, z, z + 0.08), '#ffd890'); });
    fogOver('#0a0a0a', 0.92);
  },
  // μ empty subway station
  (tr, t) => {
    room({ floor: ['#b8b4aa', '#4a4844'], ceil: ['#d8d8d2', '#3a3a38'], wl: ['#eef0ee', '#5a5c5a'], wr: ['#1e2022', '#080808'] });
    poly([P3(0.6, 0, 0), P3(1.6, 0, 0), [SV[0], SV[1]]], '#151515');
    for (const u of [0.72, 0.86]) { const a = P3(u, 0, 0); ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(SV[0], SV[1]); ctx.stroke(); }
    rep(0.12, 80, tr, (z) => poly(flatQ(0.68, 0.9, 0, z, z + 0.03), '#3a2a1a'));
    poly([P3(0.56, 0, 0), P3(0.6, 0, 0), [SV[0], SV[1]]], '#f0d020');
    ctx.strokeStyle = 'rgba(150,160,160,.35)'; ctx.lineWidth = 1; ctx.beginPath(); for (let h = 0; h <= 1; h += 0.05) { const a = P3(0, h, 0); ctx.moveTo(a[0], a[1]); ctx.lineTo(SV[0], SV[1]); } ctx.stroke();
    rep(1.2, 12, tr, (z, i) => { poly(wallQ(0, 0.45, 0.6, z, z + 0.5), '#123a8a'); wallText('ECHO ST', 0, 0.475, 0.575, z + 0.03, z + 0.47, '#ffffff', { fit: true }); box(0.05, 0.12, 0, 0.08, z + 0.6, z + 0.9, '#6a4a2a', '#4a3420', '#8a6a42'); }, 0.95);
    ceilPanels(tr, 0.5, '#f8fff8', '#eaffea', { u0: 0.15, u1: 0.4, flicker: 0.15 });
    fogOver('#050505', 0.9);
  },
  // ν laundromat at night
  (tr, t) => {
    room({ floor: ['#c8ccd0', '#4a4e52'], ceil: ['#eaeef0', '#5a5e62'], wl: ['#9ad0d8', '#2a3a40'], wr: ['#9ad0d8', '#2a3a40'] });
    floorGrid('rgba(80,90,100,.3)', 0.1, 0.1, tr);
    rep(0.22, 50, tr, (z, i) => {
      for (const side of [0, 1]) {
        const u0 = side ? 0.86 : 0, u1 = side ? 1 : 0.14, k = fogk(z, 7); ctx.globalAlpha = k;
        box(u0, u1, 0, 0.3, z, z + 0.2, '#f2f4f6', '#d6dadc', '#ffffff');
        const fu = side ? u0 : u1, c = P3(fu, 0.15, z + 0.1), r = 26 * SS(z + 0.1);
        ctx.fillStyle = '#1a2a30'; ctx.beginPath(); ctx.ellipse(c[0], c[1], r * 0.45, r, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#b8c0c4'; ctx.lineWidth = Math.max(1, 3 * SS(z)); ctx.stroke();
        if (hr(i, side) < 0.4) { ctx.fillStyle = ['#ff6a6a', '#6ab0ff', '#ffd36a'][(((i % 3) + 3) % 3)]; ctx.beginPath(); ctx.ellipse(c[0], c[1] + Math.sin(t * 9 + i) * r * 0.3, r * 0.3, r * 0.4, t * 5, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
    });
    rep(2.6, 4, tr, (z) => { box(0.42, 0.58, 0, 0.42, z, z + 0.12, '#1a1a2a', '#10101a', null); poly(faceQ(0.44, 0.56, 0.18, 0.38, z), '#5affd6'); const p = P3(0.5, 0.3, z); lights.push([p[0], p[1], 120 * SS(z), '#5affd6', 0.35]); });
    ceilPanels(tr, 0.4, '#ffffff', '#e6faff', { flicker: 0.2 });
    fogOver('#0a1a24', 0.85);
  },
  // ξ office floor at night
  (tr, t) => {
    room({ floor: ['#4a5868', '#1a2028'], ceil: ['#d8dce0', '#4a4e52'], wl: ['#c8ccd0', '#3a3e42'], wr: ['#c8ccd0', '#3a3e42'] });
    ctx.strokeStyle = 'rgba(90,90,90,.4)'; ctx.lineWidth = 1; ctx.beginPath(); for (let u = 0; u <= 1.001; u += 0.125) { const a = P3(u, 1, 0); ctx.moveTo(a[0], a[1]); ctx.lineTo(SV[0], SV[1]); } rep(0.15, 60, tr, (z) => { const a = P3(0, 1, z), b = P3(1, 1, z); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }); ctx.stroke();
    rep(0.5, 30, tr, (z, i) => {
      for (const [u0, u1] of [[0.02, 0.34], [0.66, 0.98]]) {
        const k = fogk(z, 8); ctx.globalAlpha = k;
        box(u0, u1, 0, 0.3, z, z + 0.04, '#8a96a4', '#6a7684', '#aab4c0'); box(u0 < 0.5 ? u1 - 0.03 : u0, u0 < 0.5 ? u1 : u0 + 0.03, 0, 0.3, z, z + 0.45, '#8a96a4', '#6a7684', '#aab4c0');
        if (hr(i, u0 * 10) < 0.5) { const m = P3((u0 + u1) / 2, 0.34, z + 0.2); ctx.fillStyle = '#9ad8ff'; const s = SS(z + 0.2); ctx.fillRect(m[0] - 14 * s, m[1] - 9 * s, 28 * s, 18 * s); lights.push([m[0], m[1], 50 * s, '#9ad8ff', 0.4]); }
        ctx.globalAlpha = 1;
      }
    }, 0.5);
    ceilPanels(tr, 0.5, '#ffffff', '#f4f8ff', { dead: 0.55, u0: 0.4, u1: 0.6 });
    fogOver('#10141a', 0.85);
  },
  // ο gas station at night on an empty road
  (tr, t) => {
    sky('#02040c', '#141a2e', SV[1]); ctx.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { ctx.globalAlpha = 0.3 + hr(i, 2) * 0.7; ctx.fillRect(hr(i, 3) * W, hr(i, 4) * SV[1] * 0.9, 1.5, 1.5); } ctx.globalAlpha = 1;
    ground('#0a0a0c'); room({ floor: ['#1a1c20', '#0a0a0c'] });
    ctx.fillStyle = '#050608'; ctx.beginPath(); ctx.moveTo(0, SV[1]); for (let x = 0; x <= SV[0] - 40; x += 14) ctx.lineTo(x, SV[1] - 10 - hr(x, 5) * 28); ctx.lineTo(SV[0] - 40, SV[1]); ctx.fill();
    poly([P3(0.3, 0, 0), P3(0.7, 0, 0), [SV[0], SV[1]]], '#24262a');
    rep(0.4, 40, tr, (z) => poly(flatQ(0.495, 0.505, 0, z, z + 0.2), '#d8d8c0'));
    rep(3.2, 4, tr, (z, i) => {
      box(0.78, 1.5, 0.55, 0.6, z, z + 0.8, '#e8e8e0', null, '#ffffff');
      poly(flatQ(0.78, 1.5, 0.55, z, z + 0.8), '#fffef0');
      const p = P3(1.0, 0.3, z + 0.4); lights.push([p[0], p[1], 380 * SS(z), '#fff1c8', 0.55]);
      for (const u of [0.86, 1.06]) { box(u, u + 0.06, 0, 0.18, z + 0.3, z + 0.42, '#c82a2a', '#8a1a1a', '#e04040'); poly(faceQ(u + 0.01, u + 0.05, 0.1, 0.15, z + 0.3), '#7af0ff'); }
      box(1.15, 1.6, 0, 0.32, z + 1.0, z + 1.6, '#2a2c30', '#1a1c20', null); poly(faceQ(1.18, 1.58, 0.05, 0.25, z + 1.0), '#fff0a8');
      textAt('OPEN 24H', P3(1.37, 0.29, z + 1.0), 16, '#ff4a4a', SS(z + 1));
    });
    rep(0.9, 12, tr, (z) => { const a = P3(0.25, 0, z), b = P3(0.25, 0.5, z); ctx.strokeStyle = '#3a3c40'; ctx.lineWidth = Math.max(1, 4 * SS(z)); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); lights.push([b[0], b[1], 90 * SS(z), '#ffb860', 0.3]); });
    fogOver('#020306', 0.9);
  },
  // π the endless stairwell: concrete flights going down and down, a numbered landing after every one
  (tr, t) => {
    // the view is tilted to look down along the stairs: heights here are measured from the slope of the flights
    const N = 9, dz = 0.1, dh = 0.06, L = 0.5, per = N * dz + L, Sa = N * dh / per, rise = dh - Sa * dz;
    room({ floor: ['#77736a', '#1a1916'], ceil: ['#5a574f', '#141310'], wl: ['#a9a59a', '#262420'], wr: ['#a4a094', '#262420'], ch: 1.05 });
    for (const u of [0, 1]) { poly([P3(u, 0.27, 0), P3(u, 0.31, 0), [SV[0], SV[1]]], '#5d7a58'); poly([P3(u, 0, 0), P3(u, 0.03, 0), [SV[0], SV[1]]], '#4a4740'); }  // painted stripe + skirting
    rep(per, 9, tr, (z, i) => {
      const k = fogk(z, 9), zL = z + N * dz, hL = -N * rise, floorNo = ((i % 900) + 900) % 900 + 1;
      ctx.globalAlpha = k;
      // the landing at the bottom of this flight, with a fire door and the floor number painted on the wall
      poly([P3(0, hL, zL), P3(1, hL, zL), P3(1, 0, z + per), P3(0, 0, z + per)], '#6e6a61');
      poly(wallQ(1, hL, hL + 0.56, zL + 0.1, zL + 0.36), '#7b2f24'); poly(wallQ(1, hL + 0.34, hL + 0.47, zL + 0.15, zL + 0.21), '#1d2730'); poly(wallQ(1, hL + 0.25, hL + 0.27, zL + 0.13, zL + 0.33), '#c9c4b8');
      wallText('FLOOR', 0, hL + 0.5, hL + 0.55, zL + 0.04, zL + 0.46, '#d8d2c2', { fit: true });
      wallText('B' + floorNo, 0, hL + 0.3, hL + 0.48, zL + 0.04, zL + 0.46, '#e9e3d2', { fit: true });
      { const lp = P3(1, hL + 0.68, zL + 0.23), s = SS(zL); ctx.fillStyle = '#fff6d8'; ctx.fillRect(lp[0] - 9 * s, lp[1] - 5 * s, 18 * s, 10 * s); lights.push([lp[0], lp[1], 260 * s, '#fff1c8', 0.45 * k]); }
      // the flight: treads, each with a yellow anti-slip edge, stepping down into the dark
      for (let j = N - 1; j >= 0; j--) {
        const z0 = z + j * dz, z1 = z0 + dz, hn = -j * rise, hf = hn + Sa * dz;
        poly([P3(0.035, hn, z0), P3(0.965, hn, z0), P3(0.965, hf, z1), P3(0.035, hf, z1)], j % 2 ? '#8a867c' : '#837f75');
        poly([P3(0.035, hn, z0), P3(0.965, hn, z0), P3(0.965, hn + Sa * dz * 0.35, z0 + dz * 0.35), P3(0.035, hn + Sa * dz * 0.35, z0 + dz * 0.35)], 'rgba(20,18,14,.35)');
        poly([P3(0.035, hf - 0.004, z1 - 0.014), P3(0.965, hf - 0.004, z1 - 0.014), P3(0.965, hf, z1), P3(0.035, hf, z1)], '#d4a82a');
      }
      ctx.globalAlpha = 1;
    }, 1.2);
    // handrails on both walls, and their brackets
    for (const u of [0.025, 0.975]) { const a = P3(u, 0.44, 0), b = P3(u, 0.44, 0.02); ctx.strokeStyle = '#2e3a44'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(SV[0], SV[1]); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b[0], b[1] - 2); ctx.lineTo(SV[0], SV[1]); ctx.stroke(); }
    rep(0.35, 40, tr, (z) => { for (const [u, w] of [[0.025, 0], [0.975, 1]]) { const a = P3(u, 0.44, z), b = P3(w, 0.4, z); ctx.strokeStyle = '#2e3a44'; ctx.lineWidth = Math.max(1, 3 * SS(z)); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } });
    // pipes along the ceiling
    for (const [u, c] of [[0.2, '#6a3a2a'], [0.26, '#556066']]) { const a = P3(u, 1.0, 0); ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(SV[0], SV[1]); ctx.stroke(); }
    fogOver('#0e0d0b', 0.9, 0.55);
  },
  // ρ hospital corridor
  (tr, t) => {
    room({ floor: ['#c8d6d0', '#5a6a64'], ceil: ['#f2f6f4', '#7a8682'], wl: ['#cfeede', '#5a6a64'], wr: ['#cfeede', '#5a6a64'] });
    for (const u of [0, 1]) { poly([P3(u, 0.45, 0), P3(u, 1, 0), [SV[0], SV[1]]], u ? '#f2f6f4' : '#eef4f2'); poly([P3(u, 0.34, 0), P3(u, 0.37, 0), [SV[0], SV[1]]], '#b8c4c0'); }
    rep(0.18, 60, tr, (z) => { const p = P3(0.5, 0, z); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(p[0] - 50 * SS(z), p[1], 100 * SS(z), Math.max(1, 3 * SS(z))); });
    rep(0.9, 16, tr, (z, i) => { for (const u of [0, 1]) { const zz = z + u * 0.45, k = fogk(zz, 9); ctx.globalAlpha = k; poly(wallQ(u, 0, 0.64, zz - 0.015, zz + 0.315), '#e8f2ee'); poly(wallQ(u, 0, 0.62, zz, zz + 0.3), '#8ab8c8'); poly(wallQ(u, 0.38, 0.52, zz + 0.04, zz + 0.12), '#dff4ff'); poly(wallQ(u, 0, 0.62, zz + 0.148, zz + 0.152), '#5a7a88'); ctx.globalAlpha = 1; } }, 0.8);
    rep(1.8, 8, tr, (z) => { for (let c = 0; c < 4; c++) box(0.04, 0.12, 0, 0.1, z + c * 0.1, z + c * 0.1 + 0.08, '#3a7a9a', '#2a5a72', '#4a8aaa'); });
    ceilPanels(tr, 0.4, '#ffffff', '#eafff4');
    rep(4, 2, tr, (z) => { poly(faceQ(0.42, 0.58, 0.86, 0.94, z), '#1a4a7a'); textAt('WARD 7', P3(0.5, 0.9, z), 16, '#ffffff', SS(z)); });
    fogOver('#d8e8e2', 0.6);
  },
  // σ empty cinema: rows forever, the blank screen never gets closer
  (tr, t) => {
    room({ floor: ['#3a0e12', '#120406'], ceil: ['#1a0608', '#0a0204'], wl: ['#5a141a', '#140406'], wr: ['#5a141a', '#140406'] });
    const sc = faceQ(0.12, 0.88, 0.32, 0.92, 9), flick = 0.85 + Math.sin(t * 23) * 0.05 + Math.sin(t * 7) * 0.05; poly(sc, `rgba(240,240,255,${flick})`); const c = P3(0.5, 0.62, 9); lights.push([c[0], c[1], W * 0.5, '#dfe4ff', 0.35 * flick]);
    rep(0.32, 40, tr, (z, i) => { const k = fogk(z, 9); ctx.globalAlpha = k; box(0.06, 0.94, 0, 0.1, z, z + 0.2, '#2a0a0c', '#1a0608', '#3a0e10'); for (let s = 0; s < 14; s++) { const u = 0.07 + s * 0.062; poly(faceQ(u, u + 0.055, 0.1, 0.22, z + 0.15), '#9a1a24'); poly(faceQ(u + 0.005, u + 0.05, 0.2, 0.22, z + 0.15), '#c22a34'); } ctx.globalAlpha = 1; });
    rep(0.8, 20, tr, (z) => { for (const u of [0, 1]) { const p = P3(u, 0.6, z); lights.push([p[0], p[1], 60 * SS(z), '#ffb04a', 0.35]); } });
    fogOver('#050102', 0.6, 0.45);
  },
  // τ indoor waterpark
  (tr, t) => {
    room({ floor: ['#e8f4f4', '#9ac8cc'], ceil: ['#f0fbff', '#a8d8e0'], wl: ['#bfe8f0', '#6aa8b8'], wr: ['#bfe8f0', '#6aa8b8'] });
    floorGrid('rgba(120,170,180,.35)', 0.08, 0.1, tr);
    rep(1.2, 12, tr, (z, i) => { const pp = flatQ(0.2, 0.8, 0, z, z + 0.6); const g = ctx.createLinearGradient(0, pp[0][1], 0, pp[2][1]); g.addColorStop(0, 'rgba(40,190,215,.85)'); g.addColorStop(1, 'rgba(120,220,235,.8)'); poly(pp, g); ctx.save(); poly(pp, null); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3; const b = [pp[2][1], pp[0][1]]; ctx.drawImage(caustics(), 0, b[0], W, b[1] - b[0]); ctx.restore(); }, 0.65);
    rep(2.4, 6, tr, (z, i) => {
      const col = ['#ffd02a', '#ff4a6a', '#2a8aff'][(((i % 3) + 3) % 3)], side = i % 2 ? 1 : 0;
      ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.beginPath();
      for (let k = 0; k <= 24; k++) { const f = k / 24, u = side ? 0.95 - Math.sin(f * 6) * 0.18 : 0.05 + Math.sin(f * 6) * 0.18, p = P3(u, 0.9 - f * 0.85, z + f * 1.6); k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
      ctx.lineWidth = Math.max(2, 34 * SS(z + 0.8)); ctx.stroke(); ctx.lineCap = 'butt';
    });
    rep(1.6, 8, tr, (z) => { for (const u of [0.04, 0.96]) { const a = P3(u, 0, z), b = P3(u, 0.45, z); ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = Math.max(1, 10 * SS(z)); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.fillStyle = '#2aa84a'; for (let l = 0; l < 6; l++) { const ang = l * 1.05; ctx.beginPath(); ctx.ellipse(b[0] + Math.cos(ang) * 30 * SS(z), b[1] + Math.sin(ang) * 10 * SS(z), 34 * SS(z), 8 * SS(z), ang, 0, 7); ctx.fill(); } } });
    fogOver('#e6f8fa', 0.6);
  },
  // υ bowling alley at night
  (tr, t) => {
    room({ floor: ['#1a1024', '#06040a'], ceil: ['#120a1a', '#040206'], wl: ['#2a1238', '#08040c'], wr: ['#2a1238', '#08040c'] });
    for (let l = 0; l < 6; l++) { const u0 = 0.06 + l * 0.15; const p = [P3(u0, 0, 0), P3(u0 + 0.12, 0, 0), P3(u0 + 0.12, 0, 7), P3(u0, 0, 7)]; const g = ctx.createLinearGradient(0, H, 0, SV[1]); g.addColorStop(0, '#d8a060'); g.addColorStop(1, '#3a2410'); poly(p, g); poly([P3(u0 + 0.12, 0, 0), P3(u0 + 0.15, 0, 0), P3(u0 + 0.15, 0, 7), P3(u0 + 0.12, 0, 7)], '#0a0a0a'); for (let k = 0; k < 10; k++) { const pin = P3(u0 + 0.02 + (k % 4) * 0.027 + (k > 3 ? 0.013 : 0), 0, 7 - Math.floor(k / 4) * 0.05); ctx.fillStyle = '#f4f4f4'; ctx.fillRect(pin[0] - 1.5, pin[1] - 7, 3, 7); } }
    rep(0.6, 30, tr, (z) => { ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1; ctx.beginPath(); for (let l = 0; l < 6; l++) { const p = P3(0.12 + l * 0.15, 0, z); ctx.moveTo(p[0] - 3, p[1]); ctx.lineTo(p[0] + 3, p[1]); } ctx.stroke(); });
    rep(0.5, 30, tr, (z, i) => { const c = ['#ff4ae0', '#4ae0ff', '#ffe04a'][(((i % 3) + 3) % 3)]; poly(flatQ(0.1, 0.9, 1, z, z + 0.04), c); const p = P3(0.5, 1, z); lights.push([p[0], p[1] + 20, 200 * SS(z), c, 0.3 * fogk(z, 6)]); });
    fogOver('#05020a', 0.8);
  },
  // φ abandoned arcade
  (tr, t) => {
    room({ floor: ['#0c0c30', '#040410'], ceil: ['#08080e', '#020204'], wl: ['#14141e', '#040408'], wr: ['#14141e', '#040408'] });
    rep(0.1, 80, tr, (z, i) => { for (let k = 0; k < 3; k++) { const p = P3(hr(i, k) * 1.2 - 0.1, 0, z); ctx.fillStyle = ['#ff4ae0', '#4affd0', '#ffe04a', '#6a7aff'][k + (i & 1)]; ctx.fillRect(p[0], p[1], Math.max(1, 6 * SS(z)), Math.max(1, 2 * SS(z))); } });
    rep(0.3, 40, tr, (z, i) => {
      for (const side of [0, 1]) {
        const u0 = side ? 0.86 : 0.02, u1 = side ? 0.98 : 0.14, on = hr(i, side) > 0.3, c = ['#ff4a8a', '#4ad8ff', '#8aff4a', '#ffb84a', '#b84aff'][(((i * 2 + side) % 5) + 5) % 5], k = fogk(z, 7);
        ctx.globalAlpha = k; box(u0, u1, 0, 0.48, z, z + 0.22, '#1a1a2a', '#10101c', '#22223a');
        const fu = side ? u0 : u1; poly(wallQ(fu, 0.26, 0.4, z + 0.03, z + 0.19), on ? c : '#0a0a10'); poly(wallQ(fu, 0.42, 0.48, z, z + 0.22), on ? '#ffffff' : '#222');
        if (on && Math.sin(t * 6 + i) > -0.6) { const p = P3(fu, 0.33, z + 0.11); lights.push([p[0], p[1], 70 * SS(z), c, 0.45 * k]); }
        ctx.globalAlpha = 1;
      }
    });
    fogOver('#020206', 0.85);
  },
  // χ highway tunnel: sodium lights rushing overhead
  (tr, t) => {
    room({ floor: ['#2a2a2c', '#0a0a0a'], wl: ['#c8b88a', '#2a2418'], wr: ['#c8b88a', '#2a2418'], ceil: ['#3a3630', '#0a0908'] });
    rep(0.35, 50, tr, (z) => { for (const u of [0.34, 0.66]) poly(flatQ(u - 0.006, u + 0.006, 0, z, z + 0.16), '#f0f0f0'); });
    for (const u of [0.04, 0.96]) { const a = P3(u, 0, 0); ctx.strokeStyle = '#e0c040'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(SV[0], SV[1]); ctx.stroke(); }
    rep(0.22, 60, tr, (z) => { for (const u of [0.18, 0.82]) { poly(flatQ(u - 0.03, u + 0.03, 0.98, z, z + 0.06), '#ffcc66'); const p = P3(u, 0.98, z + 0.03); lights.push([p[0], p[1] + 10, 130 * SS(z), '#ff9a2a', 0.3 * fogk(z, 7)]); } });
    rep(2.5, 4, tr, (z) => { poly(wallQ(0, 0.35, 0.5, z, z + 0.15), '#1a7a3a'); wallText('SOS', 0, 0.37, 0.48, z + 0.01, z + 0.14, '#ffffff', { fit: true }); });
    fogOver('#0a0604', 0.85);
  },
  // ψ supermarket after closing
  (tr, t) => {
    room({ floor: ['#eef0ee', '#8a8c8a'], ceil: ['#e8eae8', '#4a4c4a'], wl: ['#dadcda', '#5a5c5a'], wr: ['#dadcda', '#5a5c5a'] });
    rep(0.14, 60, tr, (z) => { const p = P3(0.5, 0, z); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(p[0] - 40 * SS(z), p[1], 80 * SS(z), Math.max(1, 2 * SS(z))); });
    rep(0.18, 60, tr, (z, i) => {
      for (const side of [0, 1]) {
        const u0 = side ? 0.8 : 0, u1 = side ? 1 : 0.2, fu = side ? u0 : u1, k = fogk(z, 8); ctx.globalAlpha = k;
        box(u0, u1, 0, 0.56, z, z + 0.18, '#f4f4f2', '#c8cac8', null);
        for (let sh = 0; sh < 5; sh++) { const h0 = 0.04 + sh * 0.105; poly(wallQ(fu, h0, h0 + 0.015, z, z + 0.18), '#9a9c9a'); for (let p = 0; p < 4; p++) poly(wallQ(fu, h0 + 0.015, h0 + 0.075, z + p * 0.045 + 0.004, z + p * 0.045 + 0.04), ['#e8402a', '#2a7ad8', '#f0c020', '#3ab05a', '#ff8a2a', '#9a4ad8'][(((i * 7 + sh * 3 + p + side) % 6) + 6) % 6]); }
        ctx.globalAlpha = 1;
      }
    });
    rep(1.4, 8, tr, (z, i) => { poly(faceQ(0.42, 0.58, 0.8, 0.88, z), '#c8282a'); textAt('AISLE ' + ((((i % 30) + 30) % 30) + 1), P3(0.5, 0.84, z), 14, '#ffffff', SS(z)); });
    ceilPanels(tr, 0.4, '#ffffff', '#ffffff', { dead: 0.5 });
    fogOver('#1a1c1a', 0.75);
  },
  // ω the white room: no walls, no ceiling, no end. White floor, white light, and one door standing on its own
  (tr, t, d) => {
    // the door is fixed to the floor: it starts far away, and every rhyme walks you closer to it
    if (dfx && dfx.k === d.k) return whiteRoom(dfx.trp, t, dfx.open, dfx.walk);
    let trp;
    if (mode === 'play') { const prog = clamp((step - firstStep(d.k) + 1) / PACE.w, 0, 1), tgt = 0.6 + prog * 4.3; if (omegaK !== d.k) { omegaK = d.k; omegaT = tgt; } omegaT += (tgt - omegaT) * 0.05; trp = omegaT; }
    else trp = 0.6 + clamp((camY + H * focus - d.y0) / (d.y1 - d.y0), 0, 1) * 4.3;   // exploring: it comes closer as you scroll down
    whiteRoom(trp, t, 0.22, 0);
  },
];
/* the white room, seen from depth trp along the floor. The door stands at depth DOOR_Z, open by `open` (radians) */
const DOOR_Z = 5.5;
const TR_THROUGH = 90 * 0.0032;   // how α+1 looks when you arrive: its view from 90px below its top edge
function whiteRoom(trp, t, open, walk) {
  const rz = DOOR_Z - trp, ux = (1.08 * H) / (1.12 * W), hh = 0.68, dw = 0.3 * ux, fr = 0.035 * ux, u0 = 0.5 - dw / 2, u1 = 0.5 + dw / 2;
  const hole = [P3(u0, 0, rz), P3(u1, 0, rz), P3(u1, hh, rz), P3(u0, hh, rz)];
  // once the doorway covers the whole screen, you're through: from here on it's simply the next space
  if (walk > 0 && hole[3][0] <= 0 && hole[2][0] >= W && hole[3][1] <= 0 && hole[0][1] >= H) { LSC[0](TR_THROUGH, t); return true; }
  { const g = ctx.createLinearGradient(0, 0, 0, SV[1] + 2); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f1f0ec'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, SV[1] + 2); }
  { const g = ctx.createLinearGradient(0, SV[1], 0, H); g.addColorStop(0, '#e9e8e3'); g.addColorStop(0.25, '#f2f1ed'); g.addColorStop(1, '#fbfbf9'); ctx.fillStyle = g; ctx.fillRect(0, SV[1], W, H - SV[1]); }
  floorGrid('rgba(160,158,150,.2)', 0.25, 0.25, trp, -6, 7, 1);
  { const g = ctx.createLinearGradient(0, SV[1] - 30, 0, SV[1] + 60); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.45, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, SV[1] - 30, W, 90); }
  if (rz > 0.05) poly([P3(u0 - fr, 0, rz), P3(u1 + fr * 3, 0, rz), P3(u1 + 0.45 * ux, 0, rz + 0.9), P3(u0 + 0.2 * ux, 0, rz + 0.9)], 'rgba(120,118,110,.16)');   // shadow on the floor
  // through the doorway: dark while it's shut; once it opens, the next space is in there
  poly(hole, '#121214');
  if (open > 0.3) {
    // the space beyond starts out small and far away, and reaches its real size exactly as the doorway fills the screen
    const s = SS(rz), s0 = dfx ? SS(DOOR_Z - dfx.trp0) : s, sThrough = Math.max(0.46 / (0.46 - (1.04 - 1.08 * hh)), 0.5 / (0.56 * dw));
    const nL = lights.length, cx = (hole[0][0] + hole[1][0]) / 2, cy = (hole[0][1] + hole[2][1]) / 2;
    const xs = hole.map((q) => q[0]), ys = hole.map((q) => q[1]), hx0 = Math.min(...xs), hx1 = Math.max(...xs), hy0 = Math.min(...ys), hy1 = Math.max(...ys);
    const cover = Math.max((cx - hx0) / cx, (hx1 - cx) / (W - cx), (cy - hy0) / cy, (hy1 - cy) / (H - cy));   // never smaller than the doorway
    const sc = clamp(Math.max(0.55 + 0.45 * clamp((s - s0) / Math.max(0.01, sThrough - s0), 0, 1), cover), 0, 1);
    ctx.save(); poly(hole, null); ctx.clip(); ctx.globalAlpha = Math.min(1, (open - 0.3) * 1.4);
    ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy); LSC[0](TR_THROUGH, t); ctx.restore();
    lights.length = nL;   // its lights stay inside the doorway
  } else poly([P3(u0 + dw * 0.5, 0, rz + 0.01), P3(u1, 0, rz + 0.01), P3(u1, hh, rz + 0.01), P3(u0 + dw * 0.5, hh, rz + 0.01)], `rgba(255,236,190,${0.05 + Math.sin(t * 0.7) * 0.02})`);
  // frame: two posts and a head, with a little depth
  box(u0 - fr, u0, 0, hh + fr, rz - 0.02, rz + 0.04, '#dddbd5', '#c4c2bc', '#ebe9e3');
  box(u1, u1 + fr, 0, hh + fr, rz - 0.02, rz + 0.04, '#dddbd5', '#c4c2bc', '#ebe9e3');
  box(u0 - fr, u1 + fr, hh, hh + fr, rz - 0.02, rz + 0.04, '#dddbd5', '#c4c2bc', '#ebe9e3');
  // the door, hinged on the left, swinging away from you
  const ex = u0 + dw * Math.cos(open), ez = rz + dw * Math.sin(open);
  const leaf = [P3(u0, 0.004, rz + 0.01), P3(u0, hh - 0.006, rz + 0.01), P3(ex, hh - 0.006, ez + 0.01), P3(ex, 0.004, ez + 0.01)];
  poly(leaf, open > 1 ? '#d9d7d1' : '#f3f2ee', 'rgba(150,148,140,.6)', 1);
  for (const [h0, h1] of [[0.06, 0.3], [0.38, 0.62]]) { const pi = (f, h) => P3(u0 + (ex - u0) * f, h, rz + 0.01 + (ez - rz) * f); poly([pi(0.15, h0), pi(0.15, h1), pi(0.85, h1), pi(0.85, h0)], null, 'rgba(150,148,140,.45)', 1); }
  { const kp = P3(u0 + (ex - u0) * 0.88, hh * 0.47, rz + 0.01 + (ez - rz) * 0.88); ctx.fillStyle = '#a8a49a'; ctx.beginPath(); ctx.arc(kp[0], kp[1], Math.max(1.2, 4 * SS(rz)), 0, 7); ctx.fill(); }
  fogOver('#ffffff', 0.3 * (1 - Math.min(1, open)) * (1 - walk), 0.45); grain(0.035 * (1 - walk));
  return false;
}
/* walking through the door at the end of ω into the next α */
let dfx = null, omegaT = 0.6, omegaK = -1, doorDone = -1;   // doorDone: the ω you've just walked out of (you're standing in the next α)
function startDoor(k, done) {
  cut = null; const y0 = zoneTop(k), y1 = zoneTop(k + 1), trp0 = mode === 'play' && omegaK === k ? omegaT : 4.9;
  dfx = { t0: performance.now(), e: 0, k, y0, y1, open: 0.22, walk: 0, trp0, trp: trp0, hold: Math.max(y0, y1 - H), to: y1 + 90, done };
}
function drawScene(d, t) {
  // during the door cutscene the white room is the only thing on screen
  const own = dfx && d.k === dfx.k; if (dfx && !own) return;
  const top = own ? -1e4 : sy(d.y0), bot = own ? 1e4 : sy(d.y1); if (bot < 0 || top > H) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, Math.max(0, top), W, Math.min(H, bot) - Math.max(0, top)); ctx.clip();
  SV = [W / 2, H * 0.46];
  const tr = (camY - d.y0) * 0.0032;
  if (d.t === 'brscene') sceneBackrooms(tr, t); else (LSC[d.th] || LSC[23])(tr, t, d);
  // blend into the layers above and below
  for (const [y, dir] of [[top, 1], [bot, -1]]) { if (y < -80 || y > H + 80) continue; const g = ctx.createLinearGradient(0, y, 0, y + dir * 90); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, Math.min(y, y + dir * 90), W, 90); }
  ctx.restore();
}

/* ---------- Poolrooms (−6): tiled archways, shallow pools, light rippling on the tiles ---------- */
function drawPoolBits(d, yy, t) {
  if (d.t === 'arch') {
    const xl = wallX(-1, d.y), xr = wallX(1, d.y), cx = (xl + xr) / 2, w = (xr - xl) * 0.46, h = 190;
    ctx.save(); ctx.beginPath(); ctx.moveTo(cx - w / 2, yy + 40); ctx.lineTo(cx - w / 2, yy - h + w / 2); ctx.arc(cx, yy - h + w / 2, w / 2, Math.PI, 0); ctx.lineTo(cx + w / 2, yy + 40); ctx.closePath();
    const g = ctx.createLinearGradient(0, yy - h, 0, yy + 40); g.addColorStop(0, '#9fd0d6'); g.addColorStop(1, '#5fa8b2'); ctx.fillStyle = g; ctx.fill();
    ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; for (let x = cx - w / 2; x < cx + w / 2; x += 14) { ctx.beginPath(); ctx.moveTo(x, yy - h); ctx.lineTo(x, yy + 40); ctx.stroke(); } ctx.restore();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(cx - w / 2 - 7, yy + 40); ctx.lineTo(cx - w / 2 - 7, yy - h + w / 2); ctx.arc(cx, yy - h + w / 2, w / 2 + 7, Math.PI, 0); ctx.lineTo(cx + w / 2 + 7, yy + 40); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,180,190,.6)'; ctx.lineWidth = 1; ctx.stroke();
    lights.push([cx, yy - h * 0.4, w, '#e6ffff', 0.06]);
  } else if (d.t === 'pool2') {
    const xl = wallX(-1, d.y) + 6, xr = wallX(1, d.y) - 6, h = 64;
    const p = [[xl + 30, yy - h / 2], [xr - 30, yy - h / 2], [xr, yy + h / 2], [xl, yy + h / 2]];
    poly([[p[0][0] - 8, p[0][1] - 6], [p[1][0] + 8, p[1][1] - 6], [p[2][0] + 8, p[2][1] + 6], [p[3][0] - 8, p[3][1] + 6]], '#ffffff');
    const g = ctx.createLinearGradient(0, yy - h / 2, 0, yy + h / 2); g.addColorStop(0, '#7fd8e0'); g.addColorStop(1, '#2fb0c4'); poly(p, g);
    ctx.save(); poly(p, null); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(caustics(), xl, yy - h / 2, xr - xl, h); ctx.restore();
    lights.push([(xl + xr) / 2, yy, (xr - xl) * 0.6, '#9ff6ff', 0.08]);
  } else if (d.t === 'caustic') {
    const x = wallX(d.side, d.y) + d.side * 30; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); for (let k = 0; k <= 12; k++) { const yv = yy - 40 + k * 7; ctx.lineTo(x + Math.sin(t * 2 + k * 0.7 + d.ph + i) * 8 + d.side * i * 9, yv); } ctx.stroke(); }
    lights.push([x, yy, 70, '#bff6ff', 0.08]);
  } else if (d.t === 'tilebg') {
    const top = Math.max(0, sy(d.y0)), bot = Math.min(H, sy(d.y1)); if (bot <= top) return;
    ctx.strokeStyle = 'rgba(110,170,180,.35)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = (W / 2) % 26; x < W; x += 26) { ctx.moveTo(x, top); ctx.lineTo(x, bot); }
    for (let y = d.y0 + Math.ceil((camY - d.y0) / 26) * 26; sy(y) < bot; y += 26) { ctx.moveTo(0, sy(y)); ctx.lineTo(W, sy(y)); } ctx.stroke();
  }
}

/* ---------- the rift between the Overworld and the Underworld ---------- */
let rfx = null;
function drawRift(yy, t) {
  if (yy < -420 || yy > H + 420) return;
  const open = step >= underFirst() && !(rfx && !rfx.broke), ch = rfx ? rfx.charge : 0, pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + Math.sin(t * 5) * 0.4);
  const th = (open ? 46 : 22) + ch * 50 + pulse * 6;
  // cracks spreading out of the fissure, through the walls and up the cave
  const R = rng(4242);
  for (let i = 0; i < 26; i++) {
    const x0 = R() * W, up = R() < 0.7 ? -1 : 1, len = (90 + R() * 230) * (0.6 + ch * 0.8 + (open ? 0.3 : 0)), seg = 9;
    ctx.strokeStyle = `rgba(${180 + R() * 75 | 0},20,40,${(0.35 + 0.4 * Math.abs(Math.sin(t * 3 + i))) * (0.7 + ch * 0.3)})`; ctx.lineWidth = 1 + R() * 2;
    ctx.beginPath(); let x = x0, y = yy + up * th * 0.4; ctx.moveTo(x, y);
    for (let k = 0; k < seg; k++) { x += (R() - 0.5) * 34; y += up * len / seg; ctx.lineTo(x, y); if (R() < 0.25) { const bx = x + (R() - 0.5) * 50, by = y + up * 30; ctx.lineTo(bx, by); ctx.moveTo(x, y); } }
    ctx.stroke();
  }
  // the fissure itself: a jagged hole into nothing
  const pts = [], R2 = rng(77);
  for (let x = -20; x <= W + 20; x += 18) { const j = R2(); pts.push([x, j]); }
  const edge = (sgn) => pts.map(([x, j]) => [x, yy + sgn * (th * (0.4 + j * 0.8)) * (0.7 + 0.3 * Math.sin(x * 0.02 + t * 1.5))]);
  const topE = edge(-1), botE = edge(1).reverse();
  ctx.save(); ctx.beginPath(); topE.concat(botE).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  ctx.fillStyle = '#000'; ctx.fill(); ctx.clip();
  // static: the game itself breaking down inside the hole
  const R3 = rng(Math.floor(t * 18));
  for (let i = 0; i < 90 + ch * 160; i++) { ctx.fillStyle = R3() < 0.5 ? `rgba(255,255,255,${R3() * 0.5})` : `rgba(255,30,60,${R3() * 0.6})`; ctx.fillRect(R3() * W, yy - th * 1.3 + R3() * th * 2.6, 2 + R3() * 10, 1 + R3() * 3); }
  for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(255,${60 + i * 40},90,.8)`; ctx.lineWidth = 1.5; ctx.beginPath(); let x = 0; ctx.moveTo(0, yy); while (x < W) { x += 14 + R3() * 30; ctx.lineTo(x, yy + (R3() - 0.5) * th * 1.4); } ctx.stroke(); }
  ctx.font = '700 11px monospace'; ctx.fillStyle = `rgba(255,60,80,${0.4 + R3() * 0.5})`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ['ERR::BOUNDARY_BREACH', '0x00000000', 'NULL WORLD', 'SEGFAULT', 'echo(echo(echo('].forEach((s, i) => ctx.fillText(s, (R3() * W * 0.8), yy + (R3() - 0.5) * th));
  ctx.restore();
  // red-hot rim
  ctx.save(); ctx.shadowColor = '#ff1a3a'; ctx.shadowBlur = 18; ctx.strokeStyle = `rgba(255,50,70,${0.75 + pulse * 0.25})`; ctx.lineWidth = 2.5;
  for (const e of [topE, botE]) { ctx.beginPath(); e.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
  ctx.restore();
  lights.push([W / 2, yy, W * 0.6, '#ff1a3a', 0.35 + ch * 0.4 + pulse * 0.1]);
  // rock pulled upward out of the world
  for (let i = 0; i < 16; i++) {
    const p = ((t * 0.12 + i / 16) % 1), x = hr(i, 31) * W, y = yy - p * (160 + hr(i, 32) * 200) * (1 + ch), r = 3 + hr(i, 33) * 8;
    ctx.save(); ctx.translate(x + Math.sin(t + i) * 10, y); ctx.rotate(t * (hr(i, 34) - 0.5) * 3); ctx.globalAlpha = 1 - p; ctx.fillStyle = '#1a0a0c'; ctx.beginPath(); ctx.moveTo(-r, -r * 0.4); ctx.lineTo(-r * 0.2, -r); ctx.lineTo(r, -r * 0.3); ctx.lineTo(r * 0.6, r); ctx.lineTo(-r * 0.7, r * 0.8); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#ff2a4a'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  }
  // the screen tears around it
  if (Math.sin(t * 11) > 0.55 - ch * 1.4 || (rfx && rfx.broke)) {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const R4 = rng(Math.floor(t * 30));
    for (let i = 0; i < 4 + ch * 8; i++) { const by = (yy + (R4() - 0.5) * 260) * dpr, bh = (4 + R4() * 22) * dpr, dx = (R4() - 0.5) * (30 + ch * 90) * dpr; if (by < 0 || by + bh > cv.height) continue; ctx.drawImage(cv, 0, by, cv.width, bh, dx, by, cv.width, bh); if (R4() < 0.4) { ctx.fillStyle = R4() < 0.5 ? 'rgba(255,0,80,.18)' : 'rgba(0,255,255,.12)'; ctx.fillRect(0, by, cv.width, bh); } }
    ctx.restore();
  }
}

const limStyle = (z) => ({ bg: 'rgba(12,12,14,.78)', bd: z.color, tx: '#ffffff', gl: z.color });
const STYLE = {
  code: { bg: 'rgba(0,20,8,.85)', bd: '#3dff9a', tx: '#b9ffd9', gl: '#3dff9a' },
  glitch: { bg: 'rgba(20,6,30,.85)', bd: '#ff2bd6', tx: '#ffffff', gl: '#4ff2ff' },
  hell: { bg: 'rgba(30,2,2,.9)', bd: '#ff3b1f', tx: '#ffd2b8', gl: '#ff3b1f' },
  atlantis: { bg: 'rgba(230,240,240,.85)', bd: '#e3b44a', tx: '#0b3346', gl: '#45e0e8' },
  backrooms: { bg: '#f2ecd0', bd: '#8c7d3e', tx: '#4a4220', gl: '#fff4c2' },
  poolrooms: { bg: 'rgba(255,255,255,.92)', bd: '#7fd0da', tx: '#21606a', gl: '#bff6ff' },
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
    const z = Z(zoneIndexOfStep(w.step)), st = STYLE[z.id] || limStyle(z);
    const age = (now - w.born) / 1000, p = clamp(age / 0.55, 0, 1), e = (1 - Math.pow(1 - p, 3)) * (dfx ? clamp(1 - dfx.e / 0.5, 0, 1) : 1);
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

/* ---------- the Sketchbook's damage: rips, wall writing, unsettling doodles ---------- */
const HAND = "'Segoe Print','Bradley Hand','Marker Felt','Chalkboard SE','Comic Sans MS',cursive";
function drawRip(d, yy) {
  const x = AX(d.x), R = rng(d.seed), pts = [];
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, j = 0.72 + R() * 0.38 + (i % 2 ? 0.08 : -0.06); pts.push([Math.cos(a) * d.w / 2 * j, Math.sin(a) * d.h / 2 * j]); }
  ctx.save(); ctx.translate(x, yy); ctx.rotate(d.rot);
  // what's behind the page: dark, with a hint of buzzing yellow
  ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath();
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, d.w / 2); g.addColorStop(0, '#3a3317'); g.addColorStop(1, '#0d0b06'); ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,240,170,.18)'; ctx.fillRect(-d.w * 0.2, -d.h * 0.35, d.w * 0.4, 4); ctx.restore();
  // torn white fibres around the hole
  ctx.strokeStyle = '#fffdf3'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,110,90,.55)'; ctx.lineWidth = 1; ctx.stroke();
  for (let i = 0; i < pts.length; i += 2) { const [px, py] = pts[i]; ctx.strokeStyle = 'rgba(255,253,243,.9)'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px * 0.9 + (R() - 0.5) * 4, py * 0.9 + (R() - 0.5) * 4); ctx.stroke(); }
  // a flap of torn paper curling over the hole
  const [ax, ay] = pts[3], [bx, by] = pts[8];
  ctx.fillStyle = '#ebe2c8'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo((ax + bx) / 2 - d.w * 0.12, (ay + by) / 2 - d.h * 0.18); ctx.lineTo(bx, by); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(90,80,60,.45)'; ctx.lineWidth = 1; ctx.stroke();
  // half of them were taped back together
  if (R() < 0.6) for (const k of [-0.25, 0.22]) { ctx.save(); ctx.rotate(0.5 + k); ctx.fillStyle = 'rgba(235,222,180,.75)'; ctx.fillRect(-d.w * 0.55, d.h * k * 1.2 - 7, d.w * 1.1, 14); ctx.strokeStyle = 'rgba(160,140,90,.35)'; ctx.strokeRect(-d.w * 0.55, d.h * k * 1.2 - 7, d.w * 1.1, 14); ctx.restore(); }
  ctx.restore();
}
function drawScrawl(d, yy, t) {
  const size = (W < 520 ? 15 : 19) * d.s, mad = d.mad;
  ctx.save(); ctx.font = `700 ${size}px ${HAND}`; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(d.txt).width, x0 = d.side < 0 ? wallX(-1, d.y) + 18 : d.side > 0 ? wallX(1, d.y) - 18 - tw : W / 2 - tw / 2;
  ctx.translate(x0, yy); ctx.rotate(d.rot);
  const R = rng(Math.floor(d.y)), col = d.red ? '154,24,24' : '38,36,34';
  let x = 0;
  for (const c of d.txt) {
    const w = ctx.measureText(c).width, jy = (R() - 0.5) * (3 + mad * 9), jr = (R() - 0.5) * (0.08 + mad * 0.5);
    ctx.save(); ctx.translate(x + w / 2, jy); ctx.rotate(jr); ctx.fillStyle = `rgba(${col},${0.62 + R() * 0.3})`; ctx.textAlign = 'center'; ctx.fillText(c, 0, 0);
    if (mad > 0.55 && R() < mad * 0.7) { ctx.fillStyle = `rgba(${col},.35)`; ctx.fillText(c, 1.2, 1); } // traced over and over
    ctx.restore(); x += w * (1 + (R() - 0.5) * mad * 0.25);
  }
  if (d.last) { ctx.strokeStyle = `rgba(${col},.7)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, size * 0.7); for (let k = 0; k <= 10; k++) ctx.lineTo(k * tw / 10, size * 0.7 + Math.sin(k * 2.7 + t * 0.5) * 2); ctx.stroke(); }
  ctx.restore();
}
function drawCreep(d, yy, t) {
  const x = d.side < 0 ? wallX(-1, d.y) + 70 : wallX(1, d.y) - 70;
  ctx.save(); ctx.translate(x, yy); ctx.scale(d.s, d.s); ctx.strokeStyle = 'rgba(32,30,28,.8)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  if (d.g === 0) { // a smile with far too many teeth
    ctx.arc(0, 0, 26, 0, 7); ctx.moveTo(-9, -8); ctx.lineTo(-9, -2); ctx.moveTo(9, -8); ctx.lineTo(9, -2);
    ctx.moveTo(-18, 6); ctx.quadraticCurveTo(0, 24, 18, 6); ctx.quadraticCurveTo(0, 12, -18, 6); for (let i = -15; i <= 15; i += 3) { ctx.moveTo(i, 7 + Math.abs(i) * -0.05); ctx.lineTo(i, 11 - Math.abs(i) * 0.2); }
  } else if (d.g === 1) { // something tall with arms that are too long
    const sw = Math.sin(t * 0.7 + d.ph) * 2; ctx.arc(0, -46, 7, 0, 7); ctx.moveTo(0, -39); ctx.lineTo(0, 10); ctx.lineTo(-8, 44); ctx.moveTo(0, 10); ctx.lineTo(8, 44);
    ctx.moveTo(0, -30); ctx.quadraticCurveTo(-22, -10, -24 + sw, 30); ctx.moveTo(0, -30); ctx.quadraticCurveTo(22, -10, 24 - sw, 30);
  } else if (d.g === 2) { // eyes, lots of them
    for (const [ex, ey, r] of [[0, 0, 12], [-22, -14, 8], [20, -18, 9], [-14, 18, 7], [18, 16, 6]]) { ctx.moveTo(ex + r, ey); ctx.ellipse(ex, ey, r, r * 0.55, 0, 0, 7); const lx = Math.sin(t * 0.6 + d.ph) * r * 0.3; ctx.moveTo(ex + lx + 2, ey); ctx.arc(ex + lx, ey, 2, 0, 7); }
  } else { // a door, crossed out
    ctx.rect(-14, -26, 28, 52); ctx.moveTo(-20, -32); ctx.lineTo(20, 32); ctx.moveTo(20, -32); ctx.lineTo(-20, 32);
  }
  ctx.stroke(); ctx.restore();
}
/* ---------- the void under the crack: nothing at all between the Overworld and the Underworld ---------- */
function drawVoid(d, t) {
  const top = sy(d.y0), bot = sy(d.y1); if (bot < 0 || top > H) return;
  const a = Math.max(0, top), b = Math.min(H, bot), open = step >= underFirst() && !(rfx && !rfx.broke);
  if (!open) { // still sealed: the Core's floor, solid rock
    const g = ctx.createLinearGradient(0, top, 0, top + 260); g.addColorStop(0, '#1b1342'); g.addColorStop(1, '#07050f'); ctx.fillStyle = g; ctx.fillRect(0, a, W, b - a);
    ctx.strokeStyle = 'rgba(160,140,255,.08)'; ctx.lineWidth = 2; for (let y = d.y0 + 40; y < d.y1; y += 70) { const yy = sy(y); if (yy < -10 || yy > H + 10) continue; ctx.beginPath(); ctx.moveTo(0, yy); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, yy + Math.sin(x * 0.02 + y) * 6); ctx.stroke(); }
    return;
  }
  ctx.fillStyle = '#000'; ctx.fillRect(0, a, W, b - a);
  { const g = ctx.createLinearGradient(0, top, 0, top + 520); g.addColorStop(0, 'rgba(255,26,58,.42)'); g.addColorStop(0.35, 'rgba(120,0,20,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, Math.max(a, top), W, Math.min(b, top + 520) - Math.max(a, top)); }
  { const g = ctx.createLinearGradient(0, bot - 420, 0, bot); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,120,60,.35)'); ctx.fillStyle = g; ctx.fillRect(0, Math.max(a, bot - 420), W, Math.min(b, bot) - Math.max(a, bot - 420)); }
  // rubble and static falling through it
  const len = d.y1 - d.y0;
  for (let i = 0; i < 70; i++) {
    const y = d.y0 + ((hr(i, 51) * len + t * (30 + hr(i, 52) * 90)) % len), yy = sy(y); if (yy < -20 || yy > H + 20) continue;
    const x = hr(i, 53) * W, r = 1 + hr(i, 54) * 3;
    ctx.fillStyle = i % 4 ? `rgba(255,${40 + (i % 3) * 30},70,${0.25 + hr(i, 55) * 0.4})` : 'rgba(255,255,255,.35)'; ctx.fillRect(x, yy, r, r * (1 + hr(i, 56) * 3));
  }
  ctx.font = '700 11px monospace'; ctx.textAlign = 'left';
  for (let i = 0; i < 8; i++) { const y = d.y0 + 200 + hr(i, 57) * (len - 400), yy = sy(y); if (yy < -20 || yy > H + 20) continue; ctx.fillStyle = `rgba(255,60,80,${0.12 + 0.15 * Math.abs(Math.sin(t * 2 + i))})`; ctx.fillText(['NULL', '0x00000000', 'VOID', 'no floor', '////', 'ERR', 'fall()', '...'][i], hr(i, 58) * W * 0.85, yy); }
}
/* the daily never goes past −10: below it there is only a locked, chained-up dark */
function drawLockedVoid(t) {
  const top = sy(zoneTop(LIM_K)); if (top > H) return;
  ctx.fillStyle = '#030304'; ctx.fillRect(0, Math.max(0, top), W, H - Math.max(0, top));
  { const g = ctx.createLinearGradient(0, top, 0, top + 120); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.fillStyle = g; ctx.fillRect(0, top, W, 120); }
  ctx.font = `800 ${Math.min(40, W * 0.07)}px Unbounded, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 14; i++) { ctx.fillStyle = `rgba(232,217,130,${0.05 + 0.05 * Math.sin(t * 0.8 + i * 1.7)})`; ctx.fillText('?', hr(i, 61) * W, top + 70 + hr(i, 62) * 420); }
  const cy = top + 150, cx = W / 2;
  // two chains crossing over the dark
  const chain = (x0, y0, x1, y1) => {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(L / 22), ang = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 0; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * 26; ctx.save(); ctx.translate(x, y); ctx.rotate(ang + (i % 2 ? Math.PI / 2 : 0) * 0); ctx.strokeStyle = i % 2 ? '#5c5f66' : '#8b8f98'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 14, i % 2 ? 3 : 8, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  };
  chain(-20, cy - 110, W + 20, cy + 110); chain(-20, cy + 110, W + 20, cy - 110);
  // the padlock
  ctx.save(); ctx.translate(cx, cy + 10 + Math.sin(t * 1.2) * 2);
  ctx.strokeStyle = '#9aa0aa'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, -34, 24, Math.PI, 0); ctx.lineTo(24, -14); ctx.moveTo(-24, -34); ctx.lineTo(-24, -14); ctx.stroke();
  const g = ctx.createLinearGradient(0, -20, 0, 40); g.addColorStop(0, '#e8c35a'); g.addColorStop(1, '#9a7420'); ctx.fillStyle = g; roundRect(-38, -20, 76, 62, 10); ctx.fill(); ctx.strokeStyle = '#5a4210'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#2a1e08'; ctx.beginPath(); ctx.arc(0, 4, 7, 0, 7); ctx.fill(); ctx.fillRect(-3, 6, 6, 18);
  ctx.restore();
  ctx.font = `800 ${Math.min(26, W * 0.05)}px Unbounded, sans-serif`; ctx.fillStyle = 'rgba(232,217,130,.75)'; ctx.fillText('? ? ? ? ?', cx, cy + 92);
  ctx.font = '600 13px Figtree, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillText('Locked in the daily · keep going in Unlimited', cx, cy + 124);
  lights.push([cx, cy, 160, '#e8c35a', 0.12]);
}

/* ---------- the torn page between the Sketchbook and Liminality ---------- */
let lfx = null;
function drawTear(yy, t) {
  if (yy < -320 || yy > H + 320) return;
  const open = !limLock && step >= limFirst() && !(lfx && !lfx.broke), ch = lfx ? lfx.charge : 0;
  const R = rng(911), top = [], bot = [];
  const gap = open ? 26 + Math.sin(t * 1.3) * 2 : 1.5 + ch * ch * ch * 22;
  for (let x = -20; x <= W + 20; x += 12) { const j = R(), k = R(); top.push([x, yy - gap * (0.35 + j * 0.9) - (open ? Math.sin(x * 0.013) * 6 : 0)]); bot.push([x, yy + gap * (0.35 + k * 0.9) + (open ? Math.sin(x * 0.017 + 2) * 6 : 0)]); }
  const buzz = 0.75 + 0.25 * (Math.sin(t * 50) > -0.85 ? 1 : 0) * (Math.sin(t * 1.7) > 0.96 ? 0.3 : 1);
  // light pouring through from the other side: yellow, fluorescent, humming
  ctx.save(); ctx.beginPath(); top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); bot.slice().reverse().forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath();
  const g = ctx.createLinearGradient(0, yy - gap * 1.3, 0, yy + gap * 1.3); g.addColorStop(0, '#d9c46a'); g.addColorStop(0.5, `rgba(255,248,210,${buzz})`); g.addColorStop(1, '#bfa94e'); ctx.fillStyle = g; ctx.fill();
  if (gap > 8) { ctx.clip(); ctx.fillStyle = 'rgba(255,255,240,.9)'; for (let x = W * 0.08; x < W; x += W * 0.22) ctx.fillRect(x, yy - gap * 0.3, W * 0.07, Math.max(2, gap * 0.12)); ctx.strokeStyle = 'rgba(140,120,50,.35)'; ctx.lineWidth = 1; for (let x = 0; x < W; x += 9) { ctx.beginPath(); ctx.moveTo(x, yy - gap); ctx.lineTo(x, yy + gap); ctx.stroke(); } }
  ctx.restore();
  // torn paper fibres along both edges
  for (const e of [top, bot]) {
    ctx.strokeStyle = '#fffdf3'; ctx.lineWidth = open || gap > 4 ? 4 : 2; ctx.lineJoin = 'round'; ctx.beginPath(); e.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,70,50,.5)'; ctx.lineWidth = 1; ctx.stroke();
    if (gap > 4) { ctx.strokeStyle = 'rgba(255,253,243,.85)'; ctx.beginPath(); e.forEach(([x, y], i) => { if (i % 2) return; ctx.moveTo(x, y); ctx.lineTo(x + (R() - 0.5) * 6, y + (e === top ? 1 : -1) * (3 + R() * 5)); }); ctx.stroke(); }
  }
  if (!open && gap < 4) { // still sealed: a crease, and pinpricks of light
    ctx.strokeStyle = 'rgba(60,55,40,.35)'; ctx.lineWidth = 1; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(0, yy - 10); ctx.lineTo(W, yy - 10); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 14; i++) { const x = hr(i, 41) * W; ctx.fillStyle = `rgba(255,236,140,${0.5 + Math.sin(t * 3 + i) * 0.3})`; ctx.beginPath(); ctx.arc(x, yy + (hr(i, 42) - 0.5) * 4, 1.6, 0, 7); ctx.fill(); }
  }
  lights.push([W / 2, yy, W * (open ? 0.55 : 0.3 + ch * 0.4), '#fff2b0', (open ? 0.3 : 0.12 + ch * 0.4) * buzz]);
}
/* the cutscene into Liminality: the page tears, the lights buzz, and you fall through it like a bad tape */
function drawLimFx(t) {
  const c = lfx.charge;
  if (!lfx.broke) { if (Math.random() < 0.12 + c * 0.35) { ctx.fillStyle = `rgba(255,244,190,${0.06 + Math.random() * 0.2 * c})`; ctx.fillRect(0, 0, W, H); } return; }
  const v = lfx.dive;
  ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${Math.min(1, 0.25 + v * 0.75)})`; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.fillStyle = `rgba(255,232,140,${0.1 + v * 0.12})`; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = `rgba(0,0,0,${0.2 * v})`; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
  // tracking noise rolling down the picture
  const by = ((t * 380) % (H + 80)) - 40;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const R4 = rng(Math.floor(t * 30));
  for (let i = 0; i < 5; i++) { const y = (by + i * 7) * dpr, h = (3 + R4() * 8) * dpr, dx = (R4() - 0.5) * 60 * dpr * v; if (y < 0 || y + h > cv.height) continue; ctx.drawImage(cv, 0, y, cv.width, h, dx, y, cv.width, h); }
  ctx.restore();
  ctx.fillStyle = `rgba(255,255,255,${0.25 * v})`; for (let i = 0; i < 40; i++) ctx.fillRect(Math.random() * W, by + Math.random() * 30, 2 + Math.random() * 20, 1);
  ctx.font = '700 17px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = `rgba(255,255,255,${0.85 * Math.min(1, v * 2)})`; ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
  ctx.fillText('PLAY ▶', 22, 74); ctx.textAlign = 'right'; ctx.fillText('00:00:0' + Math.floor(lfx.e * 3 % 10), W - 22, 74);
  if (Math.sin(t * 9) > 0) { ctx.textAlign = 'center'; ctx.font = `800 ${Math.min(64, W * 0.09)}px monospace`; ctx.fillStyle = `rgba(255,255,255,${0.5 * v})`; ctx.fillText('NOCLIP', W / 2, H * 0.45); }
  ctx.shadowBlur = 0;
}

/* ---------- frame ---------- */
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000;
  if (rfx) {
    const e = (now - rfx.t0) / 1000, ry = coreEnd() - 20 - H * 0.5;
    if (e < 1.5) { camY += (ry - camY) * Math.min(1, dt * 4); rfx.charge = Math.min(1, e / 1.5); shake = 3 + rfx.charge * 12; }
    else if (e < 1.75) { if (!rfx.broke) { rfx.broke = true; flash = 1; burstFx = '#ff2a4a'; shake = 30; for (let i = 0; i < 160; i++) { const a = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 520; parts.push({ x: W / 2 + (Math.random() - 0.5) * W, y: ry + H * 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, g: 380, life: 1.4 + Math.random(), c: Math.random() < 0.6 ? '#ff2a4a' : '#ffffff', r: 2 + Math.random() * 3 }); } } }
    else if (e < 3.85) {
      // the fall: through the crack, down the black void, and into the Underworld
      const p = (e - 1.75) / 2.1, q = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; camY = ry + (rfx.to - ry) * q;
      rfx.dive = Math.sin(Math.PI * Math.min(1, p * 1.05)); shake = 4 + rfx.dive * 14;
      if (p > 0.93 && !rfx.landed) { rfx.landed = true; flash = 0.8; burstFx = '#3dff9a'; shake = 22; }
    }
    else { const f = rfx.done; rfx = null; camTarget = camY; if (f) f(); }
    if (rfx) camTarget = camY;
  } else if (dfx) {
    // the white room fills the screen, the door swings open (the next space is inside it), you walk through, and you're there
    const e = (now - dfx.t0) / 1000; dfx.e = e;
    const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
    camY += (dfx.hold - camY) * Math.min(1, dt * 6); camTarget = camY;
    dfx.open = 0.22 + (1.5 - 0.22) * ease((e - 0.6) / 1.1);
    const w = ease((e - 1.8) / 1.7); dfx.walk = w; dfx.trp = dfx.trp0 + (DOOR_Z + 0.88 - dfx.trp0) * w;
    if (e >= 3.5) { const f = dfx.done; camY = camTarget = dfx.to; if (mode === 'play') doorDone = dfx.k; dfx = null; if (f) f(); }
  } else if (lfx) {
    const e = (now - lfx.t0) / 1000, ly = zoneTop(LIM_K) - H * 0.5; lfx.e = e;
    if (e < 1.5) { camY += (ly - camY) * Math.min(1, dt * 4); lfx.charge = Math.min(1, e / 1.5); shake = 1 + lfx.charge * 6; }
    else if (e < 1.75) { if (!lfx.broke) { lfx.broke = true; flash = 1; burstFx = '#fff2b0'; shake = 16; for (let i = 0; i < 140; i++) { const a = Math.random() * Math.PI * 2, sp = 100 + Math.random() * 460; parts.push({ x: W / 2 + (Math.random() - 0.5) * W, y: ly + H * 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 100, g: 300, life: 1.2 + Math.random(), c: Math.random() < 0.7 ? '#f3ecd9' : '#2b2b2b', r: 2 + Math.random() * 3.5 }); } } }
    else if (e < 3.3) { const p = (e - 1.75) / 1.55, q = p * p * (3 - 2 * p); camY = ly + (lfx.to - ly) * q; lfx.dive = 1 - Math.abs(p - 0.5) * 2; }
    else { const f = lfx.done; lfx = null; camTarget = camY; if (f) f(); }
    if (lfx) camTarget = camY;
  } else if (cut) { const p = Math.max(0, Math.min(1, (now - cut.t0) / cut.dur)), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; camY = cut.from + (cut.to - cut.from) * e; camTarget = camY; if (p >= 1) { cut = null; if (cut0) { const f = cut0; cut0 = null; f(); } } }
  else camY += (camTarget - camY) * Math.min(1, dt * 2.6);
  const shx = shake > 0 ? (Math.random() - 0.5) * shake : 0; shake = Math.max(0, shake - dt * 30);
  ctx.setTransform(dpr, 0, 0, dpr, shx * dpr, 0);
  drawBackground(); drawSky(t); drawWalls(); drawCliff(t); drawDecor(t); drawWords(now);
  // darkness: deeper zones are darker; a dying fuse closes the light in
  const k = zoneAtY(camY + H / 2), dk = (dfx ? Z(k).dark + (LIM[0].dark - Z(k).dark) * dfx.walk : Z(k).dark) + danger * 0.45;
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
  if (rfx && rfx.dive > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40 + rfx.dive * 50; i++) { const x = Math.random() * W, y = Math.random() * H, l = 80 + Math.random() * 420 * rfx.dive; ctx.strokeStyle = Math.random() < 0.3 ? `rgba(255,40,70,${0.5 * rfx.dive})` : `rgba(255,255,255,${0.35 * rfx.dive})`; ctx.lineWidth = 1 + Math.random() * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + l); ctx.stroke(); } ctx.restore(); }
  if (lfx) drawLimFx(t);
  if (flash > 0) { ctx.fillStyle = rgba(burstFx || '#ffffff', flash * 0.5); ctx.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 1.8); }
  requestAnimationFrame(frame);
}
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  aim(true);
}
function aim(instant) {
  if (mode === 'view') { camTarget = clamp(camTarget, -ENT - H * 0.2, Y(step) + 150 - H * 0.45); if (instant) camY = camTarget; return; }
  camTarget = Y(step) - H * focus;
  if (mode === 'play' && doorDone >= 0 && zoneIndexOfStep(step) === doorDone) { camTarget = zoneTop(doorDone + 1) + 90; if (instant) camY = camTarget; return; }
  if (mode === 'play') { const k = zoneIndexOfStep(step); if (isOmega(k)) camTarget = Math.min(camTarget, Math.max(zoneTop(k), zoneTop(k + 1) - H)); else if (k > LIM_K && (k - LIM_K) % 24 === 0) camTarget = Math.max(camTarget, zoneTop(k) + 90); }
  if (mode === 'ready') camTarget = Math.min(-H * 0.6, -ENT + 40 - Math.max(0, H - ENT - 100) * 0.5);
  if (instant) camY = camTarget;
}

window.Cave = {
  ZONES, metres, zoneMetres, Z, firstStep, zoneIndexOfStep, LIM_K, UWT, LIM, GREEK, GREEK_NAMES, coreFirst, underFirst, limFirst,
  setPace(m) { PACE = PACES[m] || PACES.free; limLock = m === 'daily'; },
  isOmega,
  camZone: () => zoneAtY(camY + H * 0.5),
  zoneOfStep: (n) => Z(zoneIndexOfStep(n)),
  jumpTo(k) { if (mode !== 'view' || cut || rfx || lfx || dfx) return; camTarget = Y(firstStep(k)) - H * 0.35; aim(false); },
  init(canvas) { cv = canvas; ctx = cv.getContext('2d'); build(); resize(); addEventListener('resize', resize); requestAnimationFrame((n) => { last = n; frame(n); }); },
  ready() { cut = null; cut0 = null; rfx = null; lfx = null; dfx = null; doorDone = -1; omegaK = -1; mode = 'ready'; step = 0; words = []; aim(false); },
  begin() { cut = null; cut0 = null; rfx = null; lfx = null; dfx = null; doorDone = -1; omegaK = -1; mode = 'play'; step = 0; words = []; aim(false); },
  view() { cut = null; mode = 'view'; camTarget = Y(step) - H * 0.5; aim(false); },
  pan(dy) { if (mode !== 'view' || cut || rfx || lfx || dfx) return; camTarget += dy; aim(false); },
  // fly from the cave mouth down to the deepest point reached, then hand back control
  cutscene(done) {
    mode = 'view'; const from = -ENT - H * 0.2, to = clamp(Y(step) - H * 0.5, from, Y(step) + 150 - H * 0.45);
    camY = from; camTarget = from; cut = { t0: performance.now() + 250, from, to, dur: Math.min(8000, 1400 + Math.sqrt(step) * 700) }; cut0 = done || null;
  },
  skipCutscene() { if (!cut) return; camY = camTarget = cut.to; cut = null; if (cut0) { const f = cut0; cut0 = null; f(); } },
  inCutscene: () => !!cut || !!rfx || !!lfx || !!dfx,
  // the end of ω: the door swings open and you walk through it into the next α
  doorCutscene(done) { startDoor(zoneIndexOfStep(step), done); },
  riftCutscene(done) { cut = null; rfx = { t0: performance.now(), charge: 0, broke: false, dive: 0, to: Y(step) - H * focus, done }; },
  limCutscene(done) { cut = null; lfx = { t0: performance.now(), charge: 0, broke: false, dive: 0, e: 0, to: Y(step) - H * focus, done }; },
  // developer preview: is a gap between two worlds on screen? and replay its cutscene
  gapNear() {
    for (const [id, y] of [['under', coreEnd() - 20], ['lim', zoneTop(LIM_K)]]) { const s2 = y - camY; if (s2 > H * 0.08 && s2 < H * 0.92) return { id, y: s2 }; }
    const kc = zoneAtY(camY + H / 2); if (!limLock && isOmega(kc)) return { id: 'door', y: H * 0.7, k: kc };
    return null;
  },
  playGap(id, done) {
    if (cut || rfx || lfx || dfx) return; mode = 'view';
    const o = { t0: performance.now(), charge: 0, broke: false, dive: 0, e: 0, done };
    if (id === 'door') { const kc = zoneAtY(camY + H / 2); if (isOmega(kc)) startDoor(kc, done); return; }
    if (id === 'under') rfx = { ...o, to: zoneTop(9) + 300 - H * 0.45 }; else lfx = { ...o, to: zoneTop(LIM_K) + 420 - H * 0.45 };
  },
  // developer preview: the whole cave unlocked, no words
  preview(n) { PACE = PACES.free; limLock = false; if (n == null) n = firstStep(LIM_K + 25) - 1; words = []; step = n; cut = null; mode = 'view'; camY = camTarget = -ENT - H * 0.2; },
  setDanger(v) { danger = clamp(v, 0, 1); },
  stepTo(n) { const prevZone = zoneIndexOfStep(step); step = n; aim(false); return zoneIndexOfStep(n) !== prevZone ? Z(zoneIndexOfStep(n)) : null; },
  carve(text, type, mult) {
    const n = step, side = sideFor(words.length, Y(n));
    words.push({ text, type, mult, step: n, y: Y(n) + (side < 0 ? -18 : 18), side, born: performance.now(), rot: (Math.random() - 0.5) * 0.08 });
    const zz = Z(zoneIndexOfStep(n)), c = (STYLE[zz.id] || limStyle(zz)).gl;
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
