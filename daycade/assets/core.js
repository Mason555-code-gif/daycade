/* =========================================================
   DAYCADE — shared core for every game in the collection
   seeded daily RNG · storage & stats · sound · pixel sprites
   animated ocean (for the ocean games) · fx particles · UI chrome · modals
   ========================================================= */
(function () {
'use strict';
const F = (window.F = {});

/* ---------------- tiny helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style' && typeof v === 'object') { for (const [p, pv] of Object.entries(v)) { if (p.startsWith('--')) el.style.setProperty(p, pv); else el.style[p] = pv; } }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
Object.assign(F, {
  $, $$, h,
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp: (a, b, t) => a + (b - a) * t,
  fmt: (n) => Math.round(n).toLocaleString('en-US'),
  esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  ease: { out: (t) => 1 - Math.pow(1 - t, 3), inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), back: (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) },
});

/* ---------------- seeded RNG ---------------- */
function seedHash(str) {
  let h1 = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h1 = Math.imul(h1 ^ str.charCodeAt(i), 3432918353); h1 = (h1 << 13) | (h1 >>> 19); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 = Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 ^= h1 >>> 16) >>> 0;
}
F.rng = function (seed) {
  let a = seedHash(String(seed));
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    float: (lo = 0, hi = 1) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle(arr) { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
  };
};

/* ---------------- daily clock ----------------
   Every puzzle day starts at 00:00 GMT (UTC), so the whole world shares
   the same daily puzzle at the same moment. Day #1 = 2 Dec 2026 (GMT).
   Nothing needs uploading each day: the day number seeds each game's RNG. */
const DAY_MS = 86400000;
const EPOCH = Date.UTC(2026, 11, 2);
const pad = (n) => String(n).padStart(2, '0');
F.EPOCH = EPOCH;
F.dayNumber = (d = new Date()) => Math.floor((d.getTime() - EPOCH) / DAY_MS) + 1;
F.dayDate = (n = F.dayNumber()) => new Date(EPOCH + (n - 1) * DAY_MS); // 00:00 GMT of puzzle day n
F.dateLabel = (d = F.dayDate()) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
F.msToMidnight = () => { const now = Date.now(); return DAY_MS - ((((now - EPOCH) % DAY_MS) + DAY_MS) % DAY_MS); };
F.resetNote = 'New daily puzzles every 24 hours at 12am GMT';
F.hms = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`; };
const startDay = F.dayNumber();
F.countdown = function (el) {
  const tick = () => {
    el.textContent = F.hms(F.msToMidnight());
    if (F.dayNumber() !== startDay) { el.textContent = 'now — refresh!'; return; }
    setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
  };
  tick();
  return el;
};

/* ---------------- mode & seeds ---------------- */
const params = new URLSearchParams(location.search);
F.params = params;
F.mode = params.get('mode') === 'unlimited' ? 'unlimited' : 'daily';
F.isDaily = F.mode === 'daily';
F.newSeed = () => Math.random().toString(36).slice(2, 8);
F.seed = F.isDaily ? `day${F.dayNumber()}` : (params.get('seed') || F.newSeed());
F.setSeed = function (s) {
  F.seed = s;
  const u = new URL(location.href);
  u.searchParams.set('mode', 'unlimited');
  u.searchParams.set('seed', s);
  history.replaceState(null, '', u);
  $$('[data-seed]').forEach((el) => (el.textContent = s));
};
if (!F.isDaily && !params.get('seed')) F.setSeed(F.seed);

/* ---------------- storage ---------------- */
const mem = {};
const LS = (() => { try { const k = '__daycade'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch (e) { return null; } })();
F.store = {
  get(k, d) { const raw = LS ? LS.getItem('daycade:' + k) : mem[k]; if (raw == null) return d; try { return JSON.parse(raw); } catch (e) { return d; } },
  set(k, v) { const s = JSON.stringify(v); if (LS) { try { LS.setItem('daycade:' + k, s); } catch (e) { /* full */ } } else mem[k] = s; },
  del(k) { if (LS) LS.removeItem('daycade:' + k); else delete mem[k]; },
  wipe() { if (LS) Object.keys(LS).filter((k) => k.startsWith('daycade:')).forEach((k) => LS.removeItem(k)); else Object.keys(mem).forEach((k) => delete mem[k]); },
};

/* ---------------- stats ---------------- */
F.stats = {
  get(game) {
    return F.store.get(game + ':stats', { played: 0, total: 0, best: 0, streak: 0, maxStreak: 0, last: null, hist: {}, u: { played: 0, total: 0, best: 0 } });
  },
  daily(game) { return F.store.get(`${game}:day:${F.dayNumber()}`, null); },
  recordDaily(game, result) {
    const day = F.dayNumber();
    if (F.stats.daily(game)) return F.stats.get(game);
    const s = F.stats.get(game);
    s.played++; s.total += result.score; s.best = Math.max(s.best, result.score);
    s.streak = s.last === day - 1 ? s.streak + 1 : 1;
    s.maxStreak = Math.max(s.maxStreak, s.streak);
    s.last = day; s.hist[day] = result.score;
    F.store.set(game + ':stats', s);
    F.store.set(`${game}:day:${day}`, result);
    F.progress.clear(game);
    return s;
  },
  recordUnlimited(game, score) {
    const s = F.stats.get(game);
    s.u.played++; s.u.total += score; s.u.best = Math.max(s.u.best, score);
    F.store.set(game + ':stats', s);
    return s;
  },
  liveStreak(game) { const s = F.stats.get(game); const d = F.dayNumber(); return s.last === d || s.last === d - 1 ? s.streak : 0; },
};
F.progress = {
  get(game) { return F.store.get(`${game}:prog:${F.dayNumber()}`, null); },
  set(game, v) { F.store.set(`${game}:prog:${F.dayNumber()}`, v); },
  clear(game) { F.store.del(`${game}:prog:${F.dayNumber()}`); },
};
/* a day counts toward the "tide streak" if any game was played */
F.globalStreak = function () {
  const days = new Set();
  F.GAMES.forEach((g) => Object.keys(F.stats.get(g.id).hist).forEach((d) => days.add(+d)));
  let d = F.dayNumber();
  if (!days.has(d)) d--;
  let n = 0;
  while (days.has(d)) { n++; d--; }
  return n;
};

/* ---------------- game registry ---------------- */
F.BRAND = 'Daycade';
F.GAMES = [
  { id: 'echo', name: 'Echo', theme: 'cave', themeName: 'Sea cave · Rhymes', url: 'echo/', accent: '#6f9fc8', meta: 'How long can you last before the fuse burns out?', max: null, emoji: '🔊', flagship: true,
    blurb: 'Shout rhymes into a sea cave. Each rhyme takes you a step further down, through the Overworld and the Underworld, and past that if you can keep going.', short: 'Rhyme your way down a cave' },
  { id: 'anglerithm', name: 'Anglerithm', theme: 'ocean', themeName: 'Deep sea · AI', url: 'anglerithm.html', accent: '#ffc857', meta: '8 AI questions · 25s each', max: 800, emoji: '🏮',
    blurb: 'An AI angler follows your answers into the deep: every question grows out of your last answer. Name what nobody else would — rare answers sink deeper and score more.', short: 'AI question chain, rare answers win', card: 'An AI angler asks you a question, then bases the next one on your answer, and so on down into the deep. Give answers nobody else would think of. The rarer the answer, the deeper it sinks and the more it scores.' },
  { id: 'oddfish', name: 'Odd Fish', theme: 'ocean', themeName: 'Shallow reef', url: 'oddfish.html', accent: '#5ff2d0', meta: '6 shoals · 30s each', max: 900, emoji: '🐟',
    blurb: 'A shoal of word-fish swirls past and one of them doesn’t belong. Crack the hidden link and tap the stray before the shoal swims off.', short: 'Spot the stray in the shoal', card: 'A shoal of word-fish swims past, and one of them doesn’t belong. Work out what links the rest and tap the odd one out before they swim off.' },
  { id: 'parallax', name: 'Parallax', theme: 'space', themeName: 'Deep space', url: 'parallax.html', accent: '#39e7ff', mark: '#7b61ff', meta: '5 observations · ~2 min', max: 500, emoji: '🪐',
    blurb: 'Five quick readings from a starship viewscreen. Count a star cluster, move satellites to accurate angles to scan a planet, time a probe slipping behind a black hole.', short: 'Deep-space perception tests', card: 'Five quick tests on a starship’s viewscreen. Count the stars in a cluster, line up satellites to scan a planet, and time a probe as it slips behind a black hole.' },
  { id: 'bloom', name: 'Bloom', theme: 'garden', themeName: 'Greenhouse', url: 'bloom.html', accent: '#e0607e', meta: '1 chain · how far can it grow?', max: null, emoji: '🌸',
    blurb: 'Watch the flowers bloom in order, then echo the sequence back. Every few rounds a breeze rearranges the pots.', short: 'Garden memory chain', card: 'Watch the flowers open one by one, then tap them back in the same order. Every few rounds the wind moves the pots around.' },
  { id: 'cipher', name: 'Cipher', theme: 'terminal', themeName: 'Retro terminal', url: 'cipher.html', accent: '#39ff8f', meta: '6 attempts · 1 code', max: null, emoji: '💾',
    blurb: 'Crack the daily 4-glyph access code. Every attempt lights up the slots you got right. Six tries before the system locks you out.', short: 'Retro code-breaker', card: 'Crack today’s 4-symbol access code. Each guess shows which slots you got right, and you get six tries before the system locks you out.' },
];
F.game = (id) => F.GAMES.find((g) => g.id === id);
F.mark = (g) => g.mark || g.accent;   // the colour a game wears on the Daycade hub (its own page keeps its accent)

/* brand mark: the sun rising over the arcade, with its rays, over one bar of light per game in its Daycade colour */
let logoSeq = 0;
F.logoSVG = function (size = 28, u = 'dl' + logoSeq++) {
  const cols = F.GAMES.map(F.mark), n = cols.length, step = Math.min(3.1, 18.5 / n), bh = step * 0.7;
  const rays = Array.from({ length: 7 }, (_, i) => { const a = Math.PI + (i + 1) * Math.PI / 8, c = Math.cos(a), s2 = Math.sin(a), w = 1.9; return `<path d="M${(32 + c * 18.5 - s2 * w).toFixed(2)} ${(34 + s2 * 18.5 + c * w).toFixed(2)}L${(32 + c * 25.5).toFixed(2)} ${(34 + s2 * 25.5).toFixed(2)}L${(32 + c * 18.5 + s2 * w).toFixed(2)} ${(34 + s2 * 18.5 - c * w).toFixed(2)}Z" fill="#ffc861"/>`; }).join('');
  const bars = cols.map((c, i) => { const w = 42 - i * (22 / Math.max(1, n - 1)), y = 37 + i * step; return `<rect x="${(32 - w / 2).toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${bh.toFixed(2)}" rx="${(bh / 2).toFixed(2)}" fill="${c}"/>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><defs>`
    + `<linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2339"/><stop offset="1" stop-color="#121017"/></linearGradient>`
    + `<linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1bd"/><stop offset=".55" stop-color="#ffb347"/><stop offset="1" stop-color="#ff7a45"/></linearGradient>`
    + `<radialGradient id="${u}g" cx="32" cy="34" r="25" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffb347" stop-opacity=".5"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>`
    + `<clipPath id="${u}c"><rect width="64" height="64" rx="15"/></clipPath><clipPath id="${u}h"><rect width="64" height="34"/></clipPath></defs>`
    + `<g clip-path="url(#${u}c)"><rect width="64" height="64" fill="url(#${u}b)"/><circle cx="32" cy="34" r="25" fill="url(#${u}g)"/>`
    + `<g clip-path="url(#${u}h)">${rays}<circle cx="32" cy="34" r="15" fill="url(#${u}s)"/></g>`
    + `<rect x="9" y="34.7" width="46" height=".9" rx=".45" fill="#ffd27a" opacity=".6"/>${bars}</g>`
    + `<rect x=".75" y=".75" width="62.5" height="62.5" rx="14.5" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="1.5"/></svg>`;
};
F.logo = (size = 28) => F.logoSVG(size);
/* small per-game icon used in cross-links */
let iconSeq = 0;
F.gameIcon = function (id, size = 40) {
  const u = 'gi' + iconSeq++;
  const svg = (inner) => { const s = document.createElement('span'); s.className = 'gicon'; s.innerHTML = `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">${inner}</svg>`; return s; };
  if (id === 'oddfish') return F.spriteEl('fish', { scale: Math.max(2, Math.round(size / 13)) });
  if (id === 'anglerithm') return F.spriteEl('angler', { scale: Math.max(1, Math.round(size / 20)) });
  if (id === 'parallax') return svg(`<defs><radialGradient id="${u}" cx="35%" cy="32%" r="70%"><stop offset="0" stop-color="#d6fbff"/><stop offset=".45" stop-color="#39a8ff"/><stop offset="1" stop-color="#2b1670"/></radialGradient></defs>
    <path d="M3 22a17 5 0 0 1 34 0" fill="none" stroke="#ff5fb0" stroke-width="2" opacity=".55"/><circle cx="20" cy="20" r="10.5" fill="url(#${u})"/><path d="M3 22a17 5 0 0 0 34 0" fill="none" stroke="#ff5fb0" stroke-width="2.2"/><circle cx="34" cy="8" r="1.4" fill="#fff"/><circle cx="7" cy="9" r=".9" fill="#fff" opacity=".7"/>`);
  if (id === 'bloom') {
    const petals = Array.from({ length: 6 }, (_, i) => `<ellipse cx="20" cy="11" rx="5" ry="8" fill="${i % 2 ? '#f08aa4' : '#e0607e'}" transform="rotate(${i * 60} 20 18)"/>`).join('');
    return svg(`<path d="M20 26 C20 31 19 35 20 39" stroke="#5d8c5a" stroke-width="2.4" fill="none"/><ellipse cx="25" cy="33" rx="5" ry="2.4" fill="#7fae6c" transform="rotate(-30 25 33)"/>${petals}<circle cx="20" cy="18" r="4.2" fill="#f2c14e"/>`);
  }
  if (id === 'cipher') return svg(`<rect x="2" y="5" width="36" height="28" rx="4" fill="#06140c" stroke="#39ff8f" stroke-width="2"/><path d="M9 14l6 5-6 5" fill="none" stroke="#39ff8f" stroke-width="2.6" stroke-linecap="square"/><rect x="18" y="22" width="10" height="2.6" fill="#39ff8f"/><rect x="14" y="34" width="12" height="3" fill="#39ff8f" opacity=".5"/>`);
  return svg('');
};

/* ---------------- sound (WebAudio chiptune blips) ---------------- */
F.sound = (() => {
  let ctx = null, master = null;
  let muted = F.store.get('muted', false);
  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone({ f = 440, d = 0.12, type = 'square', v = 0.07, slide = 0, delay = 0, attack = 0.006 } = {}) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.03);
  }
  const api = {
    get muted() { return muted; },
    toggle() { muted = !muted; F.store.set('muted', muted); if (!muted) api.blip(); return muted; },
    tone,
    blip() { tone({ f: 880, d: 0.05, v: 0.045 }); },
    click() { tone({ f: 520, d: 0.04, v: 0.035 }); },
    tick() { tone({ f: 1500, d: 0.03, v: 0.025 }); },
    key() { tone({ f: 300 + Math.random() * 200, d: 0.025, v: 0.018, type: 'triangle' }); },
    good() { [523, 659, 784, 1047].forEach((f, i) => tone({ f, d: 0.13, v: 0.055, delay: i * 0.065 })); },
    great() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone({ f, d: 0.18, v: 0.055, delay: i * 0.06, type: 'triangle' })); },
    meh() { [440, 392].forEach((f, i) => tone({ f, d: 0.14, v: 0.05, delay: i * 0.09, type: 'triangle' })); },
    bad() { tone({ f: 190, d: 0.28, v: 0.07, type: 'sawtooth', slide: -90 }); },
    bubble() { tone({ f: 280 + Math.random() * 120, d: 0.12, v: 0.045, type: 'sine', slide: 520 }); },
    sink(dur = 1) { tone({ f: 760, d: dur, v: 0.045, type: 'triangle', slide: -620 }); },
    ping() { tone({ f: 1250, d: 1.2, v: 0.08, type: 'sine', attack: 0.002 }); tone({ f: 1250, d: 0.9, v: 0.025, type: 'sine', delay: 0.38 }); },
    thud() { tone({ f: 120, d: 0.2, v: 0.12, type: 'sine', slide: -60 }); },
    note(f, d = 0.38) { tone({ f, d, v: 0.075, type: 'triangle' }); tone({ f: f * 2, d: d * 0.6, v: 0.018, type: 'sine' }); },
  };
  return api;
})();

/* ---------------- pixel icons (svg, currentColor) ---------------- */
const ICONS = {
  help: ['.#####.', '##...##', '.....##', '...###.', '...##..', '.......', '...##..'],
  stats: ['......##', '......##', '...##.##', '...##.##', '##.##.##', '##.##.##', '##.##.##'],
  sound: ['...#.....', '..##..#..', '####...#.', '####.#.#.', '####...#.', '..##..#..', '...#.....'],
  mute: ['...#.....', '..##.....', '####.#.#.', '####..#..', '####.#.#.', '..##.....', '...#.....'],
  back: ['...#...', '..##...', '.######', '#######', '.######', '..##...', '...#...'],
  x: ['##...##', '.##.##.', '..###..', '...#...', '..###..', '.##.##.', '##...##'],
  share: ['....##.', '...####', '..#.##.', '.#..##.', '#...##.', '#......', '#######'],
  inf: ['.##...##.', '#..#.#..#', '#...#...#', '#..#.#..#', '.##...##.'],
  down: ['##...##', '.##.##.', '..###..', '...#...'],
  check: ['......##', '.....##.', '##..##..', '.####...', '..##....'],
  play: ['##....', '####..', '######', '####..', '##....'],
  flame: ['...#...', '..##...', '..###.#', '.#####.', '###.###', '##...##', '.##.##.'],
};
F.icon = function (name, size = 18) {
  const rows = ICONS[name]; if (!rows) return '';
  const w = Math.max(...rows.map((r) => r.length)), hgt = rows.length;
  let rects = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x] === '#') { let e = x; while (row[e] === '#') e++; rects += `<rect x="${x}" y="${y}" width="${e - x}" height="1"/>`; x = e; } else x++;
    }
  });
  const hpx = Math.round((size * hgt) / w);
  return `<svg viewBox="0 0 ${w} ${hgt}" width="${size}" height="${hpx}" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
};

/* ---------------- pixel sprites ---------------- */
const SPRITES = {
  fish: {
    pal: { c: '#5ff2d0', d: '#2aa58c', k: '#03121a', w: '#e9fffa' },
    rows: [
      '....ccc..',
      'c..ccccc.',
      'cc.ccccwk',
      'ccccccccc',
      'c..ddddd.',
      '....ddd..',
    ],
  },
  angler: {
    pal: { o: '#6f90ad', b: '#29425b', l: '#3b5c7b', w: '#f4fbff', k: '#02060c', t: '#0a121d', s: '#8fa6bb', L: '#ffb347', Y: '#fff3b0' },
    rows: [
      '..............sss.....',
      '.............s...s....',
      '.......ooooos.....s...',
      '.....oobbbbbboo....LL.',
      '...oobbbbbbbbbbo..LYYL',
      'o.obbbbbbbbbbwkbo..LL.',
      'ooobbbbbbbbbbkkbbo....',
      'oobllbbbbbbbbbbbbbo...',
      'oobllbbbbbbbbbwtwtwo..',
      'oblllbbbbbbbbbtttttto.',
      'o.ollllbbbbbbbwtwtwo..',
      '...ooollllbbbbbbboo...',
      '......oooooooooooo....',
    ],
  },
  jelly: {
    pal: { m: '#7a4cc2', M: '#c58bff', w: '#ffffff', t: '#e3c8ff' },
    frames: [
      ['....mmmm....', '..mmMMMMmm..', '.mMMMMMMMMm.', 'mMwwMMMMMMMm', 'mMwMMMMMMMMm', 'mMMMMMMMMMMm', 'mmmmmmmmmmmm',
       '.t.t..t..t.t', '.t..t.t.t..t', '..t.t..t..t.', '..t..t.t..t.', '.t...t..t...', '.t..t....t..', '....t.......'],
      ['....mmmm....', '..mmMMMMmm..', '.mMMMMMMMMm.', 'mMwwMMMMMMMm', 'mMwMMMMMMMMm', 'mMMMMMMMMMMm', '.mmmmmmmmmm.',
       '..t.t..t.t..', '.t..t.t..t..', '.t.t..t..t.t', '..t..t..t..t', '..t...t..t..', '...t..t...t.', '......t.....'],
    ],
  },
  sub: {
    pal: { y: '#3f8f2a', Y: '#a6ff6e', o: '#eaffd9', p: '#6fb84d', s: '#d7ffc0' },
    rows: [
      '...........s........',
      '...........ss.......',
      '........yyyyy.......',
      '........yYYYy.......',
      '...yyyyyyyyyyyyyy...',
      '.yyYYYYYYYYYYYYYYyy.',
      'pyYYoYYYoYYYoYYYYYYy',
      'pyYYYYYYYYYYYYYYYYYy',
      '.yyYYYYYYYYYYYYYYyy.',
      '...yyyyyyyyyyyyyy...',
    ],
  },
  helm: {
    pal: { y: '#8a5a1c', Y: '#ffc857', g: '#1d6f9e', G: '#2fa7d8', w: '#d9f7ff' },
    rows: [
      '...yyyyy...',
      '.yyYYYYYyy.',
      '.yY.....Yy.',
      'yY..ggg..Yy',
      'yY.gGwgg.Yy',
      'yY.gGGgg.Yy',
      'yY..ggg..Yy',
      '.yY.....Yy.',
      '.yyYYYYYyy.',
      '...yyyyy...',
    ],
  },
  crab: {
    pal: { r: '#c2413a', R: '#ff7a59', w: '#ffffff', k: '#111' },
    rows: [
      '.RR.........RR.',
      'R..R.......R..R',
      'RRRR.w...w.RRRR',
      '...R.k...k.R...',
      '...rRRRRRRRr...',
      '..rRRRRRRRRRr..',
      '.r.rRRRRRRRr.r.',
      'r..r.r...r.r..r',
    ],
  },
};
const spriteCache = new Map();
F.spriteCanvas = function (name, { scale = 4, pal = null, frame = 0, flip = false } = {}) {
  const key = `${name}|${scale}|${frame}|${flip}|${pal ? JSON.stringify(pal) : ''}`;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const s = SPRITES[name];
  const rows = s.frames ? s.frames[frame % s.frames.length] : s.rows;
  const w = Math.max(...rows.map((r) => r.length)), hh = rows.length;
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = hh * scale;
  const x = c.getContext('2d');
  const P = Object.assign({}, s.pal, pal || {});
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.' || !P[ch]) return;
    x.fillStyle = P[ch];
    x.fillRect((flip ? w - 1 - i : i) * scale, j * scale, scale, scale);
  }));
  spriteCache.set(key, c);
  return c;
};
F.spriteSize = (name) => { const s = SPRITES[name]; const rows = s.frames ? s.frames[0] : s.rows; return { w: Math.max(...rows.map((r) => r.length)), h: rows.length }; };
F.spriteFrames = (name) => (SPRITES[name].frames ? SPRITES[name].frames.length : 1);
F.drawSprite = function (ctx, name, x, y, opts = {}) {
  const c = F.spriteCanvas(name, opts);
  ctx.drawImage(c, Math.round(x), Math.round(y));
};
F.spriteEl = function (name, { scale = 4, pal = null, frame = 0, flip = false, cls = '' } = {}) {
  const src = F.spriteCanvas(name, { scale: 1, pal, frame, flip });
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  c.className = 'px ' + cls;
  c.style.width = src.width * scale + 'px';
  c.style.height = src.height * scale + 'px';
  return c;
};

/* ---------------- colour utils ---------------- */
const hex2rgb = (hx) => { const n = parseInt(hx.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
F.hex2rgb = hex2rgb;
F.mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return A.map((v, i) => Math.round(v + (B[i] - v) * t)); };
F.rgba = (hx, a) => { const [r, g, b] = hex2rgb(hx); return `rgba(${r},${g},${b},${a})`; };

/* ---------------- the ocean (low-res pixel background) ---------------- */
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const SHALLOW = ['#2a8fc4', '#145d8f', '#0a2d50'];
const DEEP = ['#061629', '#030b17', '#010307'];
class Ocean {
  constructor(opts = {}) {
    this.cv = $('#ocean') || document.body.appendChild(h('canvas', { id: 'ocean' }));
    this.ctx = this.cv.getContext('2d');
    this.px = opts.px || 3;
    this.depth = this.target = opts.depth ?? 0.2;
    this.kelp = this.kelpTarget = opts.kelp ?? 1;
    this.fishTint = opts.fishTint || '#020b16';
    this.t = 0; this.bubbles = []; this.cacheDepth = -1;
    this.resize();
    addEventListener('resize', () => this.resize());
    this.last = performance.now();
    const loop = (now) => { this.step(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  resize() {
    const W = Math.ceil(innerWidth / this.px), H = Math.ceil(innerHeight / this.px);
    if (W === this.W && H === this.H) return;
    this.W = this.cv.width = W; this.H = this.cv.height = H;
    this.ctx.imageSmoothingEnabled = false;
    this.cacheDepth = -1;
    const R = Math.random;
    this.snow = Array.from({ length: Math.round((W * H) / 700) }, () => ({ x: R() * W, y: R() * H, v: 1.5 + R() * 4, a: 0.12 + R() * 0.38, w: R() * 6.28 }));
    const cols = ['#5ff2d0', '#b68cff', '#6cc8ff', '#ffc857', '#ff5c93'];
    this.motes = Array.from({ length: Math.round((W * H) / 1800) }, () => ({ x: R() * W, y: R() * H, ph: R() * 6.28, sp: 0.4 + R() * 1.6, c: cols[Math.floor(R() * cols.length)] }));
    this.fish = Array.from({ length: Math.max(4, Math.round(W / 70)) }, () => this.newFish(true));
    this.strands = [];
    const n = Math.max(3, Math.round(W / 55));
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0;
      const x = left ? R() * W * 0.14 : W - R() * W * 0.14;
      this.strands.push({ x, hgt: H * (0.12 + R() * 0.34), ph: R() * 6.28, w: R() < 0.5 ? 2 : 3 });
    }
  }
  newFish(anyX) {
    const R = Math.random, dir = R() < 0.5 ? 1 : -1;
    return { x: anyX ? R() * this.W : dir > 0 ? -24 : this.W + 24, y: this.H * (0.12 + R() * 0.72), dir, v: 3 + R() * 9, big: R() < 0.18, ph: R() * 6.28, school: R() < 0.25 ? 3 + Math.floor(R() * 4) : 1 };
  }
  setDepth(d) { this.target = F.clamp(d, 0, 1); }
  setKelp(k) { this.kelpTarget = F.clamp(k, 0, 1); }
  colorAt(f, d) {
    const a = f < 0.5 ? 0 : 1, tt = f < 0.5 ? f * 2 : (f - 0.5) * 2;
    const s = F.mix(SHALLOW[a], SHALLOW[a + 1], tt), dd = F.mix(DEEP[a], DEEP[a + 1], tt);
    return s.map((v, i) => v + (dd[i] - v) * d);
  }
  buildBg() {
    const { W, H } = this, d = this.depth;
    const strip = document.createElement('canvas'); strip.width = 4; strip.height = H;
    const sx = strip.getContext('2d'), img = sx.createImageData(4, H);
    const N = 14;
    const pal = Array.from({ length: N }, (_, i) => this.colorAt(i / (N - 1), d));
    for (let y = 0; y < H; y++) {
      const p = (y / Math.max(1, H - 1)) * (N - 1), lo = Math.floor(p), fr = p - lo;
      for (let x = 0; x < 4; x++) {
        const c = pal[Math.min(N - 1, fr > (BAYER[y % 4][x] + 0.5) / 16 ? lo + 1 : lo)];
        const k = (y * 4 + x) * 4;
        img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
      }
    }
    sx.putImageData(img, 0, 0);
    this.bgPattern = this.ctx.createPattern(strip, 'repeat');
    this.cacheDepth = d;
  }
  step(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    this.depth += (this.target - this.depth) * Math.min(1, dt * 1.5);
    this.kelp += (this.kelpTarget - this.kelp) * Math.min(1, dt * 2);
    if (Math.abs(this.depth - this.cacheDepth) > 0.004) this.buildBg();
    this.draw(dt);
  }
  draw(dt) {
    const { ctx, W, H, t } = this, d = this.depth;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = this.bgPattern; ctx.fillRect(0, 0, W, H);

    // light shafts
    const ra = 0.11 * Math.pow(1 - d, 1.6);
    if (ra > 0.004) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const x = ((i + 0.3) / 6) * W + Math.sin(t * 0.22 + i * 1.7) * W * 0.04;
        const w = W * (0.025 + 0.02 * Math.abs(Math.sin(i * 3.1 + t * 0.1)));
        const sk = W * 0.16, len = H * (0.65 + 0.2 * Math.sin(i));
        const gr = ctx.createLinearGradient(0, 0, 0, len);
        gr.addColorStop(0, `rgba(170,230,255,${ra})`); gr.addColorStop(1, 'rgba(170,230,255,0)');
        ctx.fillStyle = gr; ctx.beginPath();
        ctx.moveTo(x, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w + sk, len); ctx.lineTo(x + sk - w * 0.6, len); ctx.fill();
      }
      ctx.restore();
    }
    // surface shimmer
    if (d < 0.22) {
      const a = (0.22 - d) * 3.2;
      ctx.fillStyle = `rgba(215,250,255,${Math.min(0.55, a)})`;
      for (let x = 0; x < W; x += 1) { const y = 1.5 + Math.sin(x * 0.13 + t * 2.1) * 1.3 + Math.sin(x * 0.041 - t) * 0.8; if ((x + Math.floor(t * 6)) % 7 < 4) ctx.fillRect(x, Math.round(y), 1, 1); }
    }
    // marine snow
    for (const p of this.snow) {
      p.y += p.v * dt * (0.35 + d * 0.65); p.x += Math.sin(t * 0.6 + p.w) * dt * 1.4;
      if (p.y > H) { p.y = -2; p.x = Math.random() * W; }
      ctx.fillStyle = `rgba(200,232,255,${p.a * (0.45 + d * 0.55)})`;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
    // fish silhouettes
    const fa = 0.6 * (1 - d * 0.75);
    if (fa > 0.03) {
      const [r, g, b] = hex2rgb(this.fishTint);
      ctx.fillStyle = `rgba(${r},${g},${b},${fa})`;
      for (const f of this.fish) {
        f.x += f.dir * f.v * dt; f.ph += dt * 3;
        if ((f.dir > 0 && f.x > W + 40) || (f.dir < 0 && f.x < -40)) Object.assign(f, this.newFish(false));
        for (let k = 0; k < f.school; k++) {
          const ox = -f.dir * k * 7 + Math.sin(f.ph + k) * 1.5, oy = ((k * 5) % 9) - 4 + Math.sin(f.ph * 0.7 + k * 2) * 1.2;
          this.drawFishSil(Math.round(f.x + ox), Math.round(f.y + oy + Math.sin(f.ph * 0.5) * 2), f.dir, f.big && k === 0);
        }
      }
    }
    // bioluminescent motes
    const ma = F.clamp((d - 0.25) / 0.5, 0, 1);
    if (ma > 0) {
      for (const m of this.motes) {
        m.y -= dt * m.sp * 0.6; m.x += Math.sin(t * 0.5 + m.ph) * dt * 0.8;
        if (m.y < -2) { m.y = H + 2; m.x = Math.random() * W; }
        const gl = Math.pow(Math.sin(t * m.sp + m.ph) * 0.5 + 0.5, 3);
        if (gl < 0.05) continue;
        const [r, g, b] = hex2rgb(m.c);
        ctx.fillStyle = `rgba(${r},${g},${b},${ma * gl})`;
        const x = Math.round(m.x), y = Math.round(m.y);
        ctx.fillRect(x, y, 1, 1);
        if (gl > 0.7) { ctx.fillStyle = `rgba(${r},${g},${b},${ma * gl * 0.35})`; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
      }
    }
    // bubbles
    if (Math.random() < dt * 1.4) this.bubbles.push({ x: Math.random() * W, y: H + 4, v: 10 + Math.random() * 16, big: Math.random() < 0.35, ph: Math.random() * 6 });
    ctx.fillStyle = `rgba(215,245,255,${0.55 - d * 0.25})`;
    this.bubbles = this.bubbles.filter((b) => {
      b.y -= b.v * dt; b.x += Math.sin(t * 3 + b.ph) * 0.12;
      const x = Math.round(b.x), y = Math.round(b.y);
      if (b.big) { ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y + 1, 1, 1); }
      else ctx.fillRect(x, y, 1, 1);
      return b.y > -4;
    });
    // kelp
    if (this.kelp > 0.02) {
      const kc = F.mix('#0d4a3c', '#06201d', d);
      ctx.fillStyle = `rgba(${kc[0]},${kc[1]},${kc[2]},${this.kelp * 0.95})`;
      for (const s of this.strands) {
        for (let j = 0; j < s.hgt; j++) {
          const sway = Math.sin(t * 0.9 + s.ph + j * 0.07) * (j / s.hgt) * 7;
          const x = Math.round(s.x + sway), y = H - j;
          ctx.fillRect(x, y, s.w, 1);
          if (j % 7 === 3 && j < s.hgt - 4) ctx.fillRect(x + ((j / 7) % 2 < 1 ? -3 : s.w), y, 3, 1);
        }
      }
    }
  }
  drawFishSil(x, y, dir, big) {
    const ctx = this.ctx;
    const shape = big
      ? ['....####...', '#..#######.', '###########', '#..#######.', '....####...']
      : ['..###.', '#.####', '######', '#.####', '..###.'];
    shape.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(dir > 0 ? x + i : x + row.length - 1 - i, y + j, 1, 1);
    });
  }
}
F.Ocean = Ocean;

/* ---------------- fx overlay (pixel particles) ---------------- */
F.fx = (() => {
  let cv, ctx, parts = [], running = false, dpr = 1;
  function ensure() {
    if (cv) return;
    cv = h('canvas', { id: 'fx' }); document.body.append(cv); ctx = cv.getContext('2d');
    const rs = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
    rs(); addEventListener('resize', rs);
  }
  function loop() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter((p) => {
      p.life -= 1 / 60; if (p.life <= 0) return false;
      p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy;
      if (p.wob) p.x += Math.sin(p.life * 12 + p.ph) * p.wob;
      ctx.globalAlpha = Math.min(1, p.life / p.max * 1.6);
      ctx.fillStyle = p.c;
      const s = p.s * dpr;
      if (p.ring) { ctx.fillRect((p.x - p.s) * dpr, p.y * dpr, s, dpr * 2); ctx.fillRect(p.x * dpr, (p.y - p.s) * dpr, dpr * 2, s); }
      else ctx.fillRect(Math.round(p.x * dpr), Math.round(p.y * dpr), s, s);
      return true;
    });
    ctx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(loop); else running = false;
  }
  function add(p) { ensure(); parts.push(p); if (!running) { running = true; requestAnimationFrame(loop); } }
  return {
    burst(x, y, { n = 26, colors = ['#5ff2d0', '#ffc857', '#ff7a59', '#b68cff'], speed = 6, g = 0.18, life = 1.1, size = 5 } = {}) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.75);
        const l = life * (0.6 + Math.random() * 0.6);
        add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.35, g, drag: 0.97, life: l, max: l, s: size * (0.6 + Math.random() * 0.7), c: colors[i % colors.length] });
      }
    },
    bubbles(x, y, { n = 10, spread = 30, color = 'rgba(220,248,255,.85)' } = {}) {
      for (let i = 0; i < n; i++) {
        const l = 0.9 + Math.random() * 0.9;
        add({ x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * 10, vx: 0, vy: -1.2 - Math.random() * 2.2, g: -0.02, drag: 0.99, life: l, max: l, s: 3 + Math.random() * 4, c: color, wob: 0.6, ph: Math.random() * 6 });
      }
    },
  };
})();

/* ---------------- toast ---------------- */
let toastEl, toastT;
F.toast = function (msg, ms = 2200) {
  if (!toastEl) { toastEl = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(toastEl); }
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), ms);
};

/* ---------------- modal ---------------- */
F.modal = function ({ title, body, cls = '' }) {
  const prevFocus = document.activeElement;
  const back = h('div', { class: 'modal-back' });
  const closeBtn = h('button', { class: 'icon-btn', 'aria-label': 'Close', html: F.icon('x', 14) });
  const box = h('div', { class: 'modal panel ' + cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'modal-head' }, h('div', { class: 'modal-title' }, title), closeBtn), body);
  back.append(box);
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  function close() {
    document.removeEventListener('keydown', onKey, true);
    back.classList.add('out'); setTimeout(() => back.remove(), 170);
    if (prevFocus && prevFocus.focus) prevFocus.focus();
  }
  closeBtn.onclick = close;
  back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
  document.addEventListener('keydown', onKey, true);
  document.body.append(back);
  F.sound.click();
  setTimeout(() => closeBtn.focus(), 30);
  return { close, el: box };
};

/* ---------------- share ---------------- */
F.siteUrl = () => (location.protocol.startsWith('http') ? location.origin + location.pathname : '');
F.share = async function (text) {
  try { await navigator.clipboard.writeText(text); F.toast('Copied! Paste it anywhere'); }
  catch (e) {
    const ta = h('textarea', { style: { position: 'fixed', opacity: '0', top: '0' } });
    ta.value = text; document.body.append(ta); ta.select();
    try { document.execCommand('copy'); F.toast('Copied! Paste it anywhere'); } catch (err) { F.toast('Could not copy'); }
    ta.remove();
  }
  F.sound.good();
};

/* ---------------- count-up ---------------- */
F.countUp = function (el, to, { dur = 1100, from = 0, fmt = F.fmt, onTick } = {}) {
  return new Promise((res) => {
    const t0 = performance.now(); let lastShown = null;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur), v = from + (to - from) * F.ease.out(p);
      const shown = fmt(v);
      if (shown !== lastShown) { el.textContent = shown; lastShown = shown; if (onTick && p < 1) onTick(v); }
      if (p < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
};

/* ---------------- chrome: top bar & header ---------------- */
F.chrome = function (gameId, { onHelp, onStats, crt = true } = {}) {
  const g = gameId && F.game(gameId);
  if (g) document.documentElement.style.setProperty('--accent', g.accent);
  const soundBtn = h('button', { class: 'icon-btn', 'aria-label': 'Toggle sound', title: 'Sound', html: F.icon(F.sound.muted ? 'mute' : 'sound', 20) });
  soundBtn.onclick = () => { const m = F.sound.toggle(); soundBtn.innerHTML = F.icon(m ? 'mute' : 'sound', 20); F.toast(m ? 'Sound off' : 'Sound on', 1000); };
  const bar = h('header', { class: 'topbar' },
    h('a', { class: 'brand', href: 'index.html', title: 'All games' },
      g ? h('span', { class: 'back', html: F.icon('back', 14) }) : null,
      h('span', { class: 'logo', html: F.logo(28) }),
      h('span', { class: 'word' }, F.BRAND.toUpperCase())),
    h('div', { class: 'bar-right' },
      onHelp ? h('button', { class: 'icon-btn', 'aria-label': 'How to play', title: 'How to play', html: F.icon('help', 15), onclick: onHelp }) : null,
      onStats ? h('button', { class: 'icon-btn', 'aria-label': 'Your stats', title: 'Stats', html: F.icon('stats', 18), onclick: onStats }) : null,
      soundBtn));
  const app = $('.app'); app.prepend(bar);
  if (crt && !$('.crt')) document.body.append(h('div', { class: 'crt' }));
  return bar;
};
F.dayWord = (g) => ({ ocean: 'Dive', space: 'Log', garden: 'Day', terminal: 'Session' }[g.theme] || 'Day');
F.gameHeader = function (gameId, { upper = true } = {}) {
  const g = F.game(gameId);
  const nm = upper ? g.name.toUpperCase() : g.name;
  return h('div', { class: 'ghead rise' },
    h('div', { class: 'glitch title', 'data-text': nm }, nm),
    h('div', { class: 'sub' }, F.isDaily ? `${F.dayWord(g)} #${F.dayNumber()} · ${F.dateLabel()}` : h('span', {}, '∞ Unlimited · seed ', h('span', { 'data-seed': '' }, F.seed))),
    h('div', {}, h('nav', { class: 'modes', 'aria-label': 'Mode' },
      h('a', { href: g.url, class: F.isDaily ? 'on' : '' }, `Daily #${F.dayNumber()}`),
      h('a', { href: g.url + '?mode=unlimited', class: F.isDaily ? '' : 'on' }, 'Unlimited ∞'))));
};
F.nextTide = function (word = 'puzzle') {
  const b = h('b'); F.countdown(b);
  return h('div', { class: 'next-tide' }, `next daily ${word} in `, b);
};

/* other games, with today's status */
F.statusOf = function (gameId) {
  const r = F.stats.daily(gameId), g = F.game(gameId);
  if (!r) return { done: false, text: 'Today’s puzzle ready' };
  return { done: true, text: g.max ? `Done · ${r.score}/${g.max}` : `Done · ${r.label || r.score}` };
};
F.moreGames = function (gameId) {
  const others = F.GAMES.filter((g) => g.id !== gameId && !g.flagship);
  return h('section', { class: 'more' },
    h('div', { class: 'eyebrow center' }, 'more daily games'),
    h('div', { class: 'more-grid' }, others.map((g, i) => {
      const st = F.statusOf(g.id);
      return h('a', { class: `mini rise d${i + 2}`, href: g.url, style: { '--c': g.accent } },
        h('span', { class: 'mini-ic' }, F.gameIcon(g.id, 38)),
        h('div', {}, h('div', { class: 'nm' }, g.name.toUpperCase()), h('div', { class: 'st' + (st.done ? ' done' : '') }, st.done ? '✓ ' + st.text : g.short)));
    })));
};

/* ---------------- stats modal ---------------- */
F.showStats = function (gameId, { unit = 'pts', fmtScore = (v) => F.fmt(v) } = {}) {
  const g = F.game(gameId), s = F.stats.get(gameId), d = F.dayNumber();
  const avg = s.played ? s.total / s.played : 0;
  const vals = Object.values(s.hist);
  const top = g.max || Math.max(1, ...vals);
  const days = Array.from({ length: 14 }, (_, i) => d - 13 + i);
  const spark = h('div', { class: 'spark' }, days.map((day) => {
    const v = s.hist[day];
    return h('i', { class: v == null ? 'none' : day === d ? 'today' : '', style: { height: '3px' }, 'data-h': v == null ? 3 : Math.max(6, (v / top) * 100), title: v == null ? `#${day}: —` : `#${day}: ${fmtScore(v)}` });
  }));
  const tile = (v, l) => h('div', { class: 'stat' }, h('b', {}, v), h('span', {}, l));
  const live = F.stats.liveStreak(gameId), word = F.dayWord(g) + 's';
  const body = h('div', {},
    h('div', { class: 'stat-grid' }, tile(s.played, word), tile(s.played ? fmtScore(avg) : '–', 'Average'), tile(s.played ? fmtScore(s.best) : '–', 'Best'), tile(live, 'Streak')),
    h('h4', {}, `Last 14 daily ${word.toLowerCase()}`), spark,
    h('h4', {}, 'Unlimited mode'),
    h('div', { class: 'stat-grid three' }, tile(s.u.played, 'Rounds'), tile(s.u.played ? fmtScore(s.u.total / s.u.played) : '–', 'Average'), tile(s.u.played ? fmtScore(s.u.best) : '–', 'Best')),
    h('p', { class: 'dim', style: { marginTop: '18px', fontSize: '12px' } }, `Longest daily streak: ${s.maxStreak}. Progress is saved in this browser only.`));
  F.modal({ title: `${g.name} log`, body });
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.spark i', body).forEach((i) => (i.style.height = i.dataset.h + '%'))));
};

/* keyboard helper: is the user typing in a field? */
F.typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.type !== 'range'; };
})();
